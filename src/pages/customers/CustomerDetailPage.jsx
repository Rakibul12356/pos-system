import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Banknote, Receipt, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DuePaymentModal } from '@/components/common/DuePaymentModal';
import { ErrorState } from '@/components/common/ErrorState';
import { StockStatCard } from '@/components/inventory/StockStatCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { DataTable } from '@/components/common/DataTable';
import { useCustomer, useReceivePayment } from '@/hooks/customers/useCustomers';
import { cn, formatDhaka, formatTaka } from '@/lib/utils';
import { t } from '@/config/strings';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const { data, isLoading, isError, refetch } = useCustomer(id);
  const receive = useReceivePayment();
  const [tab, setTab] = useState('sales');
  const [open, setOpen] = useState(false);

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (isError || !data) return <ErrorState onRetry={refetch} />;

  const salesList = data.sales || [];
  const paymentsList = data.payments || [];
  const totalPurchased = salesList.reduce(
    (s, x) => s + Math.max(0, (x.total || 0) - (x.returned_amount || 0)),
    0,
  );

  const saleColumns = [
    { accessorKey: 'invoice_no', header: t.sales.invoice },
    {
      accessorKey: 'created_at',
      header: t.common.date,
      cell: ({ getValue }) => formatDhaka(getValue(), 'dd MMM yyyy, hh:mm a'),
    },
    {
      accessorKey: 'total',
      header: t.common.total,
      cell: ({ getValue }) => (
        <span className="font-semibold text-slate-900">{formatTaka(getValue() || 0)}</span>
      ),
    },
    {
      accessorKey: 'paid_amount',
      header: t.common.paid,
      cell: ({ getValue }) => (
        <span className="text-emerald-700">{formatTaka(getValue() || 0)}</span>
      ),
    },
    {
      accessorKey: 'due_amount',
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
      accessorKey: 'status',
      header: t.common.status,
      cell: ({ getValue }) => (
        <Badge tone={getValue() === 'completed' ? 'green' : 'amber'}>{getValue()}</Badge>
      ),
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
            <Link to="/customers">
              <Button variant="secondary">
                <ArrowLeft className="h-4 w-4" />
                {t.common.back}
              </Button>
            </Link>
            <Button
              disabled={(data.due_balance || 0) <= 0}
              onClick={() => setOpen(true)}
            >
              <Banknote className="h-4 w-4" />
              Receive Money
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StockStatCard
          label="Total Orders"
          value={salesList.length}
          icon={Receipt}
          tone="green"
        />
        <StockStatCard
          label="Total Purchased"
          value={formatTaka(totalPurchased)}
          icon={Banknote}
          tone="blue"
        />
        <StockStatCard
          label={t.customers.dueBalance}
          value={formatTaka(data.due_balance || 0)}
          icon={Wallet}
          tone="amber"
        />
      </div>

      <div className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
        {[
          { id: 'sales', label: `${t.customers.purchaseHistory} (${salesList.length})` },
          { id: 'payments', label: `Payment History (${paymentsList.length})` },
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

      {tab === 'sales' ? (
        <DataTable columns={saleColumns} data={salesList} />
      ) : (
        <DataTable columns={paymentColumns} data={paymentsList} />
      )}

      <DuePaymentModal
        open={open}
        onClose={() => setOpen(false)}
        title={`Receive Money: ${data.name}`}
        currentDue={data.due_balance || 0}
        loading={receive.isPending}
        onSubmit={(payload) => {
          receive.mutate({ id, payload }, { onSuccess: () => setOpen(false) });
        }}
      />
    </div>
  );
}
