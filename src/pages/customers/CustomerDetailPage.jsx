import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { DataTable } from '@/components/common/DataTable';
import { useCustomer, useReceivePayment } from '@/hooks/customers/useCustomers';
import { formatDhaka, formatTaka, toPaisa } from '@/lib/utils';
import { t } from '@/config/strings';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const { data, isLoading, isError, refetch } = useCustomer(id);
  const receive = useReceivePayment();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (isError || !data) return <ErrorState onRetry={refetch} />;

  const saleColumns = [
    { accessorKey: 'invoice_no', header: t.sales.invoice },
    {
      accessorKey: 'created_at',
      header: t.common.date,
      cell: ({ getValue }) => formatDhaka(getValue()),
    },
    {
      accessorKey: 'total',
      header: t.common.total,
      cell: ({ getValue }) => formatTaka(getValue()),
    },
    { accessorKey: 'status', header: t.common.status },
  ];

  return (
    <div>
      <PageHeader
        title={data.name}
        subtitle={`${data.mobile} · ${data.address || ''}`}
        actions={
          <>
            <Link to="/customers">
              <Button variant="secondary">{t.common.back}</Button>
            </Link>
            <Button onClick={() => setOpen(true)}>{t.customers.receivePayment}</Button>
          </>
        }
      />

      <div className="card mb-4 p-4">
        <p className="text-sm text-slate-500">{t.customers.dueBalance}</p>
        <p className="text-3xl font-bold text-amber-600">{formatTaka(data.due_balance)}</p>
      </div>

      <h2 className="mb-2 font-semibold">{t.customers.purchaseHistory}</h2>
      <DataTable columns={saleColumns} data={data.sales || []} />

      <Modal open={open} onClose={() => setOpen(false)} title={t.customers.receivePayment}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            receive.mutate(
              { id, payload: { amount: toPaisa(amount), method: 'cash' } },
              {
                onSuccess: () => {
                  setOpen(false);
                  setAmount('');
                },
              },
            );
          }}
        >
          <Input
            label={t.accounting.amount}
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <Button type="submit" disabled={receive.isPending}>
            {t.common.receive}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
