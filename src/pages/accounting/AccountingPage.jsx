import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import api from '@/lib/axios';
import { formatDhaka, formatTaka, toPaisa, todayDhaka } from '@/lib/utils';
import { t } from '@/config/strings';
import { toast } from 'react-toastify';

export default function AccountingPage() {
  const [tab, setTab] = useState('expenses');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ category: 'Rent', amount: '', note: '' });
  const [from, setFrom] = useState('');
  const [to, setTo] = useState(todayDhaka());
  const qc = useQueryClient();

  const expensesQ = useQuery({
    queryKey: ['expenses'],
    queryFn: async () => (await api.get('/expenses')).data,
  });

  const cashbookQ = useQuery({
    queryKey: ['cashbook', from, to],
    queryFn: async () =>
      (await api.get('/cashbook', { params: { from: from || undefined, to: to || undefined } }))
        .data,
  });

  const createExpense = useMutation({
    mutationFn: async (payload) => (await api.post('/expenses', payload)).data,
    onSuccess: () => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: ['expenses'] });
      qc.invalidateQueries({ queryKey: ['cashbook'] });
      setOpen(false);
    },
  });

  const expenseColumns = [
    {
      accessorKey: 'created_at',
      header: t.common.date,
      cell: ({ getValue }) => formatDhaka(getValue()),
    },
    { accessorKey: 'category', header: t.accounting.category },
    {
      accessorKey: 'amount',
      header: t.accounting.amount,
      cell: ({ getValue }) => formatTaka(getValue()),
    },
    { accessorKey: 'note', header: t.common.notes },
  ];

  const cashColumns = [
    {
      accessorKey: 'created_at',
      header: t.common.date,
      cell: ({ getValue }) => formatDhaka(getValue()),
    },
    { accessorKey: 'type', header: t.common.status },
    { accessorKey: 'category', header: t.accounting.category },
    { accessorKey: 'method', header: t.pos.paymentMethod },
    {
      accessorKey: 'amount',
      header: t.accounting.amount,
      cell: ({ row }) => (
        <span className={row.original.type === 'in' ? 'text-emerald-600' : 'text-rose-600'}>
          {row.original.type === 'in' ? '+' : '-'}
          {formatTaka(row.original.amount)}
        </span>
      ),
    },
    { accessorKey: 'note', header: t.common.notes },
  ];

  return (
    <div>
      <PageHeader
        title={t.accounting.title}
        actions={
          tab === 'expenses' ? (
            <Button onClick={() => setOpen(true)}>{t.accounting.addExpense}</Button>
          ) : null
        }
      />

      <div className="mb-4 flex gap-2">
        <Button variant={tab === 'expenses' ? 'primary' : 'secondary'} onClick={() => setTab('expenses')}>
          {t.accounting.expenses}
        </Button>
        <Button variant={tab === 'cashbook' ? 'primary' : 'secondary'} onClick={() => setTab('cashbook')}>
          {t.accounting.cashbook}
        </Button>
      </div>

      {tab === 'expenses' ? (
        <DataTable
          columns={expenseColumns}
          data={expensesQ.data || []}
          isLoading={expensesQ.isLoading}
          isError={expensesQ.isError}
          onRetry={expensesQ.refetch}
        />
      ) : (
        <>
          <div className="mb-3 grid gap-2 sm:grid-cols-3">
            <Input type="date" label={t.common.from} value={from} onChange={(e) => setFrom(e.target.value)} />
            <Input type="date" label={t.common.to} value={to} onChange={(e) => setTo(e.target.value)} />
            <div className="card flex items-end p-3">
              <div>
                <p className="text-xs text-slate-500">{t.common.total}</p>
                <p className="text-lg font-bold">{formatTaka(cashbookQ.data?.balance || 0)}</p>
              </div>
            </div>
          </div>
          <DataTable
            columns={cashColumns}
            data={cashbookQ.data?.entries || []}
            isLoading={cashbookQ.isLoading}
            isError={cashbookQ.isError}
            onRetry={cashbookQ.refetch}
          />
        </>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={t.accounting.addExpense}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createExpense.mutate({
              category: form.category,
              amount: toPaisa(form.amount),
              note: form.note,
            });
          }}
        >
          <Input
            label={t.accounting.category}
            value={form.category}
            onChange={(e) => setForm((s) => ({ ...s, category: e.target.value }))}
          />
          <Input
            label={t.accounting.amount}
            type="number"
            value={form.amount}
            onChange={(e) => setForm((s) => ({ ...s, amount: e.target.value }))}
            required
          />
          <Input
            label={t.common.notes}
            value={form.note}
            onChange={(e) => setForm((s) => ({ ...s, note: e.target.value }))}
          />
          <Button type="submit">{t.common.save}</Button>
        </form>
      </Modal>
    </div>
  );
}
