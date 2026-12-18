import { Menu, PanelLeftOpen, Wifi } from 'lucide-react';
import { useEffect, useState } from 'react';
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
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 sm:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-3">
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
            className="btn-ghost hidden p-2 lg:inline-flex"
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        ) : null}
        <p className="hidden truncate text-sm font-medium text-slate-500 md:block">
          {formatDhaka(now, 'MMM d, yyyy · hh:mm a')}
        </p>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Wifi className="hidden h-4 w-4 text-brand-500 sm:block" />
        <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1 pr-2 sm:pr-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">
            {(user?.name || 'U').charAt(0)}
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-semibold leading-tight text-slate-800">{user?.name}</p>
            <p className="text-[11px] text-slate-500">{t.roles[user?.role] || user?.role}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
