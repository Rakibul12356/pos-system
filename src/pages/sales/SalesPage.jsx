import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, CalendarDays, Eye, Download, RotateCcw } from 'lucide-react';
import { toast } from 'react-toastify';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { ReceiptModal } from '@/components/pos/ReceiptModal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { useCreateReturn, useSales } from '@/hooks/sales/useSales';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import api from '@/lib/axios';
import { downloadInvoice } from '@/lib/invoiceDownload';
import { formatDhaka, formatTaka, todayDhaka } from '@/lib/utils';
import { t } from '@/config/strings';

export default function SalesPage() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState(todayDhaka());
  const [viewing, setViewing] = useState(null);
  const [returning, setReturning] = useState(null);
  const [restock, setRestock] = useState(true);
  const [returnQty, setReturnQty] = useState({});
  const debounced = useDebouncedValue(q);

  const pageSize = 10;
  const filters = { q: debounced, page, pageSize, from: from || undefined, to: to || undefined };
  const salesQ = useSales(filters);
  const returnMut = useCreateReturn();
  const settingsQ = useQuery({
    queryKey: ['settings'],
    queryFn: async () => (await api.get('/settings')).data,
  });

  const handleDownload = useCallback(
    (sale) => {
      downloadInvoice(sale, settingsQ.data);
      toast.success(`Downloaded ${sale.invoice_no}`);
    },
    [settingsQ.data],
  );

  const columns = useMemo(
    () => [
      {
        accessorKey: 'invoice_no',
        header: t.sales.invoice,
        cell: ({ getValue }) => (
          <span className="font-semibold text-slate-800">{getValue()}</span>
        ),
      },
      {
        accessorKey: 'created_at',
        header: t.common.date,
        cell: ({ getValue }) => (
          <span className="text-slate-600">{formatDhaka(getValue())}</span>
        ),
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
        cell: ({ getValue }) => (
          <span className="font-bold text-slate-900">{formatTaka(getValue())}</span>
        ),
      },
      {
        accessorKey: 'status',
        header: t.common.status,
        cell: ({ getValue }) => {
          const status = getValue();
          return (
            <Badge tone={status === 'completed' ? 'green' : status === 'returned' ? 'amber' : 'slate'}>
              {status}
            </Badge>
          );
        },
      },
      {
        id: 'actions',
        header: t.common.actions,
        cell: ({ row }) => {
          const sale = row.original;
          return (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                className="h-8 gap-1 px-2 text-slate-700"
                onClick={() => setViewing({ ...sale, shop: settingsQ.data || {} })}
              >
                <Eye className="h-4.5 w-4.5" />
               
              </Button>
              <Button
                variant="ghost"
                className="h-8 gap-1 px-2 text-emerald-700"
                onClick={() => handleDownload(sale)}
              >
                <Download className="h-4.5 w-4.5" />
          
              </Button>
              <Button
                variant="ghost"
                className="h-8 gap-1 px-2 text-amber-700"
                disabled={sale.status !== 'completed'}
                onClick={() => {
                  setReturning(sale);
                  const qty = {};
                  sale.items.forEach((i) => {
                    qty[i.product_id] = i.qty;
                  });
                  setReturnQty(qty);
                }}
              >
                <RotateCcw className="h-4.5 w-4.5" />
           
              </Button>
            </div>
          );
        },
      },
    ],
    [handleDownload, settingsQ.data],
  );

  return (
    <div>
      <PageHeader title={t.sales.title} />

      <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input h-11 pl-10"
              placeholder="Search invoice or customer…"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              aria-label={t.common.search}
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
              <CalendarDays className="h-4 w-4 shrink-0 text-brand-600" />
              <input
                type="date"
                className="h-8 border-0 bg-transparent text-sm text-slate-700 outline-none"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(1);
                }}
                aria-label={t.common.from}
              />
              <span className="text-xs font-medium text-slate-400">to</span>
              <input
                type="date"
                className="h-8 border-0 bg-transparent text-sm text-slate-700 outline-none"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(1);
                }}
                aria-label={t.common.to}
              />
            </div>
            {(from || q) && (
              <Button
                variant="secondary"
                className="h-10"
                onClick={() => {
                  setQ('');
                  setFrom('');
                  setTo(todayDhaka());
                  setPage(1);
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={salesQ.data?.data || []}
        isLoading={salesQ.isLoading}
        isError={salesQ.isError}
        onRetry={salesQ.refetch}
        pagination={{
          page,
          pageSize,
          total: salesQ.data?.total || 0,
          onPageChange: setPage,
        }}
      />

      <ReceiptModal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        sale={viewing}
        bengali={Boolean(settingsQ.data?.bengali_digits)}
      />

      <Modal open={!!returning} onClose={() => setReturning(null)} title={t.sales.returns} wide>
        {returning ? (
          <div className="space-y-3">
            {(returning.due_amount || 0) > 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                This invoice has {formatTaka(returning.due_amount)} due. Returning items will reduce the customer&apos;s due balance first before issuing any cash refund.
              </div>
            ) : null}
            {returning.items.map((item) => (
              <div key={item.product_id} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex-1 font-medium">
                  {item.name} <span className="text-xs text-slate-400">(max {item.qty})</span>
                </span>
                <Input
                  type="number"
                  min="0"
                  max={item.qty}
                  className="w-24"
                  value={returnQty[item.product_id] ?? 0}
                  onChange={(e) => {
                    const val = Math.min(item.qty, Math.max(0, Math.floor(Number(e.target.value) || 0)));
                    setReturnQty((s) => ({ ...s, [item.product_id]: val }));
                  }}
                />
              </div>
            ))}
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="accent-brand-500"
                checked={restock}
                onChange={(e) => setRestock(e.target.checked)}
              />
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
              disabled={
                returnMut.isPending ||
                Object.values(returnQty).reduce((s, q) => s + (Number(q) || 0), 0) <= 0
              }
            >
              {t.common.confirm}
            </Button>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
