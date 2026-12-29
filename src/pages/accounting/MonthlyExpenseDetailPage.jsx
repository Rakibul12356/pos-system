import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Plus,
  Repeat,
  Wallet,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { ErrorState } from '@/components/common/ErrorState';
import { StockStatCard } from '@/components/inventory/StockStatCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  PAYMENT_METHODS,
  categoryTone,
  defaultDateForMonth,
  formatMonthLabel,
  ordinalDay,
  paymentMethodLabel,
} from '@/components/accounting/expenseConstants';
import { dashboardKeys } from '@/hooks/dashboard/useDashboard';
import api from '@/lib/axios';
import { cn, formatDhaka, formatTaka, fromPaisa, todayDhaka, toPaisa } from '@/lib/utils';
import { t } from '@/config/strings';

export default function MonthlyExpenseDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [tab, setTab] = useState('months');
  const [recordOpen, setRecordOpen] = useState(false);
  const [form, setForm] = useState({
    amount: '',
    expense_date: todayDhaka(),
    method: 'cash',
    billing_month: todayDhaka().slice(0, 7),
    reference: '',
    note: '',
  });

  const detailQ = useQuery({
    queryKey: ['monthly-expenses', 'detail', id],
    queryFn: async () => (await api.get(`/monthly-expenses/${id}`)).data,
    enabled: Boolean(id),
  });

  const recordMut = useMutation({
    mutationFn: async (payload) => (await api.post('/expenses', payload)).data,
    onSuccess: () => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: ['monthly-expenses'] });
      qc.invalidateQueries({ queryKey: ['expenses'] });
      qc.invalidateQueries({ queryKey: ['cashbook'] });
      qc.invalidateQueries({ queryKey: dashboardKeys.all });
      qc.invalidateQueries({ queryKey: ['reports'] });
      setRecordOpen(false);
    },
    onError: (err) => toast.error(err.response?.data?.message || t.common.error),
  });

  if (detailQ.isLoading) return <Skeleton className="h-64 w-full" />;
  if (detailQ.isError || !detailQ.data) return <ErrorState onRetry={detailQ.refetch} />;

  const data = detailQ.data;
  const isActive = data.active !== false;

  const openRecordForMonth = (monthStr) => {
    const billingMonth = monthStr || todayDhaka().slice(0, 7);
    setForm({
      amount: String(fromPaisa(data.amount)),
      expense_date: defaultDateForMonth(billingMonth, data.due_day, todayDhaka()),
      method: data.method || 'cash',
      billing_month: billingMonth,
      reference: data.reference || '',
      note: data.note || data.title || '',
    });
    setRecordOpen(true);
  };

  const monthColumns = [
    {
      accessorKey: 'month',
      header: 'Month',
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-2 font-semibold text-slate-800">
          <Calendar className="h-4 w-4 text-slate-400" />
          {formatMonthLabel(row.original.month)}
          {row.original.is_current ? (
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700">
              Current
            </span>
          ) : null}
        </span>
      ),
    },
    {
      id: 'status',
      header: t.common.status,
      cell: ({ row }) => {
        const r = row.original;
        if (r.paid) {
          return (
            <Badge tone="green">
              Paid{r.count > 1 ? ` (${r.count}×)` : ''}
            </Badge>
          );
        }
        if (!isActive) return <Badge tone="slate">Paused</Badge>;
        return <Badge tone="amber">Pending</Badge>;
      },
    },
    {
      accessorKey: 'paid_amount',
      header: 'Paid Amount',
      cell: ({ row }) => (
        <span className="font-semibold text-slate-900">
          {row.original.paid ? formatTaka(row.original.paid_amount) : '—'}
        </span>
      ),
    },
    {
      id: 'date_method',
      header: 'Date & Method',
      cell: ({ row }) => {
        const entry = row.original.last_entry;
        return entry ? (
          <span className="text-slate-600">
            {entry.expense_date} · {paymentMethodLabel(entry.method)}
          </span>
        ) : (
          <span className="text-slate-400">—</span>
        );
      },
    },
    {
      id: 'actions',
      header: t.common.actions,
      cell: ({ row }) =>
        isActive ? (
          <Button
            variant={row.original.paid ? 'ghost' : 'secondary'}
            className="h-8 gap-1 px-2.5 text-xs"
            onClick={() => openRecordForMonth(row.original.month)}
          >
            <Plus className="h-3.5 w-3.5" />
            {row.original.paid ? 'Record Again' : 'Record'}
          </Button>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
  ];

  const historyColumns = [
    {
      accessorKey: 'expense_date',
      header: t.common.date,
      cell: ({ row }) =>
        row.original.expense_date || formatDhaka(row.original.created_at, 'yyyy-MM-dd'),
    },
    {
      accessorKey: 'billing_month',
      header: 'Billing Month',
      cell: ({ getValue }) => (
        <span className="font-medium text-slate-700">{formatMonthLabel(getValue())}</span>
      ),
    },
    {
      accessorKey: 'method',
      header: t.pos.paymentMethod,
      cell: ({ getValue }) => paymentMethodLabel(getValue()),
    },
    {
      accessorKey: 'amount',
      header: t.accounting.amount,
      cell: ({ getValue }) => (
        <span className="font-semibold text-rose-600">-{formatTaka(getValue())}</span>
      ),
    },
    {
      accessorKey: 'note',
      header: t.common.notes,
      cell: ({ row }) => (
        <div className="max-w-xs">
          <p className="truncate text-slate-700">{row.original.note || '—'}</p>
          {row.original.reference ? (
            <p className="text-xs text-slate-400">Ref: {row.original.reference}</p>
          ) : null}
        </div>
      ),
    },
    {
      accessorKey: 'created_by_name',
      header: 'Added by',
      cell: ({ getValue }) => <span className="text-slate-500">{getValue() || '—'}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={data.title}
        subtitle={`${data.category} · Due every ${ordinalDay(data.due_day)} · ${paymentMethodLabel(data.method)}`}
        actions={
          <>
            <Link to="/accounting?tab=monthly">
              <Button variant="secondary">
                <ArrowLeft className="h-4 w-4" />
                {t.common.back}
              </Button>
            </Link>
            {isActive ? (
              <Button onClick={() => openRecordForMonth(data.months?.[0]?.month)}>
                <Plus className="h-4 w-4" />
                Record Payment
              </Button>
            ) : null}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <Badge tone={categoryTone(data.category)}>{data.category}</Badge>
        <Badge tone={isActive ? 'green' : 'slate'}>{isActive ? 'Active' : 'Paused'}</Badge>
        {data.note || data.reference ? (
          <span className="text-xs text-slate-500">
            {[data.note, data.reference ? `Ref: ${data.reference}` : ''].filter(Boolean).join(' · ')}
          </span>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StockStatCard
          label="Default Monthly"
          value={formatTaka(data.amount)}
          icon={Repeat}
          tone="blue"
        />
        <StockStatCard
          label="Total Recorded"
          value={formatTaka(data.total_paid || 0)}
          icon={Wallet}
          tone="green"
        />
        <StockStatCard
          label="Months Paid (12m)"
          value={`${data.months_paid_count || 0} / 12`}
          icon={CheckCircle2}
          tone="green"
        />
        <StockStatCard
          label="Last Payment"
          value={data.last_paid_date || '—'}
          icon={Clock}
          tone="amber"
        />
      </div>

      <div className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
        {[
          { id: 'months', label: 'Previous Months (12m)' },
          { id: 'history', label: `Payment History (${(data.history || []).length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'rounded-xl px-4 py-2.5 text-sm font-semibold transition',
              tab === item.id
                ? 'bg-brand-500 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'months' ? (
        <DataTable columns={monthColumns} data={data.months || []} />
      ) : (
        <DataTable
          columns={historyColumns}
          data={data.history || []}
          emptyTitle="No payments recorded for this monthly expense yet."
        />
      )}

      <Modal
        open={recordOpen}
        onClose={() => setRecordOpen(false)}
        title={`Record: ${data.title}`}
        subtitle={`Billing month: ${formatMonthLabel(form.billing_month)}`}
      >
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const amount = toPaisa(form.amount);
            if (amount <= 0) {
              toast.error(t.common.required);
              return;
            }
            recordMut.mutate({
              category: data.category,
              amount,
              expense_date: form.expense_date || todayDhaka(),
              method: form.method || 'cash',
              reference: form.reference.trim(),
              note: form.note.trim(),
              monthly_expense_id: data.id,
              billing_month: form.billing_month,
            });
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label={`${t.accounting.amount} (৳) *`}
              type="number"
              min="0.01"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm((s) => ({ ...s, amount: e.target.value }))}
              required
            />
            <Input
              label={`${t.common.date} *`}
              type="date"
              value={form.expense_date}
              onChange={(e) => setForm((s) => ({ ...s, expense_date: e.target.value }))}
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label={t.pos.paymentMethod}
              value={form.method}
              onChange={(e) => setForm((s) => ({ ...s, method: e.target.value }))}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
            <Input
              label="Reference"
              placeholder="Voucher / receipt no."
              value={form.reference}
              onChange={(e) => setForm((s) => ({ ...s, reference: e.target.value }))}
            />
          </div>

          <Input
            label={t.common.notes}
            value={form.note}
            onChange={(e) => setForm((s) => ({ ...s, note: e.target.value }))}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setRecordOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={recordMut.isPending}>
              {t.common.save}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
