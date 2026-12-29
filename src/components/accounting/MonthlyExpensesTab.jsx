import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  MoreVertical,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Repeat,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import { DataTable } from '@/components/common/DataTable';
import { StockStatCard } from '@/components/inventory/StockStatCard';
import { Badge } from '@/components/ui/Badge';
import { t } from '@/config/strings';
import { cn, formatDhaka, formatTaka } from '@/lib/utils';
import {
  categoryTone,
  formatMonthLabel,
  ordinalDay,
  paymentMethodLabel,
} from './expenseConstants';

export function MonthlyExpensesTab({
  items = [],
  isLoading,
  isError,
  onRetry,
  selectedMonth,
  onMonthChange,
  onEditTemplate,
  onDeleteTemplate,
  onToggleActive,
  onRecordExpense,
  isDeleting,
  isToggling,
}) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [menuState, setMenuState] = useState(null);

  useEffect(() => {
    if (!menuState) return undefined;
    const close = () => setMenuState(null);
    const onMouseDown = (e) => {
      if (
        e.target.closest?.('[data-monthly-menu]') ||
        e.target.closest?.('[data-monthly-trigger]')
      ) {
        return;
      }
      close();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [menuState]);

  const monthLabel = formatMonthLabel(selectedMonth);

  const summary = useMemo(() => {
    const activeItems = items.filter((item) => item.active !== false);
    const totalBudget = activeItems.reduce((s, item) => s + (item.amount || 0), 0);
    const paidTotal = activeItems
      .filter((item) => item.is_paid_for_month)
      .reduce((s, item) => s + (item.month_paid_amount || 0), 0);
    const pendingItems = activeItems.filter((item) => !item.is_paid_for_month);
    const pendingTotal = pendingItems.reduce((s, item) => s + (item.amount || 0), 0);
    const paidCount = activeItems.length - pendingItems.length;

    return {
      totalBudget,
      paidTotal,
      pendingTotal,
      activeCount: activeItems.length,
      paidCount,
      pendingCount: pendingItems.length,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((item) => {
      const isActive = item.active !== false;
      if (statusFilter === 'pending' && (!isActive || item.is_paid_for_month)) return false;
      if (statusFilter === 'paid' && (!isActive || !item.is_paid_for_month)) return false;
      if (statusFilter === 'paused' && isActive) return false;

      if (!needle) return true;
      return (
        (item.title || '').toLowerCase().includes(needle) ||
        (item.category || '').toLowerCase().includes(needle) ||
        (item.note || '').toLowerCase().includes(needle) ||
        (item.reference || '').toLowerCase().includes(needle)
      );
    });
  }, [items, search, statusFilter]);

  const columns = [
    {
      id: 'index',
      header: '#',
      cell: ({ row }) => <span className="text-slate-400">{row.index + 1}</span>,
    },
    {
      accessorKey: 'title',
      header: 'Monthly Expense',
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="max-w-xs">
            <Link
              to={`/accounting/monthly/${item.id}`}
              className="font-semibold text-slate-800 transition hover:text-brand-600"
            >
              {item.title}
            </Link>
            {item.note || item.reference ? (
              <p className="truncate text-xs text-slate-400">
                {[item.note, item.reference ? `Ref: ${item.reference}` : ''].filter(Boolean).join(' · ')}
              </p>
            ) : null}
          </div>
        );
      },
    },
    {
      accessorKey: 'category',
      header: t.accounting.category,
      cell: ({ getValue }) => <Badge tone={categoryTone(getValue())}>{getValue()}</Badge>,
    },
    {
      accessorKey: 'due_day',
      header: 'Due Day',
      cell: ({ getValue }) => (
        <span className="font-medium text-slate-700">Every {ordinalDay(getValue())}</span>
      ),
    },
    {
      accessorKey: 'method',
      header: t.pos.paymentMethod,
      cell: ({ getValue }) => (
        <span className="font-medium text-slate-700">{paymentMethodLabel(getValue())}</span>
      ),
    },
    {
      accessorKey: 'amount',
      header: 'Default Amount',
      cell: ({ getValue }) => (
        <span className="font-semibold text-slate-900">{formatTaka(getValue())}</span>
      ),
    },
    {
      id: 'month_status',
      header: `Status (${monthLabel})`,
      cell: ({ row }) => {
        const item = row.original;
        if (item.active === false) {
          return <Badge tone="slate">Paused</Badge>;
        }
        if (item.is_paid_for_month) {
          const lastDate = item.last_recorded_expense?.expense_date
            || (item.last_recorded_expense?.created_at
              ? formatDhaka(item.last_recorded_expense.created_at, 'dd MMM')
              : '');
          return (
            <div>
              <Badge tone="green">Paid · {formatTaka(item.month_paid_amount)}</Badge>
              {lastDate ? (
                <p className="mt-0.5 text-[11px] text-slate-400">Recorded {lastDate}</p>
              ) : null}
            </div>
          );
        }
        return <Badge tone="amber">Pending</Badge>;
      },
    },
    {
      id: 'actions',
      header: t.common.actions,
      cell: ({ row }) => {
        const item = row.original;
        const isMenuOpen = menuState?.item?.id === item.id;
        return (
          <button
            type="button"
            data-monthly-trigger="true"
            aria-label={`Actions for ${item.title}`}
            aria-expanded={isMenuOpen}
            onClick={(e) => {
              if (isMenuOpen) {
                setMenuState(null);
                return;
              }
              const rect = e.currentTarget.getBoundingClientRect();
              const openUp = window.innerHeight - rect.bottom < 220;
              setMenuState({
                item,
                top: openUp ? rect.top - 6 : rect.bottom + 6,
                right: Math.max(8, window.innerWidth - rect.right),
                openUp,
              });
            }}
            className={cn(
              'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700',
              isMenuOpen && 'border-brand-400 bg-brand-50 text-brand-700',
            )}
          >
            <MoreVertical className="h-4 w-4" />
          </button>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StockStatCard
          label="Monthly Fixed Budget"
          value={formatTaka(summary.totalBudget)}
          icon={Repeat}
          tone="blue"
        />
        <StockStatCard
          label={`Paid (${monthLabel})`}
          value={formatTaka(summary.paidTotal)}
          icon={CheckCircle2}
          tone="green"
        />
        <StockStatCard
          label={`Pending (${monthLabel})`}
          value={formatTaka(summary.pendingTotal)}
          icon={Clock}
          tone="amber"
        />
        <StockStatCard
          label="Saved Templates"
          value={`${summary.activeCount} active`}
          icon={Wallet}
          tone="rose"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[12rem] flex-1 basis-[14rem]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input h-10 pl-10"
              placeholder="Search saved monthly expenses…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label={t.common.search}
            />
          </div>

          <div className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3">
            <CalendarDays className="h-4 w-4 shrink-0 text-brand-600" />
            <input
              type="month"
              className="h-8 border-0 bg-transparent text-sm font-medium text-slate-700 outline-none"
              value={selectedMonth}
              onChange={(e) => onMonthChange(e.target.value)}
              aria-label="Billing month"
            />
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {[
              { id: 'all', label: 'All' },
              { id: 'pending', label: `Pending (${summary.pendingCount})` },
              { id: 'paid', label: `Paid (${summary.paidCount})` },
              { id: 'paused', label: 'Paused' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition',
                  statusFilter === pill.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        isLoading={isLoading}
        isError={isError}
        onRetry={onRetry}
        emptyTitle="No saved monthly expenses yet. Save rent, bills, or salaries to record them quickly each month."
      />

      {menuState && typeof document !== 'undefined'
        ? createPortal(
            <div
              data-monthly-menu="true"
              style={{ top: menuState.top, right: menuState.right }}
              className={cn(
                'fixed z-50 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl',
                menuState.openUp && '-translate-y-full',
              )}
            >
              <button
                type="button"
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                onClick={() => {
                  const target = menuState.item;
                  setMenuState(null);
                  navigate(`/accounting/monthly/${target.id}`);
                }}
              >
                <Eye className="h-3.5 w-3.5 text-slate-500" />
                Details &amp; History
              </button>

              {menuState.item.active !== false ? (
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
                  onClick={() => {
                    const target = menuState.item;
                    setMenuState(null);
                    onRecordExpense(target);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  {menuState.item.is_paid_for_month ? 'Record Again' : 'Record Payment'}
                </button>
              ) : null}

              <button
                type="button"
                disabled={isToggling}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                onClick={() => {
                  const target = menuState.item;
                  setMenuState(null);
                  onToggleActive(target);
                }}
              >
                {menuState.item.active !== false ? (
                  <>
                    <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
                    Pause
                  </>
                ) : (
                  <>
                    <PlayCircle className="h-3.5 w-3.5 text-emerald-600" />
                    Resume
                  </>
                )}
              </button>

              <button
                type="button"
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                onClick={() => {
                  const target = menuState.item;
                  setMenuState(null);
                  onEditTemplate(target);
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
                {t.common.edit}
              </button>

              <div className="my-1 border-t border-slate-100" />

              <button
                type="button"
                disabled={isDeleting}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                onClick={() => {
                  const targetId = menuState.item.id;
                  setMenuState(null);
                  onDeleteTemplate(targetId);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.common.delete}
              </button>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
