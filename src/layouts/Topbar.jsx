import { CalendarDays, Menu, PanelLeftOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/hooks/useUiStore';
import { t } from '@/config/strings';
import { formatDhaka } from '@/lib/utils';

export function Topbar({ onMenu }) {
  const user = useAuthStore((s) => s.user);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          className="btn-ghost p-2 lg:hidden"
          onClick={onMenu}
          aria-label="Menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        {collapsed ? (
          <button
            type="button"
            className="hidden h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 lg:inline-flex"
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        ) : null}
        <div className="hidden items-center gap-2 text-xs font-medium text-slate-500 md:flex">
          <CalendarDays className="h-4 w-4 text-brand-600" />
          <span>{formatDhaka(now, 'EEE, MMM d, yyyy · hh:mm a')}</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <NotificationBell />

        <div className="hidden items-center gap-1.5 text-xs font-semibold text-emerald-600 sm:flex">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span>Online</span>
        </div>

        <span className="hidden h-5 w-px bg-slate-200 sm:block" aria-hidden="true" />

        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
            {(user?.name || 'U').charAt(0)}
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-semibold leading-tight text-slate-800">{user?.name}</p>
            <p className="text-[11px] leading-tight text-slate-400">
              {t.roles[user?.role] || user?.role}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
