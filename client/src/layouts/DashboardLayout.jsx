import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Server,
  Rocket,
  AlertTriangle,
  ScrollText,
  Settings,
  LogOut,
  Search,
  Bell,
  Menu,
  X,
  ShieldCheck,
  FlaskConical,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/infrastructure', label: 'Infrastructure', icon: Server },
  { to: '/deployments', label: 'Deployments', icon: Rocket },
  { to: '/incidents', label: 'Incidents', icon: AlertTriangle },
  { to: '/logs', label: 'Logs', icon: ScrollText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [activeIncidents, setActiveIncidents] = useState([]);
  const [warningServers, setWarningServers] = useState([]);
  const [alertCounts, setAlertCounts] = useState({ critical: 0, warning: 0, total: 0 });

  // Load active incidents and warning servers for the notification bell
  useEffect(() => {
    let active = true;
    const fetchAlerts = async () => {
      try {
        const res = await api.get('/incidents/alerts');
        const payload = res.data.data || {};
        if (active) {
          const nextIncidents = payload.activeIncidents || [];
          const nextWarnings = payload.warningServers || [];
          const nextCounts = payload.counts || {
            critical: nextIncidents.length,
            warning: nextWarnings.length,
            total: nextIncidents.length + nextWarnings.length,
          };
          setActiveIncidents(nextIncidents);
          setWarningServers(nextWarnings);
          setAlertCounts(nextCounts);
        }
      } catch {
        // Ignore silent notification polling error
      }
    };
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!globalSearch.trim()) return;
    navigate(`/infrastructure?search=${encodeURIComponent(globalSearch.trim())}`);
    setGlobalSearch('');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-surface">
      <div>
        {/* Brand */}
        <div className="flex h-16 items-center gap-3 border-b border-borderline px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/20">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-white">CloudOps Sentinel</p>
            <p className="truncate text-[11px] text-cyan-400/90">Simulated DevOps Lab</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="mt-4 space-y-1 px-3" aria-label="Primary Navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-blue-600/20 text-blue-300 ring-1 ring-blue-500/30'
                    : 'text-slate-400 hover:bg-elevated hover:text-slate-100'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
              {label === 'Incidents' && alertCounts.critical > 0 && (
                <span className="ml-auto rounded-full bg-red-500/20 px-2 py-0.5 text-[11px] font-semibold text-red-300">
                  {alertCounts.critical}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Bottom Simulation Disclaimer + Logout */}
      <div className="space-y-3 border-t border-borderline p-4">
        <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <FlaskConical className="h-3.5 w-3.5 shrink-0" />
            <span>Simulation Mode</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-amber-200/80">
            All metrics, servers, and deployments are simulated in MongoDB for educational use.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition hover:bg-red-500/10 hover:text-red-300"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-borderline lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-borderline">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1 text-slate-400 hover:text-white"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-borderline bg-surface/90 px-4 backdrop-blur md:px-6">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-400 hover:bg-elevated hover:text-white lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form onSubmit={handleSearchSubmit} className="relative hidden w-full max-w-md sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search servers by name, ID, hostname, or IP..."
                className="w-full rounded-lg border border-borderline bg-canvas pl-9 pr-4 py-1.5 text-sm text-slate-200 placeholder-slate-500 outline-none transition focus:border-blue-500"
              />
            </form>
          </div>

          <div className="flex items-center gap-3 md:gap-4">
            <span className="hidden text-xs font-medium text-slate-400 md:inline">{today}</span>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative rounded-lg border border-borderline bg-elevated p-2 text-slate-300 transition hover:border-slate-500 hover:text-white"
                aria-label="View active alerts"
              >
                <Bell className="h-4 w-4" />
                {alertCounts.total > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                    {alertCounts.total > 99 ? '99+' : alertCounts.total}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-borderline bg-card shadow-2xl">
                  <div className="flex items-center justify-between border-b border-borderline px-4 py-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Active Alerts ({alertCounts.total})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/incidents');
                      }}
                      className="text-xs text-blue-400 hover:underline"
                    >
                      View incidents
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {alertCounts.total === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-slate-400">
                        No active incidents or warning servers right now.
                      </p>
                    ) : (
                      <>
                        {activeIncidents.length > 0 && (
                          <div>
                            <div className="border-b border-borderline bg-surface/60 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-red-300">
                              Critical Incidents ({alertCounts.critical})
                            </div>
                            <div className="divide-y divide-borderline">
                              {activeIncidents.map((inc) => (
                                <button
                                  key={inc._id}
                                  type="button"
                                  onClick={() => {
                                    setNotifOpen(false);
                                    navigate('/incidents');
                                  }}
                                  className="block w-full px-4 py-2.5 text-left transition hover:bg-elevated"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-[11px] text-slate-400">
                                      {inc.incidentId}
                                    </span>
                                    <StatusBadge value={inc.severity} />
                                  </div>
                                  <p className="mt-1 truncate text-xs font-medium text-slate-200">
                                    {inc.title}
                                  </p>
                                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                    {inc.server?.name || 'Unknown server'} · {inc.status}
                                  </p>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {warningServers.length > 0 && (
                          <div>
                            <div className="flex items-center justify-between border-y border-borderline bg-surface/60 px-4 py-1.5">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                                Warning Servers ({alertCounts.warning})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setNotifOpen(false);
                                  navigate('/infrastructure?status=Warning');
                                }}
                                className="text-[10px] text-amber-300 hover:underline"
                              >
                                View all
                              </button>
                            </div>
                            <div className="divide-y divide-borderline">
                              {warningServers.map((srv) => (
                                <button
                                  key={srv._id}
                                  type="button"
                                  onClick={() => {
                                    setNotifOpen(false);
                                    navigate(`/infrastructure/${srv._id}`);
                                  }}
                                  className="block w-full px-4 py-2.5 text-left transition hover:bg-elevated"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="truncate text-xs font-medium text-slate-200">
                                      {srv.name}
                                    </span>
                                    <StatusBadge value={srv.status} showDot />
                                  </div>
                                  <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                                    CPU {srv.cpuUtilization}% · RAM {srv.memoryUtilization}% · Disk{' '}
                                    {srv.diskUtilization}%
                                  </p>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="flex items-center gap-2.5 border-l border-borderline pl-3 md:pl-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600/30 text-xs font-bold text-blue-300 ring-1 ring-blue-500/40">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold text-slate-100 leading-tight">{user?.name}</p>
                <p className="text-[11px] text-slate-400 leading-tight">{user?.role}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
