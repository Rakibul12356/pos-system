import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  BellRing,
  Check,
  CheckCheck,
  ExternalLink,
  PackageX,
  Receipt,
  Search,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { StockStatCard } from '@/components/inventory/StockStatCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useClearReadNotifications,
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/hooks/notifications/useNotifications';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useAuthStore } from '@/store/authStore';
import { hasPermission } from '@/config/permissions';
import { cn, formatDhaka } from '@/lib/utils';
import { t } from '@/config/strings';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'stock', label: 'Stock Alerts' },
  { id: 'sale', label: 'New Sales' },
];

export default function NotificationsPage() {
  const [typeFilter, setTypeFilter] = useState('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const debounced = useDebouncedValue(q, 200);
  const user = useAuthStore((s) => s.user);

  const notificationsQ = useNotifications({
    type: typeFilter === 'all' ? undefined : typeFilter,
    q: debounced || undefined,
  });
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const deleteOne = useDeleteNotification();
  const clearRead = useClearReadNotifications();

  const stats = notificationsQ.data?.stats || { total: 0, unread: 0, stock: 0, sale: 0 };
  const allItems = useMemo(() => notificationsQ.data?.data || [], [notificationsQ.data]);
  const totalPages = Math.max(1, Math.ceil(allItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedItems = useMemo(
    () => allItems.slice((safePage - 1) * pageSize, safePage * pageSize),
    [allItems, safePage],
  );

  const canGoToLink = (item) => {
    if (item.link === '/inventory') return hasPermission(user?.role, 'inventory');
    if (item.link === '/sales') return hasPermission(user?.role, 'sales');
    return false;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        subtitle="System stock alerts and real-time new sale notifications."
        actions={
          <>
            <Button
              variant="secondary"
              disabled={stats.total === 0 || stats.total === stats.unread || clearRead.isPending}
              onClick={() => clearRead.mutate(false)}
            >
              <Trash2 className="h-4 w-4" />
              Clear Read
            </Button>
            <Button
              disabled={stats.unread === 0 || markAllRead.isPending}
              onClick={() => markAllRead.mutate()}
            >
              <CheckCheck className="h-4 w-4" />
              Mark All Read
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StockStatCard label="Total Notifications" value={stats.total} icon={Bell} tone="green" />
        <StockStatCard label="Unread" value={stats.unread} icon={BellRing} tone="blue" />
        <StockStatCard
          label="Stock Alerts"
          value={stats.stock}
          icon={AlertTriangle}
          tone="amber"
        />
        <StockStatCard label="New Sales" value={stats.sale} icon={Receipt} tone="green" />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setTypeFilter(tab.id);
                  setPage(1);
                }}
                className={cn(
                  'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition',
                  typeFilter === tab.id
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {tab.label}
                {tab.id === 'unread' && stats.unread > 0 ? ` (${stats.unread})` : ''}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input h-10 pl-10"
              placeholder="Search notifications…"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              aria-label={t.common.search}
            />
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {notificationsQ.isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : notificationsQ.isError ? (
          <div className="p-6 text-center text-sm text-rose-600">
            {t.common.error}{' '}
            <button type="button" className="underline" onClick={notificationsQ.refetch}>
              {t.common.retry}
            </button>
          </div>
        ) : pagedItems.length === 0 ? (
          <div className="p-8">
            <EmptyState title="No notifications found" />
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100">
              {pagedItems.map((item) => {
                const isStock = item.type === 'stock';
                const isOut = isStock && item.severity === 'danger';
                return (
                  <div
                    key={item.id}
                    className={cn(
                      'flex flex-col gap-3 p-4 transition hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between',
                      !item.read && 'bg-emerald-50/35',
                    )}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                          isStock
                            ? isOut
                              ? 'bg-rose-50 text-rose-600'
                              : 'bg-amber-50 text-amber-600'
                            : 'bg-emerald-50 text-emerald-600',
                        )}
                      >
                        {isStock ? (
                          isOut ? (
                            <PackageX className="h-5 w-5" />
                          ) : (
                            <AlertTriangle className="h-5 w-5" />
                          )
                        ) : (
                          <Receipt className="h-5 w-5" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                          <Badge tone={isStock ? (isOut ? 'red' : 'amber') : 'green'}>
                            {isStock ? (isOut ? 'Out of Stock' : 'Low Stock') : 'New Sale'}
                          </Badge>
                          {!item.read ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                              New
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-sm text-slate-600">{item.message}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          {formatDhaka(item.created_at, 'dd MMM yyyy, hh:mm a')}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {canGoToLink(item) ? (
                        <Link
                          to={item.link}
                          onClick={() => {
                            if (!item.read) markRead.mutate(item.id);
                          }}
                        >
                          <Button variant="secondary" className="h-8 gap-1 px-2.5 text-xs">
                            <ExternalLink className="h-3.5 w-3.5" />
                            {item.link === '/inventory' ? 'Inventory' : 'Sales'}
                          </Button>
                        </Link>
                      ) : null}

                      {!item.read ? (
                        <Button
                          variant="ghost"
                          className="h-8 gap-1 px-2.5 text-xs text-brand-700"
                          onClick={() => markRead.mutate(item.id)}
                          disabled={markRead.isPending}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Mark read
                        </Button>
                      ) : null}

                      <Button
                        variant="ghost"
                        className="h-8 px-2 text-rose-600 hover:bg-rose-50"
                        onClick={() => deleteOne.mutate(item.id)}
                        disabled={deleteOne.isPending}
                        aria-label="Delete notification"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-slate-200 px-4 py-3">
              <Pagination
                page={safePage}
                pageSize={pageSize}
                total={allItems.length}
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
