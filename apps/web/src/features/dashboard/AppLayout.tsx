import { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthProvider';
import { adminApi, type Notification } from '@/features/admin/api';

const NAV_ITEMS = [
  { path: '/', label: 'Operations', icon: 'space_dashboard' },
  { path: '/attendance', label: 'Attendance', icon: 'how_to_reg' },
  { path: '/socials', label: 'Socials', icon: 'campaign' },
  { path: '/storage', label: 'Storage', icon: 'cloud' },
  { path: '/audit', label: 'Audit', icon: 'fact_check', adminOnly: true },
  { path: '/admin/staff', label: 'Staff', icon: 'group', adminOnly: true },
  { path: '/admin/settings', label: 'Settings', icon: 'settings', adminOnly: true },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications-dropdown'],
    queryFn: () => adminApi.listNotifications(10),
    refetchInterval: 30000,
  });

  // Close dropdown when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.adminOnly || user?.role === 'ADMIN',
  ).filter(
    (item) => {
      if (item.path === '/') return true;
      const module = item.label.toUpperCase();
      return user?.role === 'ADMIN' || user?.modules?.includes(module);
    },
  );

  const priorityStyles: Record<string, string> = {
    URGENT: 'bg-red-100 text-red-700 border-red-200',
    SYSTEM: 'bg-blue-100 text-blue-700 border-blue-200',
    GENERAL: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  const priorityIcons: Record<string, string> = {
    URGENT: 'priority_high',
    SYSTEM: 'info',
    GENERAL: 'chat_bubble',
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="fixed top-0 left-0 w-full z-50 bg-[#1E3A8A] text-white shadow-sm">
        <div className="h-20 w-full px-4 lg:px-6 flex items-center justify-between border-b-4 border-blue-600">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white text-blue-600 flex items-center justify-center font-bold text-lg shadow-sm rounded">
                <span className="material-symbols-outlined text-[24px]">grid_view</span>
              </div>
              <div className="flex flex-col">
                <span className="font-bold tracking-wider text-sm uppercase leading-none">BOUNDLESS TECH</span>
                <span className="text-blue-200 text-[11px] tracking-wider uppercase">Internal Ops</span>
              </div>
            </div>

            <div className="h-6 w-px bg-white/20 hidden md:block" />

            <div className="hidden md:flex items-center gap-4">
              <button
                onClick={logout}
                className="flex items-center gap-1.5 text-blue-200 hover:text-white transition-colors text-xs"
              >
                <span className="material-symbols-outlined text-[16px]">power_settings_new</span>
                <span>Logout</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Notifications dropdown */}
            <div ref={notifRef} className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative flex items-center gap-1.5 text-blue-200 hover:text-white transition-colors text-xs cursor-pointer p-1.5 rounded-lg hover:bg-white/10"
              >
                <span className="material-symbols-outlined text-[20px]">notifications</span>
                {notifications.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-orange-500 text-white text-[10px] font-bold ring-2 ring-[#1E3A8A] px-1">
                    {notifications.length > 9 ? '9+' : notifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">Notifications</span>
                    <span className="text-[11px] text-slate-400">{notifications.length} messages</span>
                  </div>

                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <span className="material-symbols-outlined text-slate-300 text-[32px]">notifications_off</span>
                        <p className="text-sm text-slate-400 mt-2">No notifications</p>
                      </div>
                    ) : (
                      notifications.map((n: Notification) => (
                        <div key={n.id} className="px-4 py-3 border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                          <div className="flex items-start gap-3">
                            <div className={`mt-0.5 w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 border ${priorityStyles[n.priority] || priorityStyles.GENERAL}`}>
                              <span className="material-symbols-outlined text-[14px]">{priorityIcons[n.priority] || 'chat_bubble'}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-semibold text-slate-900 truncate">{n.title}</div>
                              <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.body}</div>
                              <div className="flex items-center gap-2 mt-1.5">
                                <span className="text-[10px] text-slate-400">
                                  {n.createdBy.name} {n.createdBy.surname}
                                </span>
                                <span className="text-[10px] text-slate-300">·</span>
                                <span className="text-[10px] text-slate-400">
                                  {formatTimeAgo(n.createdAt)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="h-8 w-px bg-white/20 hidden sm:block" />

            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-medium text-white leading-tight">
                  {user?.name} {user?.surname}
                </div>
                <div className="text-[11px] text-blue-200 opacity-90 leading-tight">
                  {user?.email}
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-[18px]">person</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <aside className="fixed left-0 top-20 h-[calc(100vh-5rem)] w-64 bg-slate-50 z-40 flex-col pt-5 pb-6 border-r border-slate-200 hidden lg:flex">
        <div className="px-5 mb-3 text-slate-400 text-[11px] uppercase tracking-wider font-semibold">Navigation</div>
        <nav className="flex-1 px-3 flex flex-col gap-1">
          {visibleNav.map((item) => {
            const isActive = item.path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center px-3 py-2.5 rounded-md transition-all text-sm ${
                  isActive
                    ? 'bg-blue-600 text-white font-medium'
                    : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                <span className="material-symbols-outlined mr-3 text-[20px]">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="px-5 pt-4 border-t border-slate-200 flex items-center justify-between text-slate-400">
          <span className="text-[11px] font-semibold">BOUNDLESS HUB v1.0</span>
          <span className="w-2 h-2 rounded-full bg-green-500" />
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-64">
        <main className="relative pt-20 min-h-screen w-full px-4 lg:px-6 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-ZA');
}
