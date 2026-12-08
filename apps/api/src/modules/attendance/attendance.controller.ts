import { Controller, Get, Post, Delete, Param, Body, Req, Res, UseGuards, HttpCode } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AttendanceService } from './attendance.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ModuleAccessGuard } from '../../common/guards/module-access.guard';
import { RequireModule } from '../../common/decorators/module-access.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Attendance')
@Controller('api/v1/attendance')
export class AttendanceController {
  constructor(private attendanceService: AttendanceService) {}

  // ── Admin / Staff endpoints (authenticated + module access) ──

  @Post('sessions')
  @UseGuards(JwtAuthGuard, RolesGuard, ModuleAccessGuard)
  @RequireModule('ATTENDANCE')
  @ApiBearerAuth()
  create(@Body() body: any, @CurrentUser() user: any, @Req() req: Request) {
    return this.attendanceService.createSession(body, user.id, req.ip);
  }

  @Get('sessions')
  @UseGuards(JwtAuthGuard, RolesGuard, ModuleAccessGuard)
  @RequireModule('ATTENDANCE')
  @ApiBearerAuth()
  list() {
    return this.attendanceService.listSessions();
  }

  @Post('sessions/:id/close')
  @UseGuards(JwtAuthGuard, RolesGuard, ModuleAccessGuard)
  @RequireModule('ATTENDANCE')
  @ApiBearerAuth()
  close(@Param('id') id: string, @CurrentUser() user: any, @Req() req: Request) {
    return this.attendanceService.closeSession(id, user.id, req.ip);
  }

  @Post('sessions/:id/reopen')
  @UseGuards(JwtAuthGuard, RolesGuard, ModuleAccessGuard)
  @RequireModule('ATTENDANCE')
  @ApiBearerAuth()
  reopen(@Param('id') id: string, @CurrentUser() user: any, @Req() req: Request) {
    return this.attendanceService.reopenSession(id, user.id, req.ip);
  }

  @Get('sessions/:id/attendees')
  @UseGuards(JwtAuthGuard, RolesGuard, ModuleAccessGuard)
  @RequireModule('ATTENDANCE')
  @ApiBearerAuth()
  attendees(@Param('id') id: string) {
    return this.attendanceService.getAttendees(id);
  }

  @Get('sessions/:id/export.csv')
  @UseGuards(JwtAuthGuard, RolesGuard, ModuleAccessGuard)
  @RequireModule('ATTENDANCE')
  @ApiBearerAuth()
  async exportCsv(@Param('id') id: string, @CurrentUser() user: any, @Req() req: Request, @Res() res: Response) {
    const { csv, fileName } = await this.attendanceService.exportCsv(id, user.id, req.ip);
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}.csv"`);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.send(csv);
  }

  @Get('sessions/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, ModuleAccessGuard)
  @RequireModule('ATTENDANCE')
  @ApiBearerAuth()
  getSession(@Param('id') id: string) {
    return this.attendanceService.getSession(id);
  }

  @Delete('sessions/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, ModuleAccessGuard)
  @RequireModule('ATTENDANCE')
  @Roles('ADMIN')
  @ApiBearerAuth()
  deleteSession(@Param('id') id: string, @CurrentUser() user: any, @Req() req: Request) {
    return this.attendanceService.deleteSession(id, user.id, req.ip);
  }

  // ── Public tablet endpoints ──

  @Get('public/sessions/:id')
  getPublic(@Param('id') id: string) {
    return this.attendanceService.getSession(id);
  }

  @Post('public/sessions/:id/attendance')
  @HttpCode(201)
  submitPublic(@Param('id') id: string, @Body() body: any, @Req() req: Request) {
    return this.attendanceService.submitAttendance(id, body, req.ip);
  }
}
