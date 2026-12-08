import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { auditApi } from './api';

const MODULES = ['', 'AUTH', 'USERS', 'SOCIALS', 'ATTENDANCE'] as const;

const ACTION_STYLES: Record<string, string> = {
  AUTH_LOGIN: 'text-blue-600 bg-blue-50',
  AUTH_LOGOUT: 'text-slate-600 bg-slate-100',
  AUTH_PASSWORD_RESET: 'text-amber-600 bg-amber-50',
  USER_CREATED: 'text-emerald-700 bg-emerald-50',
  USER_UPDATED: 'text-blue-600 bg-blue-50',
  USER_DELETED: 'text-red-600 bg-red-50',
  SOCIAL_POST_CREATED: 'text-emerald-700 bg-emerald-50',
  SOCIAL_POST_PUBLISHED: 'text-emerald-700 bg-emerald-50',
  SOCIAL_POST_FAILED: 'text-red-600 bg-red-50',
  ATTENDANCE_SESSION_CREATED: 'text-emerald-700 bg-emerald-50',
  ATTENDANCE_SESSION_CLOSED: 'text-slate-600 bg-slate-100',
  ATTENDANCE_SUBMITTED: 'text-blue-600 bg-blue-50',
  ATTENDANCE_EXPORTED: 'text-indigo-600 bg-indigo-50',
};

export function AuditLogPage() {
  const [filters, setFilters] = useState({ module: '', action: '', page: 1, limit: 25 });

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', filters],
    queryFn: () => auditApi.getLogs(filters),
    refetchInterval: 10000,
  });

  const logs = data?.data ?? [];
  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Audit Trail</h1>
        <p className="text-sm text-slate-500 mt-1">Immutable activity logs and compliance records</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-slate-200 p-4 flex flex-wrap gap-4 items-end shadow-sm">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Module</label>
          <select
            value={filters.module}
            onChange={(e) => setFilters({ ...filters, module: e.target.value, page: 1 })}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
          >
            <option value="">All Modules</option>
            {MODULES.filter(Boolean).map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Action</label>
          <input
            value={filters.action}
            onChange={(e) => setFilters({ ...filters, action: e.target.value, page: 1 })}
            placeholder="e.g. AUTH_LOGIN"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 w-48"
          />
        </div>
        <button
          onClick={() => setFilters({ module: '', action: '', page: 1, limit: 25 })}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-slate-600"
        >
          Clear Filters
        </button>
        {data && (
          <span className="text-xs text-slate-400 ml-auto">
            {data.total} total records · Page {data.page} of {totalPages}
          </span>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <span className="material-symbols-outlined text-[36px]">search_off</span>
            <p className="mt-2 text-sm">No audit logs found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left">
                <tr>
                  <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Time</th>
                  <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Module</th>
                  <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Action</th>
                  <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actor</th>
                  <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Resource</th>
                  <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">IP</th>
                  <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('en-ZA')}
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {log.module}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded ${ACTION_STYLES[log.action] || 'bg-slate-100 text-slate-600'}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-700">
                      {log.actor ? `${log.actor.name} ${log.actor.surname}` : <span className="text-slate-400">System</span>}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-400 font-mono">
                      {log.resourceId ? log.resourceId.slice(0, 8) + '...' : '—'}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-400 font-mono">{log.ipAddress || '—'}</td>
                    <td className="px-5 py-3 text-xs text-slate-400 max-w-[200px] truncate">
                      {log.metadata ? JSON.stringify(log.metadata) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200">
            <button
              onClick={() => setFilters({ ...filters, page: Math.max(1, filters.page - 1) })}
              disabled={filters.page <= 1}
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              Previous
            </button>
            <span className="text-xs text-slate-500">Page {filters.page} of {totalPages}</span>
            <button
              onClick={() => setFilters({ ...filters, page: Math.min(totalPages, filters.page + 1) })}
              disabled={filters.page >= totalPages}
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
