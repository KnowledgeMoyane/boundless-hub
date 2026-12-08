import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { attendanceApi } from './api';
import { useAuth } from '../auth/AuthProvider';

export function SessionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const { data: session, isLoading: loadingSession } = useQuery({
    queryKey: ['attendance-session', id],
    queryFn: () => attendanceApi.getSession(id!),
    enabled: !!id,
    refetchInterval: 8000,
  });

  const { data: attendees = [], isLoading: loadingAttendees } = useQuery({
    queryKey: ['attendance-attendees', id],
    queryFn: () => attendanceApi.getAttendees(id!),
    enabled: !!id,
    refetchInterval: 5000,
  });

  const closeMut = useMutation({
    mutationFn: () => attendanceApi.closeSession(id!),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['attendance-session', id] }),
  });

  const reopenMut = useMutation({
    mutationFn: () => attendanceApi.reopenSession(id!),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['attendance-session', id] }),
  });

  const deleteMut = useMutation({
    mutationFn: () => attendanceApi.deleteSession(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance-sessions'] });
      navigate('/attendance');
    },
  });

  if (loadingSession) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!session) {
    return <p className="text-red-500 text-center py-20">Session not found.</p>;
  }

  const isOpen = session.status === 'OPEN';
  const isAdmin = user?.role === 'ADMIN';
  const tabletLink = `${window.location.origin}/attendance/register/${id}`;

  const handleExport = async () => {
    const blob = await attendanceApi.exportCsv(id!);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${session.centerName}-${session.sessionDate}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleToggle = () => {
    if (isOpen) {
      if (!confirm('Close this register? The tablet will stop accepting sign-ins.')) return;
      closeMut.mutate();
    } else {
      reopenMut.mutate();
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Back */}
      <button
        onClick={() => navigate('/attendance')}
        className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900 transition-colors"
      >
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        Back to Registers
      </button>

      {/* Session Info Card */}
      <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-slate-900">{session.centerName}</h1>
              <span
                className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full border ${
                  isOpen
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : 'text-slate-500 bg-slate-100 border-slate-200'
                }`}
              >
                {session.status}
              </span>
            </div>
            <p className="text-sm text-slate-500">
              {session.grade} · {session.province} · {session.sessionDate}
            </p>
            {session.description && <p className="text-sm text-slate-400 mt-1">{session.description}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isOpen && (
              <a
                href={tabletLink}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-4 py-2.5 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-slate-700 font-medium"
              >
                <span className="material-symbols-outlined text-[16px]">tablet</span>
                Open on Tablet
              </a>
            )}
            <button
              onClick={() => navigator.clipboard?.writeText(tabletLink)}
              className="flex items-center gap-1.5 px-4 py-2.5 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-slate-700 font-medium"
            >
              <span className="material-symbols-outlined text-[16px]">content_copy</span>
              Copy Link
            </button>
            <button
              onClick={handleExport}
              className="flex items-center gap-1.5 px-4 py-2.5 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-slate-700 font-medium"
            >
              <span className="material-symbols-outlined text-[16px]">download</span>
              Export CSV
            </button>
            <button
              onClick={handleToggle}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm border rounded-lg transition-colors font-medium ${
                isOpen
                  ? 'border-red-300 text-red-600 hover:bg-red-50'
                  : 'border-emerald-300 text-emerald-600 hover:bg-emerald-50'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">{isOpen ? 'lock' : 'lock_open'}</span>
              {isOpen ? 'Close Register' : 'Reopen'}
            </button>
            {isAdmin && (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 text-sm border border-red-300 rounded-lg hover:bg-red-50 transition-colors text-red-600 font-medium"
              >
                <span className="material-symbols-outlined text-[16px]">delete</span>
                Delete
              </button>
            )}
          </div>
        </div>

        {/* Live Stats */}
        <div className="mt-5 flex items-center gap-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg px-5 py-3 text-center">
            <div className="text-3xl font-bold text-blue-600">{attendees.length}</div>
            <div className="text-xs text-blue-600 font-medium uppercase tracking-wider mt-1">Signed In</div>
          </div>
          {isOpen && (
            <div className="flex items-center gap-2 text-emerald-600">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-sm font-medium">Live -- auto-refreshing every 5s</span>
            </div>
          )}
        </div>
      </div>

      {/* Attendees Table */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-bold text-slate-900">Attendees ({attendees.length})</h2>
          {loadingAttendees && (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" />
          )}
        </div>

        {attendees.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <span className="material-symbols-outlined text-[36px]">group</span>
            <p className="mt-2 text-sm">No attendees yet. Share the tablet link to start collecting sign-ins.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left">
                <tr>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">#</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Surname</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">High School</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Email</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Gender</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">ID Number</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Signed In At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attendees.map((a, i) => (
                  <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3 text-slate-400">{i + 1}</td>
                    <td className="px-6 py-3 font-medium text-slate-900">{a.name}</td>
                    <td className="px-6 py-3 text-slate-700">{a.surname}</td>
                    <td className="px-6 py-3 text-slate-700">{a.highSchool}</td>
                    <td className="px-6 py-3 text-slate-700">{a.contactNo}</td>
                    <td className="px-6 py-3 text-slate-700">{a.email}</td>
                    <td className="px-6 py-3 text-slate-700 capitalize">{a.gender.toLowerCase().replace(/_/g, ' ')}</td>
                    <td className="px-6 py-3 text-slate-700 font-mono text-xs">{a.idNumber}</td>
                    <td className="px-6 py-3 text-slate-500 text-xs">
                      {new Date(a.submittedAt).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full mx-4 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <span className="material-symbols-outlined text-red-600 text-[20px]">warning</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900">Delete Attendance Register</h3>
            </div>
            <p className="text-sm text-slate-600 mb-2">
              Are you sure you want to delete <strong>{session.centerName}</strong>?
            </p>
            <p className="text-sm text-red-600 mb-6">
              This will permanently delete the register and all {attendees.length} attendee record{attendees.length !== 1 ? 's' : ''}. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2.5 text-sm font-medium border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMut.mutate()}
                disabled={deleteMut.isPending}
                className="px-4 py-2.5 text-sm font-bold bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:opacity-60"
              >
                {deleteMut.isPending ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
