import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Banknote, Receipt, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState } from '@/components/common/ErrorState';
import { StockStatCard } from '@/components/inventory/StockStatCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { DataTable } from '@/components/common/DataTable';
import { PURCHASE_METHODS } from '@/components/products/purchasePaymentUtils';
import { useCustomer, useReceivePayment } from '@/hooks/customers/useCustomers';
import { cn, formatDhaka, formatTaka, fromPaisa, toPaisa } from '@/lib/utils';
import { t } from '@/config/strings';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const { data, isLoading, isError, refetch } = useCustomer(id);
  const receive = useReceivePayment();
  const [tab, setTab] = useState('sales');
  const [open, setOpen] = useState(false);
  const [payForm, setPayForm] = useState({ amount: '', method: 'cash', note: '' });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (isError || !data) return <ErrorState onRetry={refetch} />;

  const salesList = data.sales || [];
  const paymentsList = data.payments || [];
  const totalPurchased = salesList.reduce((s, x) => s + (x.total || 0), 0);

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
        subtitle={`${data.mobile}${data.address ? ` · ${data.address}` : ''}`}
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
              onClick={() => {
                setPayForm({
                  amount: String(fromPaisa(data.due_balance || 0)),
                  method: 'cash',
                  note: '',
                });
                setOpen(true);
              }}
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

      <Modal open={open} onClose={() => setOpen(false)} title={`Receive Money: ${data.name}`}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            receive.mutate(
              {
                id,
                payload: {
                  amount: toPaisa(payForm.amount),
                  method: payForm.method,
                  note: payForm.note,
                },
              },
              {
                onSuccess: () => {
                  setOpen(false);
                  setPayForm({ amount: '', method: 'cash', note: '' });
                },
              },
            );
          }}
        >
          <div className="flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2.5 text-sm">
            <span className="font-medium text-amber-800">Current Total Due</span>
            <span className="text-base font-extrabold text-amber-700">
              {formatTaka(data.due_balance || 0)}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label={`${t.accounting.amount} (৳) *`}
              type="number"
              min="0.01"
              step="0.01"
              value={payForm.amount}
              onChange={(e) => setPayForm((s) => ({ ...s, amount: e.target.value }))}
              required
            />
            <Select
              label={t.pos.paymentMethod}
              value={payForm.method}
              onChange={(e) => setPayForm((s) => ({ ...s, method: e.target.value }))}
            >
              {PURCHASE_METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
          </div>
          <Input
            label={t.common.notes}
            value={payForm.note}
            onChange={(e) => setPayForm((s) => ({ ...s, note: e.target.value }))}
            placeholder="Optional payment note"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={receive.isPending}>
              Confirm Payment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
