import { apiClient } from '@/shared/api-client';

export interface AttendanceSession {
  id: string;
  centerName: string;
  province: string;
  grade: string;
  description?: string;
  sessionDate: string;
  status: 'OPEN' | 'CLOSED';
  createdById: string;
  createdAt: string;
  attendeeCount?: number;
}

export interface Attendee {
  id: string;
  sessionId: string;
  name: string;
  surname: string;
  highSchool: string;
  contactNo: string;
  email: string;
  gender: string;
  idNumber: string;
  submittedAt: string;
}

export const attendanceApi = {
  listSessions: () => apiClient.get<AttendanceSession[]>('/attendance/sessions').then((r) => r.data),
  getSession: (id: string) => apiClient.get<AttendanceSession>(`/attendance/sessions/${id}`).then((r) => r.data),
  createSession: (data: any) => apiClient.post<AttendanceSession>('/attendance/sessions', data).then((r) => r.data),
  closeSession: (id: string) => apiClient.post<AttendanceSession>(`/attendance/sessions/${id}/close`).then((r) => r.data),
  reopenSession: (id: string) => apiClient.post<AttendanceSession>(`/attendance/sessions/${id}/reopen`).then((r) => r.data),
  getAttendees: (id: string) => apiClient.get<Attendee[]>(`/attendance/sessions/${id}/attendees`).then((r) => r.data),
  exportCsv: (id: string) => apiClient.get(`/attendance/sessions/${id}/export.csv`, { responseType: 'blob' }).then((r) => r.data),
  deleteSession: (id: string) => apiClient.delete(`/attendance/sessions/${id}`).then((r) => r.data),

  // Public (no auth)
  getPublicSession: (id: string) => apiClient.get<AttendanceSession>(`/attendance/public/sessions/${id}`).then((r) => r.data),
  submitPublic: (id: string, data: any) => apiClient.post(`/attendance/public/sessions/${id}/attendance`, data),
};
