import { apiClient } from '@/shared/api-client';

export interface AuditLogEntry {
  id: string;
  module: string;
  action: string;
  actorId?: string;
  actor?: { id: string; name: string; surname: string; email: string };
  resourceId?: string;
  ipAddress?: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface AuditResponse {
  data: AuditLogEntry[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const auditApi = {
  getLogs: (params: Record<string, string | number | undefined>) => {
    const searchParams = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') searchParams.set(k, String(v));
    }
    return apiClient.get<AuditResponse>(`/audit/logs?${searchParams.toString()}`).then((r) => r.data);
  },
};
