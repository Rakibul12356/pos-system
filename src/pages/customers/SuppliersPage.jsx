import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Banknote, Eye, Plus, Search, Truck, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { DuePaymentModal } from '@/components/common/DuePaymentModal';
import { StockStatCard } from '@/components/inventory/StockStatCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useCreateSupplier, usePaySupplier, useSuppliers } from '@/hooks/customers/useCustomers';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatTaka } from '@/lib/utils';
import { t } from '@/config/strings';

export default function SuppliersPage() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [open, setOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(null);
  const [form, setForm] = useState({ name: '', mobile: '', address: '' });
  const debounced = useDebouncedValue(q);
  const suppliersQ = useSuppliers(debounced);
  const createMut = useCreateSupplier();
  const payMut = usePaySupplier();

  const allSuppliers = useMemo(() => suppliersQ.data || [], [suppliersQ.data]);
  const totalPages = Math.max(1, Math.ceil(allSuppliers.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedSuppliers = useMemo(
    () => allSuppliers.slice((safePage - 1) * pageSize, safePage * pageSize),
    [allSuppliers, safePage],
  );

  const stats = useMemo(() => {
    const list = suppliersQ.data || [];
    return {
      count: list.length,
      purchased: list.reduce((s, x) => s + (x.total_purchased || 0), 0),
      due: list.reduce((s, x) => s + (x.payable_balance || 0), 0),
    };
  }, [suppliersQ.data]);

  const columns = [
    {
      accessorKey: 'code',
      header: 'ID',
      cell: ({ row }) => (
        <span className="font-mono text-base font-medium text-slate-700">
          {row.original.code || row.original.id}
        </span>
      ),
    },
    {
      accessorKey: 'name',
      header: t.common.name,
      cell: ({ getValue }) => (
        <span className="font-semibold text-slate-800">{getValue()}</span>
      ),
    },
    { accessorKey: 'mobile', header: t.common.mobile },
    {
      accessorKey: 'purchases_count',
      header: 'Purchases',
      cell: ({ getValue }) => (
        <span className="font-medium text-slate-600">{getValue() || 0}</span>
      ),
    },
    {
      accessorKey: 'total_purchased',
      header: 'Total Purchased',
      cell: ({ getValue }) => formatTaka(getValue() || 0),
    },
    {
      accessorKey: 'total_paid',
      header: 'Total Paid',
      cell: ({ getValue }) => (
        <span className="font-medium text-emerald-700">{formatTaka(getValue() || 0)}</span>
      ),
    },
    {
      accessorKey: 'payable_balance',
      header: 'Total Due',
      cell: ({ getValue }) => {
        const due = getValue() || 0;
        return due > 0 ? (
          <Badge tone="amber">{formatTaka(due)}</Badge>
        ) : (
          <Badge tone="green">Settled</Badge>
        );
      },
    },
    {
      id: 'actions',
      header: t.common.actions,
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Link to={`/suppliers/${row.original.id}`}>
            <Button variant="ghost" className="h-8 gap-1 px-2 text-slate-700">
              <Eye className="h-3.5 w-3.5" />
              Details
            </Button>
          </Link>
          <Button
            variant="ghost"
            className="h-8 gap-1 px-2 text-emerald-700"
            disabled={(row.original.payable_balance || 0) <= 0}
            onClick={() => setPayOpen(row.original)}
          >
            <Banknote className="h-3.5 w-3.5" />
            Pay Due
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.suppliers.title}
        subtitle="Manage suppliers, purchase dues, and payable settlements."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            {t.suppliers.add}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StockStatCard label="Total Suppliers" value={stats.count} icon={Truck} tone="green" />
        <StockStatCard
          label="Total Purchased"
          value={formatTaka(stats.purchased)}
          icon={Banknote}
          tone="blue"
        />
        <StockStatCard
          label="Total Supplier Due"
          value={formatTaka(stats.due)}
          icon={Wallet}
          tone="amber"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input h-10 pl-10"
            placeholder="Search by ID, name or mobile…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            aria-label={t.common.search}
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={pagedSuppliers}
        isLoading={suppliersQ.isLoading}
        isError={suppliersQ.isError}
        onRetry={suppliersQ.refetch}
        pagination={{
          page: safePage,
          pageSize,
          total: allSuppliers.length,
          onPageChange: setPage,
        }}
      />

      <Modal open={open} onClose={() => setOpen(false)} title={t.suppliers.add}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createMut.mutate(form, {
              onSuccess: () => {
                setOpen(false);
                setForm({ name: '', mobile: '', address: '' });
              },
            });
          }}
        >
          <Input
            label={`${t.common.name} *`}
            required
            value={form.name}
            onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
          />
          <Input
            label={`${t.common.mobile} *`}
            required
            value={form.mobile}
            onChange={(e) => setForm((s) => ({ ...s, mobile: e.target.value }))}
          />
          <Input
            label={t.customers.address}
            value={form.address}
            onChange={(e) => setForm((s) => ({ ...s, address: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={createMut.isPending}>
              {t.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      <DuePaymentModal
        open={Boolean(payOpen)}
        onClose={() => setPayOpen(null)}
        title={`Pay Due: ${payOpen?.name || ''}`}
        currentDue={payOpen?.payable_balance || 0}
        loading={payMut.isPending}
        onSubmit={(payload) => {
          payMut.mutate(
            { id: payOpen.id, payload },
            { onSuccess: () => setPayOpen(null) },
          );
        }}
      />
    </div>
  );
}
