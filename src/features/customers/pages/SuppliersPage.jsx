import { useState } from 'react';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useCreateSupplier, usePaySupplier, useSuppliers } from '@/hooks/customers/useCustomers';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatTaka, toPaisa } from '@/lib/utils';
import { t } from '@/config/strings';

export default function SuppliersPage() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(null);
  const [form, setForm] = useState({ name: '', mobile: '', address: '' });
  const [amount, setAmount] = useState('');
  const debounced = useDebouncedValue(q);
  const suppliersQ = useSuppliers(debounced);
  const createMut = useCreateSupplier();
  const payMut = usePaySupplier();

  const columns = [
    { accessorKey: 'name', header: t.common.name },
    { accessorKey: 'mobile', header: t.common.mobile },
    {
      accessorKey: 'payable_balance',
      header: t.suppliers.payableBalance,
      cell: ({ getValue }) => formatTaka(getValue()),
    },
    {
      id: 'actions',
      header: t.common.actions,
      cell: ({ row }) => (
        <Button variant="ghost" className="px-2" onClick={() => setPayOpen(row.original)}>
          {t.suppliers.payables}
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={t.suppliers.title}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            {t.suppliers.add}
          </Button>
        }
      />
      <div className="mb-3 max-w-sm">
        <Input placeholder={t.common.search} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <DataTable
        columns={columns}
        data={suppliersQ.data || []}
        isLoading={suppliersQ.isLoading}
        isError={suppliersQ.isError}
        onRetry={suppliersQ.refetch}
      />

      <Modal open={open} onClose={() => setOpen(false)} title={t.suppliers.add}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createMut.mutate(form, { onSuccess: () => setOpen(false) });
          }}
        >
          <Input
            label={t.common.name}
            required
            value={form.name}
            onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
          />
          <Input
            label={t.common.mobile}
            required
            value={form.mobile}
            onChange={(e) => setForm((s) => ({ ...s, mobile: e.target.value }))}
          />
          <Input
            label={t.customers.address}
            value={form.address}
            onChange={(e) => setForm((s) => ({ ...s, address: e.target.value }))}
          />
          <Button type="submit">{t.common.save}</Button>
        </form>
      </Modal>

      <Modal
        open={!!payOpen}
        onClose={() => setPayOpen(null)}
        title={`${t.suppliers.payables}: ${payOpen?.name || ''}`}
      >
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            payMut.mutate(
              { id: payOpen.id, payload: { amount: toPaisa(amount) } },
              {
                onSuccess: () => {
                  setPayOpen(null);
                  setAmount('');
                },
              },
            );
          }}
        >
          <Input
            label={t.accounting.amount}
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <Button type="submit">{t.common.pay}</Button>
        </form>
      </Modal>
    </div>
  );
}
