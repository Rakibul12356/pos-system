import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useCreateReturn, useSales } from '../hooks/useSales';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatDhaka, formatTaka } from '@/lib/utils';
import { t } from '@/config/strings';
import { todayDhaka } from '@/lib/utils';

export default function SalesPage() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState(todayDhaka());
  const [returning, setReturning] = useState(null);
  const [restock, setRestock] = useState(true);
  const [returnQty, setReturnQty] = useState({});
  const debounced = useDebouncedValue(q);

  const filters = { q: debounced, page, pageSize: 10, from: from || undefined, to: to || undefined };
  const salesQ = useSales(filters);
  const returnMut = useCreateReturn();

  const columns = useMemo(
    () => [
      { accessorKey: 'invoice_no', header: t.sales.invoice },
      {
        accessorKey: 'created_at',
        header: t.common.date,
        cell: ({ getValue }) => formatDhaka(getValue()),
      },
      { accessorKey: 'cashier_name', header: t.sales.cashier },
      {
        accessorKey: 'customer_name',
        header: t.pos.customer,
        cell: ({ getValue }) => getValue() || '—',
      },
      {
        accessorKey: 'total',
        header: t.common.total,
        cell: ({ getValue }) => formatTaka(getValue()),
      },
      { accessorKey: 'status', header: t.common.status },
      {
        id: 'actions',
        header: t.common.actions,
        cell: ({ row }) =>
          row.original.status === 'completed' ? (
            <Button
              variant="ghost"
              className="px-2"
              onClick={() => {
                setReturning(row.original);
                const qty = {};
                row.original.items.forEach((i) => {
                  qty[i.product_id] = i.qty;
                });
                setReturnQty(qty);
              }}
            >
              {t.sales.returnItems}
            </Button>
          ) : null,
      },
    ],
    [],
  );

  const totalPages = Math.ceil((salesQ.data?.total || 0) / 10) || 1;

  return (
    <div>
      <PageHeader title={t.sales.title} />
      <div className="mb-3 grid gap-2 sm:grid-cols-4">
        <Input placeholder={t.common.search} value={q} onChange={(e) => setQ(e.target.value)} />
        <Input type="date" label={t.common.from} value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input type="date" label={t.common.to} value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      <DataTable
        columns={columns}
        data={salesQ.data?.data || []}
        isLoading={salesQ.isLoading}
        isError={salesQ.isError}
        onRetry={salesQ.refetch}
      />
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          ‹
        </Button>
        <span className="text-sm">
          {page}/{totalPages}
        </span>
        <Button
          variant="secondary"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          ›
        </Button>
      </div>

      <Modal open={!!returning} onClose={() => setReturning(null)} title={t.sales.returns} wide>
        {returning ? (
          <div className="space-y-3">
            {returning.items.map((item) => (
              <div key={item.product_id} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex-1">{item.name}</span>
                <Input
                  type="number"
                  min="0"
                  max={item.qty}
                  className="w-24"
                  value={returnQty[item.product_id] ?? 0}
                  onChange={(e) =>
                    setReturnQty((s) => ({ ...s, [item.product_id]: Number(e.target.value) }))
                  }
                />
              </div>
            ))}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} />
              {t.sales.restock}
            </label>
            <Button
              onClick={() =>
                returnMut.mutate(
                  {
                    id: returning.id,
                    payload: {
                      restock,
                      items: Object.entries(returnQty)
                        .filter(([, qty]) => qty > 0)
                        .map(([product_id, qty]) => ({ product_id, qty })),
                    },
                  },
                  { onSuccess: () => setReturning(null) },
                )
              }
              disabled={returnMut.isPending}
            >
              {t.common.confirm}
            </Button>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
