import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthProvider';
import { adminApi, type Notification } from '@/features/admin/api';

const MODULES = [
  {
    id: 'socials',
    label: 'Socials',
    path: '/socials',
    workspace: '01',
    icon: 'campaign',
    description: 'Multi-Platform Publishing | TikTok | Instagram | Facebook',
    gradient: 'from-blue-600 to-indigo-800',
    bgImage: '/images/social-3.jpg',
  },
  {
    id: 'attendance',
    label: 'Attendance Register',
    path: '/attendance',
    workspace: '02',
    icon: 'how_to_reg',
    description: 'School Sessions | Digital Sign-In | Facilitator Logs',
    gradient: 'from-emerald-600 to-teal-800',
    bgImage: '/images/social-2.jpg',
  },
  {
    id: 'storage',
    label: 'Storage',
    path: '/storage',
    workspace: '03',
    icon: 'cloud',
    description: 'Google Drive | File Management | Shared Documents',
    gradient: 'from-cyan-600 to-blue-800',
    bgImage: '/images/social-1.jpg',
  },
  {
    id: 'audit',
    label: 'Audit',
    path: '/audit',
    workspace: '04',
    icon: 'fact_check',
    description: 'Activity Logs | System Reports | Compliance',
    gradient: 'from-slate-600 to-slate-800',
    bgImage: '/images/boundless-team.jpg',
    adminOnly: true,
  },
];

const PRIORITY_STYLES: Record<string, { border: string; badge: string; badgeText: string }> = {
  URGENT: { border: 'border-orange-500', badge: 'bg-orange-500 text-white', badgeText: 'Urgent Notice' },
  SYSTEM: { border: 'border-blue-600', badge: 'bg-blue-600 text-white', badgeText: 'System Maintenance' },
  GENERAL: { border: 'border-slate-300', badge: 'bg-slate-200 text-slate-700', badgeText: 'General Notice' },
};

