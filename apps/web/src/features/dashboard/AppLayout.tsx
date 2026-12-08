import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';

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

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.adminOnly || user?.role === 'ADMIN',
  ).filter(
    (item) => {
      if (item.path === '/') return true;
      const module = item.label.toUpperCase();
      return user?.role === 'ADMIN' || user?.modules?.includes(module);
    },
  );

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
              <span className="relative flex items-center gap-1.5 text-blue-200 hover:text-white transition-colors text-xs cursor-pointer">
                <span className="material-symbols-outlined text-[16px]">notifications</span>
                <span>Notifications</span>
                <span className="w-2 h-2 rounded-full bg-orange-500 absolute -top-0.5 right-0 ring-2 ring-[#1E3A8A]" />
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-medium text-white leading-tight">
                {user?.name} {user?.surname}
              </div>
              <div className="text-[11px] text-blue-200 opacity-90 leading-tight">
                {user?.email}
              </div>
            </div>
            <div className="h-8 w-px bg-white/20 hidden sm:block" />
            <div className="flex items-center gap-3">
              <span className="font-bold tracking-tight text-white uppercase hidden lg:inline-block text-sm">Boundless Hub</span>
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
