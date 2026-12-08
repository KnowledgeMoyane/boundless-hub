import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../database/prisma.service';
import { SessionStatus } from '@prisma/client';

@Injectable()
export class AttendanceService {
  constructor(
    private prisma: PrismaService,
    private events: EventEmitter2,
  ) {}

  async createSession(
    data: { centerName: string; province: string; grade: string; description?: string; sessionDate: string },
    createdById: string,
    ip?: string,
  ) {
    const session = await this.prisma.attendanceSession.create({
      data: {
        centerName: data.centerName.trim(),
        province: data.province,
        grade: data.grade.trim(),
        description: data.description,
        sessionDate: new Date(data.sessionDate),
        createdById,
      },
    });

    this.events.emit('audit.log', {
      module: 'ATTENDANCE',
      action: 'ATTENDANCE_SESSION_CREATED',
      actorId: createdById,
      resourceId: session.id,
      ipAddress: ip,
      metadata: { centerName: session.centerName, grade: session.grade },
    });

    return session;
  }

  async listSessions() {
    const sessions = await this.prisma.attendanceSession.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { attendees: true } } },
    });
    return sessions.map((s) => ({
      ...s,
      attendeeCount: s._count.attendees,
      _count: undefined,
    }));
  }

  async getSession(id: string) {
    const session = await this.prisma.attendanceSession.findUnique({ where: { id } });
    if (!session) throw new NotFoundException('Session not found');
    return session;
  }

  async closeSession(id: string, actorId: string, ip?: string) {
    const session = await this.getSession(id);
    const updated = await this.prisma.attendanceSession.update({
      where: { id },
      data: { status: SessionStatus.CLOSED },
    });

    this.events.emit('audit.log', {
      module: 'ATTENDANCE',
      action: 'ATTENDANCE_SESSION_CLOSED',
      actorId,
      resourceId: id,
      ipAddress: ip,
    });

    return updated;
  }

  async reopenSession(id: string, actorId: string, ip?: string) {
    await this.getSession(id);
    const updated = await this.prisma.attendanceSession.update({
      where: { id },
      data: { status: SessionStatus.OPEN },
    });

    this.events.emit('audit.log', {
      module: 'ATTENDANCE',
      action: 'ATTENDANCE_SESSION_REOPENED',
      actorId,
      resourceId: id,
      ipAddress: ip,
    });

    return updated;
  }

  async deleteSession(id: string, actorId: string, ip?: string) {
    const session = await this.getSession(id);
    await this.prisma.attendanceSession.delete({ where: { id } });

    this.events.emit('audit.log', {
      module: 'ATTENDANCE',
      action: 'ATTENDANCE_SESSION_DELETED',
      actorId,
      resourceId: id,
      ipAddress: ip,
      metadata: { centerName: session.centerName },
    });

    return { message: 'Session deleted' };
  }

  async getAttendees(sessionId: string) {
    return this.prisma.attendee.findMany({
      where: { sessionId },
      orderBy: { submittedAt: 'asc' },
    });
  }

  async submitAttendance(
    sessionId: string,
    data: { name: string; surname: string; contactNo: string; email: string; gender: string; idNumber: string; highSchool: string },
    ip?: string,
  ) {
    const session = await this.getSession(sessionId);
    if (session.status !== SessionStatus.OPEN) {
      throw new ConflictException('This register is closed.');
    }

    const exists = await this.prisma.attendee.findUnique({
      where: { sessionId_idNumber: { sessionId, idNumber: data.idNumber } },
    });
    if (exists) {
      throw new ConflictException('This ID number has already signed in.');
    }

    const attendee = await this.prisma.attendee.create({
      data: {
        sessionId,
        name: data.name.trim(),
        surname: data.surname.trim(),
        contactNo: data.contactNo.trim(),
        email: data.email.trim().toLowerCase(),
        gender: data.gender,
        idNumber: data.idNumber,
        highSchool: data.highSchool.trim(),
      },
    });

    this.events.emit('audit.log', {
      module: 'ATTENDANCE',
      action: 'ATTENDANCE_SUBMITTED',
      resourceId: attendee.id,
      ipAddress: ip,
      metadata: { sessionId, name: data.name, surname: data.surname },
    });

    return attendee;
  }

  async exportCsv(sessionId: string, actorId: string, ip?: string) {
    const session = await this.getSession(sessionId);
    const attendees = await this.getAttendees(sessionId);

    // Register details header rows
    const meta = [
      `"Attendance Register"`,
      ``,
      `"Center Name","${csvEscape(session.centerName)}"`,
      `"Province","${csvEscape(session.province)}"`,
      `"Grade","${csvEscape(session.grade)}"`,
      `"Date","${session.sessionDate.toISOString().slice(0, 10)}"`,
      `"Description","${csvEscape(session.description || 'N/A')}"`,
      `"Status","${session.status}"`,
      `"Total Attendees","${attendees.length}"`,
      `"Exported At","${new Date().toISOString()}"`,
      ``,
      ``,
    ].join('\n');

    const header = '#,Name,Surname,High School,Contact No,Email,Gender,ID Number,Submitted At\n';
    const rows = attendees.map((a, i) =>
      [
        String(i + 1),
        a.name,
        a.surname,
        (a as any).highSchool || '',
        a.contactNo,
        a.email,
        a.gender.toLowerCase().replace(/_/g, ' '),
        `'${a.idNumber}`,
        a.submittedAt.toISOString().replace('T', ' ').slice(0, 19),
      ]
        .map(csvEscape)
        .join(','),
    );

    this.events.emit('audit.log', {
      module: 'ATTENDANCE',
      action: 'ATTENDANCE_EXPORTED',
      actorId,
      resourceId: sessionId,
      ipAddress: ip,
    });

    const fileName = `${session.centerName}-${session.sessionDate.toISOString().slice(0, 10)}`.replace(
      /[^A-Za-z0-9-]/g,
      '_',
    );

    return { csv: meta + header + rows.join('\n'), fileName };
  }
}

function csvEscape(value: string): string {
  if (!value) value = '';
  if (value && '=+-@'.includes(value[0])) value = "'" + value;
  return '"' + value.replace(/"/g, '""') + '"';
}