export function DashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === 'ADMIN';
  const [showCreate, setShowCreate] = useState(false);

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-ZA', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
    timeZone: 'Africa/Johannesburg',
  });

  const availableModules = MODULES.filter((m) => {
    if (m.adminOnly && !isAdmin) return false;
    if (m.id === 'audit') return isAdmin;
    return isAdmin || user?.modules?.includes(m.id.toUpperCase());
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => adminApi.listNotifications(10),
  });

  const deleteMut = useMutation({
    mutationFn: adminApi.deleteNotification,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <div className="w-full max-w-7xl mx-auto space-y-8">
      {/* Status Ribbon */}
      <div className="w-full bg-white px-5 py-3 flex flex-wrap items-center justify-between gap-4 shadow-sm rounded-lg border border-slate-200">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] uppercase tracking-wider text-slate-900 font-semibold">System Operational</span>
          </div>
          <span className="text-slate-300 text-xs">|</span>
          <div className="flex items-center gap-1.5 text-slate-500 text-xs">
            <span className="material-symbols-outlined text-[16px]">schedule</span>
            <span>Active Session · {dateStr} · Johannesburg (SAST)</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-slate-500 text-xs">
          <span className="material-symbols-outlined text-[16px]">verified_user</span>
          <span>Access Level: <span className="text-slate-900 font-semibold">{user?.role}</span></span>
        </div>
      </div>

      {/* Module Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-semibold uppercase tracking-tight text-slate-900 text-sm">Primary Operations Workspaces</span>
            <span className="bg-slate-100 text-blue-600 px-2 py-0.5 text-[11px] font-semibold rounded">{availableModules.length} ACTIVE</span>
          </div>
          <span className="text-xs text-slate-500 hidden sm:block">Select a module to launch</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {availableModules.map((m) => (
            <Link
              key={m.id}
              to={m.path}
              className="group relative block aspect-video w-full overflow-hidden bg-slate-800 shadow-md hover:shadow-xl transition-all duration-300 rounded-lg"
            >
              <img
                src={m.bgImage}
                alt=""
                className="absolute inset-0 w-full h-full object-cover blur-[3px] scale-110 group-hover:scale-115 group-hover:blur-[2px] transition-all duration-500"
              />
              <div className={`absolute inset-0 bg-gradient-to-br ${m.gradient} opacity-60 group-hover:opacity-50 transition-opacity duration-300`} />
              <div className="absolute top-3 left-3 bg-[#1E3A8A]/90 backdrop-blur-sm text-white px-2 py-1 flex items-center gap-1.5 shadow-sm rounded">
                <span className="material-symbols-outlined text-[15px]">{m.icon}</span>
                <span className="text-[11px] uppercase tracking-wider font-semibold">Workspace {m.workspace}</span>
              </div>
              <div className="absolute bottom-0 inset-x-0 bg-slate-950/85 backdrop-blur-sm px-6 py-4 flex flex-col justify-center items-end text-right transition-colors duration-200 group-hover:bg-slate-950/95">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-white/70 group-hover:translate-x-1 group-hover:text-white transition-all text-[20px]">arrow_forward</span>
                  <h3 className="text-xl font-bold text-white tracking-tight">{m.label}</h3>
                </div>
                <p className="text-[11px] text-slate-300 mt-1">{m.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Notifications */}
      <div className="bg-white shadow-sm rounded-lg border border-slate-200 flex flex-col">
        <div className="bg-slate-50 px-5 py-3 flex items-center justify-between border-b border-slate-200 rounded-t-lg">
          <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
            <span className="material-symbols-outlined text-blue-600 text-[20px]">campaign</span>
            <span>Admin Notifications & Operational Broadcasts</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="bg-blue-50 text-blue-600 px-2 py-0.5 text-[11px] uppercase tracking-wider font-semibold rounded">HQ Admin Desk</span>
            {isAdmin && (
              <button
                onClick={() => setShowCreate(!showCreate)}
                className="flex items-center gap-1 px-2.5 py-1 bg-blue-600 text-white text-[11px] font-semibold rounded hover:bg-blue-700 transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]">add</span>
                New
              </button>
            )}
          </div>
        </div>

        <div className="p-5 space-y-4">
          {showCreate && isAdmin && (
            <CreateNotificationForm
              onDone={() => {
                setShowCreate(false);
                queryClient.invalidateQueries({ queryKey: ['notifications'] });
              }}
              onCancel={() => setShowCreate(false)}
            />
          )}

          {notifications.length === 0 ? (
            <p className="text-center text-slate-400 text-sm py-6">No notifications yet.</p>
          ) : (
            notifications.map((n) => {
              const style = PRIORITY_STYLES[n.priority] || PRIORITY_STYLES.GENERAL;
              return (
                <div key={n.id} className={`p-4 bg-slate-50 border-l-4 ${style.border} rounded-r-lg flex flex-col gap-2`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`${style.badge} px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider rounded`}>
                        {style.badgeText}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">{n.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500 shrink-0">
                        {new Date(n.createdAt).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                      {isAdmin && (
                        <button
                          onClick={() => deleteMut.mutate(n.id)}
                          className="text-slate-400 hover:text-red-500 transition-colors"
                          title="Delete"
                        >
                          <span className="material-symbols-outlined text-[16px]">close</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{n.body}</p>
                  <span className="text-[10px] text-slate-400">— {n.createdBy.name} {n.createdBy.surname}</span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="pt-4 pb-2 flex flex-col sm:flex-row items-center justify-between text-slate-400 text-[11px] gap-2">
        <div className="flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[16px] text-blue-600">security</span>
          <span>Boundless Tech Internal Operations v1.0 · Secure Network</span>
        </div>
      </div>
    </div>
  );
}

function CreateNotificationForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [form, setForm] = useState({ title: '', body: '', priority: 'GENERAL' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await adminApi.createNotification(form);
      onDone();
    } catch (e: any) {
      setError(e.response?.data?.message || 'Failed to create notification');
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-blue-200 rounded-lg p-4 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Notification title"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
          />
        </div>
        <select
          value={form.priority}
          onChange={(e) => setForm({ ...form, priority: e.target.value })}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
        >
          <option value="GENERAL">General</option>
          <option value="SYSTEM">System</option>
          <option value="URGENT">Urgent</option>
        </select>
      </div>
      <textarea
        required
        rows={2}
        value={form.body}
        onChange={(e) => setForm({ ...form, body: e.target.value })}
        placeholder="Notification message..."
        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 resize-none"
      />
      {error && <p className="text-red-500 text-xs">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60">
          {loading ? 'Sending...' : 'Send Notification'}
        </button>
        <button type="button" onClick={onCancel} className="px-4 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-600">Cancel</button>
      </div>
    </form>
  );
}
