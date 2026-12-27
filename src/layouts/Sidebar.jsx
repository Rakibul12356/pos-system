import { NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PanelLeftClose, ShoppingCart, LogOut, Store } from 'lucide-react';
import { NAV_ITEMS } from '@/config/nav';
import { tKey, t } from '@/config/strings';
import { hasPermission } from '@/config/permissions';
import { useAuthStore } from '@/store/authStore';
import { useLogout } from '@/hooks/auth/useAuth';
import { useNotifications } from '@/hooks/notifications/useNotifications';
import { useUiStore } from '@/hooks/useUiStore';
import api from '@/lib/axios';
import { cn } from '@/lib/utils';
import { env } from '@/config/env';

export function Sidebar({ onNavigate, forceExpanded = false }) {
  const user = useAuthStore((s) => s.user);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const logout = useLogout();
  const settingsQ = useQuery({
    queryKey: ['settings'],
    queryFn: async () => (await api.get('/settings')).data,
  });
  const shopName = settingsQ.data?.shop_name || 'Dokaan Mart';
  const notificationsQ = useNotifications();
  const unreadCount = notificationsQ.data?.unread_count || 0;
  const isCollapsed = forceExpanded ? false : collapsed;
  const items = NAV_ITEMS.filter((item) => hasPermission(user?.role, item.permission));

  return (
    <aside
      className={cn(
        'flex h-full flex-col bg-brand-600 text-white transition-[width] duration-200',
        isCollapsed ? 'w-[4.75rem]' : 'w-[16rem]',
      )}
    >
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-white/10',
          isCollapsed ? 'justify-center px-2' : 'gap-3 px-4',
        )}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white shadow-sm">
          <ShoppingCart className="h-5 w-5" />
        </div>
        {!isCollapsed ? (
          <>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-extrabold tracking-tight text-white">
                {env.appName}
              </p>
            </div>
            <button
              type="button"
              className="hidden rounded-lg p-1.5 text-white/90 hover:bg-white/15 lg:inline-flex"
              onClick={toggleSidebar}
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </>
        ) : null}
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
                    ? 'bg-white text-brand-600 shadow-sm'
                    : 'text-white/95 hover:bg-white/15',
                )
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!isCollapsed ? <span className="flex-1 truncate">{label}</span> : null}
              {!isCollapsed && item.to === '/notifications' && unreadCount > 0 ? (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold leading-none text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>

      <div className={cn('mt-auto space-y-3 border-t border-white/10 p-3', isCollapsed && 'px-2')}>
        {!isCollapsed ? (
          <div className="rounded-2xl bg-black/15 p-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
                <Store className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{shopName}</p>
                <p className="flex items-center gap-1.5 text-xs text-white/90">
                  <span className="h-2 w-2 rounded-full bg-white" />
                  Online
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {!isCollapsed ? (
          <div className="flex items-center gap-2 px-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-sm font-bold text-white">
              {(user?.name || 'U').charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
              <p className="truncate text-xs text-white/85">{t.roles[user?.role] || user?.role}</p>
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
