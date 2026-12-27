import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Banknote, ShoppingBag, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DuePaymentModal } from '@/components/common/DuePaymentModal';
import { ErrorState } from '@/components/common/ErrorState';
import { StockStatCard } from '@/components/inventory/StockStatCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { DataTable } from '@/components/common/DataTable';
import { usePaySupplier, useSupplier } from '@/hooks/customers/useCustomers';
import { cn, formatDhaka, formatTaka } from '@/lib/utils';
import { t } from '@/config/strings';

export default function SupplierDetailPage() {
  const { id } = useParams();
  const { data, isLoading, isError, refetch } = useSupplier(id);
  const payMut = usePaySupplier();
  const [tab, setTab] = useState('purchases');
  const [open, setOpen] = useState(false);

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (isError || !data) return <ErrorState onRetry={refetch} />;

  const purchaseColumns = [
    {
      accessorKey: 'created_at',
      header: t.common.date,
      cell: ({ getValue }) => formatDhaka(getValue(), 'dd MMM yyyy, hh:mm a'),
    },
    {
      id: 'items',
      header: 'Products',
      cell: ({ row }) =>
        (row.original.items || []).map((i) => `${i.name} × ${i.qty}`).join(', ') || '—',
    },
    {
      accessorKey: 'total',
      header: t.common.total,
      cell: ({ getValue }) => (
        <span className="font-semibold text-slate-900">{formatTaka(getValue() || 0)}</span>
      ),
    },
    {
      accessorKey: 'paid',
      header: t.common.paid,
      cell: ({ getValue }) => (
        <span className="text-emerald-700">{formatTaka(getValue() || 0)}</span>
      ),
    },
    {
      accessorKey: 'due',
      header: t.common.due,
      cell: ({ getValue }) => {
        const due = getValue() || 0;
        return (
          <span className={due > 0 ? 'font-semibold text-rose-600' : 'text-slate-400'}>
            {formatTaka(due)}
          </span>
        );
      },
    },
    {
      id: 'status',
      header: t.common.status,
      cell: ({ row }) => {
        const st =
          row.original.status ||
          ((row.original.due || 0) === 0
            ? 'paid'
            : (row.original.paid || 0) === 0
              ? 'due'
              : 'partial');
        const map = {
          paid: { tone: 'green', label: 'Paid' },
          partial: { tone: 'amber', label: 'Partial' },
          due: { tone: 'red', label: 'Due' },
        };
        const cfg = map[st] || map.paid;
        return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
      },
    },
    {
      accessorKey: 'note',
      header: t.common.notes,
      cell: ({ getValue }) => getValue() || '—',
    },
  ];

  const paymentColumns = [
    {
      accessorKey: 'created_at',
      header: t.common.date,
      cell: ({ getValue }) => formatDhaka(getValue(), 'dd MMM yyyy, hh:mm a'),
    },
    {
      accessorKey: 'method',
      header: t.pos.paymentMethod,
      cell: ({ getValue }) => (
        <span className="font-medium uppercase text-slate-700">{getValue() || 'cash'}</span>
      ),
    },
    {
      accessorKey: 'amount',
      header: t.accounting.amount,
      cell: ({ getValue }) => (
        <span className="font-semibold text-emerald-700">{formatTaka(getValue() || 0)}</span>
      ),
    },
    {
      accessorKey: 'note',
      header: t.common.notes,
      cell: ({ getValue }) => getValue() || '—',
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={data.name}
        subtitle={`${data.code ? `${data.code} · ` : ''}${data.mobile}${data.address ? ` · ${data.address}` : ''}`}
        actions={
          <>
            <Link to="/suppliers">
              <Button variant="secondary">
                <ArrowLeft className="h-4 w-4" />
                {t.common.back}
              </Button>
            </Link>
            <Button
              disabled={(data.payable_balance || 0) <= 0}
              onClick={() => setOpen(true)}
            >
              <Banknote className="h-4 w-4" />
              Pay Due
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StockStatCard
          label="Total Purchased"
          value={formatTaka(data.total_purchased || 0)}
          icon={ShoppingBag}
          tone="blue"
        />
        <StockStatCard
          label="Total Paid"
          value={formatTaka(data.total_paid || 0)}
          icon={Banknote}
          tone="green"
        />
        <StockStatCard
          label="Current Due"
          value={formatTaka(data.payable_balance || 0)}
          icon={Wallet}
          tone="amber"
        />
      </div>

      <div className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
        {[
          { id: 'purchases', label: `Purchase History (${(data.purchases || []).length})` },
          { id: 'payments', label: `Payment History (${(data.payments || []).length})` },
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

      {tab === 'purchases' ? (
        <DataTable columns={purchaseColumns} data={data.purchases || []} />
      ) : (
        <DataTable columns={paymentColumns} data={data.payments || []} />
      )}

      <DuePaymentModal
        open={open}
        onClose={() => setOpen(false)}
        title={`Pay Due: ${data.name}`}
        currentDue={data.payable_balance || 0}
        loading={payMut.isPending}
        onSubmit={(payload) => {
          payMut.mutate({ id, payload }, { onSuccess: () => setOpen(false) });
        }}
      />
    </div>
  );
}
