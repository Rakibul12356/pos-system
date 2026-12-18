import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useCreateCustomer, useCustomers } from '@/hooks/customers/useCustomers';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatTaka } from '@/lib/utils';
import { t } from '@/config/strings';

export default function CustomersPage() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', mobile: '', address: '' });
  const debounced = useDebouncedValue(q);
  const customersQ = useCustomers(debounced);
  const createMut = useCreateCustomer();

  const columns = [
    {
      accessorKey: 'name',
      header: t.common.name,
      cell: ({ row }) => (
        <Link className="font-medium text-brand-700 hover:underline dark:text-brand-300" to={`/customers/${row.original.id}`}>
          {row.original.name}
        </Link>
      ),
    },
    { accessorKey: 'mobile', header: t.common.mobile },
    {
      accessorKey: 'due_balance',
      header: t.common.due,
      cell: ({ getValue }) => formatTaka(getValue()),
    },
    { accessorKey: 'address', header: t.customers.address },
  ];

  return (
    <div>
      <PageHeader
        title={t.customers.title}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            {t.customers.add}
          </Button>
        }
      />
      <div className="mb-3 max-w-sm">
        <Input placeholder={t.common.search} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <DataTable
        columns={columns}
        data={customersQ.data || []}
        isLoading={customersQ.isLoading}
        isError={customersQ.isError}
        onRetry={customersQ.refetch}
      />

      <Modal open={open} onClose={() => setOpen(false)} title={t.customers.add}>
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
          <Button type="submit" disabled={createMut.isPending}>
            {t.common.save}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
