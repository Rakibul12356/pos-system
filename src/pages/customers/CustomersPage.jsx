import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Banknote, Eye, Plus, Search, Users, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { StockStatCard } from '@/components/inventory/StockStatCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { PURCHASE_METHODS } from '@/components/products/purchasePaymentUtils';
import {
  useCreateCustomer,
  useCustomers,
  useReceivePayment,
} from '@/hooks/customers/useCustomers';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatTaka, fromPaisa, toPaisa } from '@/lib/utils';
import { t } from '@/config/strings';

export default function CustomersPage() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [receiveOpen, setReceiveOpen] = useState(null);
  const [form, setForm] = useState({ name: '', mobile: '', address: '' });
  const [payForm, setPayForm] = useState({ amount: '', method: 'cash', note: '' });
  const debounced = useDebouncedValue(q);
  const customersQ = useCustomers(debounced);
  const createMut = useCreateCustomer();
  const receiveMut = useReceivePayment();

  const stats = useMemo(() => {
    const list = customersQ.data || [];
    return {
      total: list.length,
      withDue: list.filter((c) => (c.due_balance || 0) > 0).length,
      totalDue: list.reduce((s, c) => s + (c.due_balance || 0), 0),
    };
  }, [customersQ.data]);

  const columns = [
    {
      id: 'index',
      header: '#',
      cell: ({ row }) => <span className="text-slate-400">{row.index + 1}</span>,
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
      accessorKey: 'due_balance',
      header: t.common.due,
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
      accessorKey: 'address',
      header: t.customers.address,
      cell: ({ getValue }) => getValue() || '—',
    },
    {
      id: 'actions',
      header: t.common.actions,
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <Link to={`/customers/${row.original.id}`}>
            <Button variant="ghost" className="h-8 gap-1 px-2 text-slate-700">
              <Eye className="h-3.5 w-3.5" />
              Details
            </Button>
          </Link>
          <Button
            variant="ghost"
            className="h-8 gap-1 px-2 text-emerald-700"
            disabled={(row.original.due_balance || 0) <= 0}
            onClick={() => {
              setReceiveOpen(row.original);
              setPayForm({
                amount: String(fromPaisa(row.original.due_balance || 0)),
                method: 'cash',
                note: '',
              });
            }}
          >
            <Banknote className="h-3.5 w-3.5" />
            Receive Money
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.customers.title}
        subtitle="Manage customers, due balances, and receive payments."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            {t.customers.add}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StockStatCard label="Total Customers" value={stats.total} icon={Users} tone="green" />
        <StockStatCard
          label="Customers with Due"
          value={stats.withDue}
          icon={Banknote}
          tone="blue"
        />
        <StockStatCard
          label="Total Customer Due"
          value={formatTaka(stats.totalDue)}
          icon={Wallet}
          tone="amber"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input h-10 pl-10"
            placeholder="Search customer by name or mobile…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label={t.common.search}
          />
        </div>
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

      <Modal
        open={Boolean(receiveOpen)}
        onClose={() => setReceiveOpen(null)}
        title={`Receive Money: ${receiveOpen?.name || ''}`}
      >
        {receiveOpen ? (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              receiveMut.mutate(
                {
                  id: receiveOpen.id,
                  payload: {
                    amount: toPaisa(payForm.amount),
                    method: payForm.method,
                    note: payForm.note,
                  },
                },
                {
                  onSuccess: () => {
                    setReceiveOpen(null);
                    setPayForm({ amount: '', method: 'cash', note: '' });
                  },
                },
              );
            }}
          >
            <div className="flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2.5 text-sm">
              <span className="font-medium text-amber-800">Current Total Due</span>
              <span className="text-base font-extrabold text-amber-700">
                {formatTaka(receiveOpen.due_balance || 0)}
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
              <Button type="button" variant="secondary" onClick={() => setReceiveOpen(null)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={receiveMut.isPending}>
                Confirm Payment
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
