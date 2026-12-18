import { NavLink } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, ShoppingCart, LogOut, Store } from 'lucide-react';
import { NAV_ITEMS } from '@/config/nav';
import { tKey, t } from '@/config/strings';
import { hasPermission } from '@/config/permissions';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useLogout } from '@/features/auth/hooks/useAuth';
import { useUiStore } from '@/hooks/useUiStore';
import { cn } from '@/lib/utils';
import { env } from '@/config/env';

export function Sidebar({ onNavigate, forceExpanded = false }) {
  const user = useAuthStore((s) => s.user);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const logout = useLogout();
  const isCollapsed = forceExpanded ? false : collapsed;
  const items = NAV_ITEMS.filter((item) => hasPermission(user?.role, item.permission));

  return (
    <aside
      className={cn(
        'flex h-full flex-col text-white transition-[width] duration-200',
        isCollapsed ? 'w-[4.75rem]' : 'w-[16rem]',
      )}
      style={{
        background: 'linear-gradient(180deg, #064e3b 0%, #065f46 45%, #047857 100%)',
      }}
    >
      <div
        className={cn(
          'flex items-center gap-3 border-b border-white/10',
          isCollapsed ? 'flex-col px-2 py-4' : 'px-4 py-5',
        )}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-400 text-white shadow-sm">
          <ShoppingCart className="h-5 w-5" />
        </div>
        {!isCollapsed ? (
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-extrabold tracking-tight text-white">
              {env.appName}
            </p>
            <p className="truncate text-[11px] text-emerald-100/80">Smart Shop, Smart Business</p>
          </div>
        ) : null}
        <button
          type="button"
          className="hidden rounded-lg p-1.5 text-emerald-100 hover:bg-white/10 lg:inline-flex"
          onClick={toggleSidebar}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto p-3" aria-label="Main">
        {items.map((item) => {
          const Icon = item.icon;
          const label = tKey(item.labelKey);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onNavigate}
              title={label}
              className={({ isActive }) =>
                cn(
                  'flex items-center rounded-xl py-2.5 text-sm font-semibold transition',
                  isCollapsed ? 'justify-center px-2' : 'gap-3 px-3',
                  isActive
                    ? 'bg-brand-400 text-white shadow-sm'
                    : 'text-emerald-50 hover:bg-white/10',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!isCollapsed ? <span className="truncate">{label}</span> : null}
            </NavLink>
          );
        })}
      </nav>

      <div className={cn('mt-auto space-y-3 border-t border-white/10 p-3', isCollapsed && 'px-2')}>
        {!isCollapsed ? (
          <div className="rounded-2xl bg-black/20 p-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                <Store className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">Dokaan Mart</p>
                <p className="flex items-center gap-1.5 text-xs text-emerald-100">
                  <span className="h-2 w-2 rounded-full bg-brand-300" />
                  Online
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {!isCollapsed ? (
          <div className="flex items-center gap-2 px-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-400 text-sm font-bold text-white">
              {(user?.name || 'U').charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
              <p className="truncate text-xs text-emerald-100/80">{t.roles[user?.role] || user?.role}</p>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          className={cn(
            'flex w-full items-center gap-2 rounded-xl bg-white/10 py-2.5 text-sm font-semibold text-white hover:bg-white/15',
            isCollapsed ? 'justify-center px-2' : 'px-3',
          )}
          onClick={() => logout.mutate()}
        >
          <LogOut className="h-4 w-4" />
          {!isCollapsed ? t.common.logout : null}
        </button>
      </div>
    </aside>
  );
}
