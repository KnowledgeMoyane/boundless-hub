import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createSessionSchema, type CreateSessionInput, PROVINCES, GRADES } from '@boundless-hub/shared';
import { attendanceApi, type AttendanceSession } from './api';
import { useAuth } from '../auth/AuthProvider';

export function SessionListPage() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['attendance-sessions'],
    queryFn: attendanceApi.listSessions,
    refetchInterval: 8000,
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Attendance Register</h1>
          <p className="text-sm text-slate-500 mt-1">Manage school sessions and digital sign-in registers</p>
        </div>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          New Register
        </button>
      </div>

      {/* Create Form */}
      {showCreate && (
        <CreateSessionForm
          onCreated={() => {
            setShowCreate(false);
            queryClient.invalidateQueries({ queryKey: ['attendance-sessions'] });
          }}
          onCancel={() => setShowCreate(false)}
        />
      )}

      {/* Sessions List */}
      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : sessions.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-lg border border-slate-200">
          <span className="material-symbols-outlined text-slate-300 text-[48px]">how_to_reg</span>
          <p className="text-slate-500 mt-3">No registers yet. Create one above.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {sessions.map((s) => (
            <SessionRow key={s.id} session={s} />
          ))}
        </div>
      )}
    </div>
  );
}

function CreateSessionForm({ onCreated, onCancel }: { onCreated: () => void; onCancel: () => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateSessionInput>({
    resolver: zodResolver(createSessionSchema),
    defaultValues: { sessionDate: new Date().toISOString().slice(0, 10) },
  });

  const mutation = useMutation({
    mutationFn: attendanceApi.createSession,
    onSuccess: onCreated,
  });

  return (
    <form
      onSubmit={handleSubmit((data) => mutation.mutateAsync(data))}
      className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm"
    >
      <h2 className="text-lg font-bold text-slate-900 mb-4">New Register</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Center Name</label>
          <input
            {...register('centerName')}
            className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20"
            placeholder="e.g. Soweto Innovation Hub"
          />
          {errors.centerName && <p className="text-red-500 text-xs mt-1">{errors.centerName.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Province</label>
          <select
            {...register('province')}
            className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="">Select province</option>
            {PROVINCES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          {errors.province && <p className="text-red-500 text-xs mt-1">{errors.province.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Grade</label>
          <select
            {...register('grade')}
            className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="">Select grade</option>
            {GRADES.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          {errors.grade && <p className="text-red-500 text-xs mt-1">{errors.grade.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
          <input
            {...register('sessionDate')}
            type="date"
            className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20"
          />
          {errors.sessionDate && <p className="text-red-500 text-xs mt-1">{errors.sessionDate.message}</p>}
        </div>
      </div>
      <div className="mt-4">
        <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
        <textarea
          {...register('description')}
          rows={2}
          className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20"
          placeholder="e.g. Maths revision, morning session"
        />
      </div>
      {mutation.error && (
        <p className="text-red-500 text-sm mt-3">{(mutation.error as Error).message}</p>
      )}
      <div className="flex gap-3 mt-5">
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-60"
        >
          {isSubmitting ? 'Creating...' : 'Create Register'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function SessionRow({ session: s }: { session: AttendanceSession }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isOpen = s.status === 'OPEN';
  const isAdmin = user?.role === 'ADMIN';
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const closeMut = useMutation({
    mutationFn: () => attendanceApi.closeSession(s.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['attendance-sessions'] }),
  });

  const reopenMut = useMutation({
    mutationFn: () => attendanceApi.reopenSession(s.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['attendance-sessions'] }),
  });

  const deleteMut = useMutation({
    mutationFn: () => attendanceApi.deleteSession(s.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['attendance-sessions'] }),
  });

  const handleToggle = () => {
    if (isOpen) {
      if (!confirm('Close this register? The tablet will stop accepting sign-ins.')) return;
      closeMut.mutate();
    } else {
      reopenMut.mutate();
    }
  };

  const handleExport = async () => {
    const blob = await attendanceApi.exportCsv(s.id);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${s.centerName}-${s.sessionDate}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const tabletLink = `${window.location.origin}/attendance/register/${s.id}`;

  return (
    <>
      <div className="bg-white rounded-lg border border-slate-200 p-5 flex flex-wrap justify-between gap-4 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex-1 min-w-[200px]">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-base font-bold text-slate-900">{s.centerName}</h3>
            <span
              className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full border ${
                isOpen
                  ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                  : 'text-slate-500 bg-slate-100 border-slate-200'
              }`}
            >
              {s.status}
            </span>
          </div>
          <p className="text-sm text-slate-500">
            {s.grade} · {s.province} · {s.sessionDate}
          </p>
          {s.description && <p className="text-sm text-slate-400 mt-1">{s.description}</p>}
          <p className="text-sm font-bold text-slate-900 mt-2">
            {s.attendeeCount ?? 0} signed in
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate(`/attendance/${s.id}`)}
            className="flex items-center gap-1.5 px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-slate-700"
          >
            <span className="material-symbols-outlined text-[16px]">visibility</span>
            View
          </button>
          {isOpen && (
            <a
              href={tabletLink}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-slate-700"
            >
              <span className="material-symbols-outlined text-[16px]">tablet</span>
              Tablet
            </a>
          )}
          <button
            onClick={() => navigator.clipboard?.writeText(tabletLink)}
            className="flex items-center gap-1.5 px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-slate-700"
          >
            <span className="material-symbols-outlined text-[16px]">content_copy</span>
            Link
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-slate-700"
          >
            <span className="material-symbols-outlined text-[16px]">download</span>
            CSV
          </button>
          <button
            onClick={handleToggle}
            className={`flex items-center gap-1.5 px-3 py-2 text-sm border rounded-lg transition-colors font-medium ${
              isOpen
                ? 'border-red-300 text-red-600 hover:bg-red-50'
                : 'border-emerald-300 text-emerald-600 hover:bg-emerald-50'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">{isOpen ? 'lock' : 'lock_open'}</span>
            {isOpen ? 'Close' : 'Reopen'}
          </button>
          {isAdmin && (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-sm border border-red-300 rounded-lg hover:bg-red-50 transition-colors text-red-600 font-medium"
            >
              <span className="material-symbols-outlined text-[16px]">delete</span>
              Delete
            </button>
          )}
        </div>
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
              Are you sure you want to delete <strong>{s.centerName}</strong>?
            </p>
            <p className="text-sm text-red-600 mb-6">
              This will permanently delete the register and all {s.attendeeCount ?? 0} attendee record{(s.attendeeCount ?? 0) !== 1 ? 's' : ''}. This action cannot be undone.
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
    </>
  );
}
