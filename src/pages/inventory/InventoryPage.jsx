import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Boxes,
  Copy,
  Download,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  TrendingUp,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { StockStatCard } from '@/components/inventory/StockStatCard';
import { ProductForm, ProductFormActions } from '@/components/products/ProductForm';
import { PurchasePaymentBox } from '@/components/products/PurchasePaymentBox';
import { computePurchaseSplit } from '@/components/products/purchasePaymentUtils';
import {
  useCategories,
  useCreateProduct,
  useProducts,
  useUpdateProduct,
} from '@/hooks/products/useProducts';
import { useCreatePurchase } from '@/hooks/inventory/useInventory';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/axios';
import { cn, downloadCsv, formatTaka, fromPaisa, toPaisa } from '@/lib/utils';
import { t } from '@/config/strings';
import { toast } from 'react-toastify';

function stockLevel(product) {
  if (product.stock <= 0) return 'out';
  if (product.stock <= product.min_stock) return 'low';
  return 'in';
}

const CATEGORY_TONES = ['green', 'blue', 'amber', 'slate', 'red'];

function categoryTone(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash += name.charCodeAt(i);
  return CATEGORY_TONES[hash % CATEGORY_TONES.length];
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(t.inventory.copied);
  } catch {
    toast.error(t.common.error);
  }
}

export default function InventoryPage() {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('name');
  const [sortDir, setSortDir] = useState('asc');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [restockProduct, setRestockProduct] = useState(null);
  const [restockForm, setRestockForm] = useState({
    supplier_id: '',
    qty: '1',
    cost: '',
    salePrice: '',
    applyToOld: true,
    status: 'paid',
    paidAmount: '',
    method: 'cash',
    note: '',
  });
  const pageSize = 10;
  const debounced = useDebouncedValue(q);

  const statsQ = useProducts({ page: 1, pageSize: 500, active: 'true' });
  const productsQ = useProducts({
    q: debounced,
    category,
    page,
    pageSize,
    sortBy,
    sortDir,
    active: 'true',
    stockStatus: stockFilter || undefined,
  });
  const categoriesQ = useCategories();
  const createMut = useCreateProduct();
  const updateMut = useUpdateProduct();
  const createPurchase = useCreatePurchase();
  const suppliersQ = useQuery({
    queryKey: ['suppliers'],
    queryFn: async () => (await api.get('/suppliers')).data,
  });

  const stockStats = useMemo(() => {
    const list = statsQ.data?.data || [];
    const total = list.length || 0;
    const out = list.filter((p) => p.stock <= 0).length;
    const low = list.filter((p) => p.stock > 0 && p.stock <= p.min_stock).length;
    const ok = list.filter((p) => p.stock > p.min_stock).length;
    const stockValue = list.reduce(
      (s, p) => s + (p.stock_value != null ? p.stock_value : p.stock * p.cost_price),
      0,
    );
    const pct = (n) => (total ? (n / total) * 100 : 0);
    return {
      total,
      inStock: ok,
      lowStock: low,
      outOfStock: out,
      stockValue,
      inPct: pct(ok),
      lowPct: pct(low),
      outPct: pct(out),
    };
  }, [statsQ.data]);

  const productColumns = useMemo(
    () => [
      {
        id: 'index',
        header: '#',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-slate-400">{(page - 1) * pageSize + row.index + 1}</span>
        ),
      },
      {
        accessorKey: 'name',
        header: t.common.name,
        cell: ({ getValue }) => (
          <span className="font-semibold text-slate-800">{getValue()}</span>
        ),
      },
      {
        id: 'image',
        header: t.products.image,
        enableSorting: false,
        cell: ({ row }) =>
          row.original.image ? (
            <img
              src={row.original.image}
              alt=""
              className="h-10 w-10 rounded-lg object-cover ring-1 ring-slate-200"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
              <Package className="h-4 w-4" />
            </div>
          ),
      },
      {
        id: 'barcode',
        header: t.common.barcode,
        enableSorting: false,
        cell: ({ row }) => {
          const code = row.original.barcodes?.[0];
          if (!code) return <span className="text-slate-400">—</span>;
          return (
            <button
              type="button"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-700 hover:text-emerald-700"
              onClick={() => copyText(code)}
              title={t.inventory.copied}
            >
              {code}
              <Copy className="h-3.5 w-3.5 text-slate-400" />
            </button>
          );
        },
      },
      {
        accessorKey: 'category_name',
        header: t.common.category,
        enableSorting: false,
        cell: ({ row, getValue }) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={categoryTone(getValue())}>{getValue() || '—'}</Badge>
            {row.original.subcategory_name ? (
              <span className="text-xs font-medium text-slate-500">
                / {row.original.subcategory_name}
              </span>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: 'unit',
        header: t.common.unit,
        cell: ({ getValue }) => (
          <span className="uppercase text-slate-600">{getValue()}</span>
        ),
      },
      {
        accessorKey: 'cost_price',
        header: t.products.purchasePrice,
        cell: ({ row, getValue }) => {
          const batches = row.original.batches || [];
          return (
            <div>
              <span>{formatTaka(getValue())}</span>
              {batches.length > 1 ? (
                <p
                  className="text-[11px] font-medium text-slate-400"
                  title={batches
                    .map((b) => `${b.remaining_qty} ${row.original.unit} @ ${formatTaka(b.cost_price)}`)
                    .join(' · ')}
                >
                  FIFO ({batches.length} batches)
                </p>
              ) : null}
            </div>
          );
        },
      },
      {
        accessorKey: 'sale_price',
        header: t.products.sellingPrice,
        cell: ({ getValue }) => (
          <span className="font-semibold text-slate-900">{formatTaka(getValue())}</span>
        ),
      },
      {
        accessorKey: 'stock',
        header: t.inventory.currentStock,
        cell: ({ row }) => {
          const level = stockLevel(row.original);
          return (
            <span
              className={cn(
                'font-semibold',
                level === 'out' && 'text-rose-600',
                level === 'low' && 'text-amber-600',
                level === 'in' && 'text-emerald-700',
              )}
            >
              {row.original.stock} {row.original.unit}
            </span>
          );
        },
      },
      {
        id: 'stock_status',
        header: t.common.status,
        enableSorting: false,
        cell: ({ row }) => {
          const level = stockLevel(row.original);
          const map = {
            in: { tone: 'green', dot: 'bg-emerald-500', label: t.inventory.inStock },
            low: { tone: 'amber', dot: 'bg-amber-500', label: t.inventory.lowStock },
            out: { tone: 'red', dot: 'bg-rose-500', label: t.inventory.outOfStock },
          };
          const m = map[level];
          return (
            <Badge tone={m.tone} className="gap-1.5">
              <span className={cn('h-1.5 w-1.5 rounded-full', m.dot)} />
              {m.label}
            </Badge>
          );
        },
      },
      {
        id: 'actions',
        header: t.common.actions,
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              className="h-8 gap-1 px-2 text-brand-700"
              onClick={() => {
                const prod = row.original;
                setRestockProduct(prod);
                setRestockForm({
                  supplier_id: prod.supplier_id || '',
                  qty: '1',
                  cost: String(fromPaisa(prod.cost_price)),
                  salePrice: String(fromPaisa(prod.sale_price)),
                  applyToOld: true,
                  status: 'paid',
                  paidAmount: '',
                  method: 'cash',
                  note: '',
                });
              }}
            >
              <PackagePlus className="h-3.5 w-3.5" />
              Restock
            </Button>
            <Button
              variant="ghost"
              className="h-8 gap-1 px-2 text-emerald-700"
              onClick={() => {
                setEditing(row.original);
                setDrawerOpen(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
              {t.common.edit}
            </Button>
          </div>
        ),
      },
    ],
    [page],
  );

  const exportInventoryCsv = () => {
    const rows = statsQ.data?.data || [];
    if (!rows.length) {
      toast.info(t.common.empty);
      return;
    }
    downloadCsv('inventory-stock.csv', [
      [
        'Name',
        'Barcode',
        'Category',
        'Subcategory',
        'Brand',
        'Unit',
        'Purchase Price (BDT)',
        'Selling Price (BDT)',
        'Stock',
        'Min Stock',
        'Stock Value (BDT)',
        'Status',
      ],
      ...rows.map((p) => [
        p.name,
        p.barcodes?.[0] || '',
        p.category_name || '',
        p.subcategory_name || '',
        p.brand || '',
        p.unit,
        fromPaisa(p.cost_price),
        fromPaisa(p.sale_price),
        p.stock,
        p.min_stock,
        fromPaisa(p.stock_value != null ? p.stock_value : p.stock * p.cost_price),
        stockLevel(p) === 'out'
          ? t.inventory.outOfStock
          : stockLevel(p) === 'low'
            ? t.inventory.lowStock
            : t.inventory.inStock,
      ]),
    ]);
    toast.success(t.common.success);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.inventory.title}
        subtitle={t.inventory.subtitle}
        actions={
          <>
            <Button
              variant="secondary"
              className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              onClick={exportInventoryCsv}
            >
              <Download className="h-4 w-4" />
              {t.inventory.exportReport}
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setDrawerOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              {t.inventory.addProduct}
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StockStatCard
          label={t.inventory.totalProducts}
          value={stockStats.total}
          icon={Boxes}
          tone="green"
        />
        <StockStatCard
          label={t.inventory.stockValue}
          value={formatTaka(stockStats.stockValue)}
          icon={TrendingUp}
          tone="blue"
        />
        <StockStatCard
          label={t.inventory.lowStock}
          value={stockStats.lowStock}
          percent={stockStats.lowPct}
          icon={AlertTriangle}
          tone="amber"
        />
        <StockStatCard
          label={t.inventory.outOfStock}
          value={stockStats.outOfStock}
          percent={stockStats.outPct}
          icon={AlertCircle}
          tone="rose"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative max-w-md min-w-[12rem] flex-1 basis-[14rem]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input h-10 pl-10"
              placeholder={t.inventory.searchProducts}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              aria-label={t.common.search}
            />
          </div>
          <select
            className="input h-10 w-auto min-w-[9rem] shrink-0"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t.common.all}</option>
            {(categoriesQ.data || [])
              .filter((c) => !c.parent_id)
              .flatMap((parent) => [
                <option key={parent.id} value={parent.id}>
                  {parent.name}
                </option>,
                ...(categoriesQ.data || [])
                  .filter((sub) => sub.parent_id === parent.id)
                  .map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      ↳ {sub.name}
                    </option>
                  )),
              ])}
          </select>
          <select
            className="input h-10 w-auto min-w-[9rem] shrink-0"
            value={stockFilter}
            onChange={(e) => {
              setStockFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t.common.all}</option>
            <option value="in">{t.inventory.inStock}</option>
            <option value="low">{t.inventory.lowStock}</option>
            <option value="out">{t.inventory.outOfStock}</option>
          </select>
          {(q || category || stockFilter) && (
            <Button
              variant="secondary"
              className="h-10 shrink-0"
              onClick={() => {
                setQ('');
                setCategory('');
                setStockFilter('');
                setPage(1);
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      <DataTable
        columns={productColumns}
        data={productsQ.data?.data || []}
        isLoading={productsQ.isLoading}
        isError={productsQ.isError}
        onRetry={productsQ.refetch}
        sortBy={sortBy}
        sortDir={sortDir}
        onSort={(id, dir) => {
          setSortBy(id);
          setSortDir(dir);
        }}
        pagination={{
          page,
          pageSize,
          total: productsQ.data?.total || 0,
          onPageChange: setPage,
        }}
      />

      <Modal
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? t.products.edit : t.products.add}
        subtitle={editing ? t.products.editSubtitle : t.products.addSubtitle}
        xwide
        footer={
          <ProductFormActions
            initial={editing}
            loading={createMut.isPending || updateMut.isPending}
            onCancel={() => setDrawerOpen(false)}
          />
        }
      >
        <ProductForm
          initial={editing}
          categories={categoriesQ.data}
          suppliers={suppliersQ.data}
          onSubmit={(payload) => {
            if (editing) {
              updateMut.mutate(
                { id: editing.id, payload },
                { onSuccess: () => setDrawerOpen(false) },
              );
            } else {
              createMut.mutate(payload, { onSuccess: () => setDrawerOpen(false) });
            }
          }}
        />
      </Modal>

      <Modal
        open={Boolean(restockProduct)}
        onClose={() => setRestockProduct(null)}
        title={`Restock: ${restockProduct?.name || ''}`}
        subtitle={
          restockProduct
            ? `Current stock: ${restockProduct.stock} ${restockProduct.unit}`
            : undefined
        }
        wide
      >
        {restockProduct ? (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const qtyNum = Number(restockForm.qty) || 0;
              const costPaisa = toPaisa(restockForm.cost);
              const salePaisa = toPaisa(restockForm.salePrice);
              const totalPaisa = qtyNum * costPaisa;
              if (qtyNum <= 0 || costPaisa <= 0 || salePaisa <= 0) {
                toast.error(t.common.required);
                return;
              }
              const { paid, due } = computePurchaseSplit(
                totalPaisa,
                restockForm.status,
                restockForm.paidAmount,
              );
              if (due > 0 && !restockForm.supplier_id) {
                toast.error('Please select a supplier for due purchases');
                return;
              }
              createPurchase.mutate(
                {
                  supplier_id: restockForm.supplier_id || null,
                  items: [
                    {
                      product_id: restockProduct.id,
                      name: restockProduct.name,
                      qty: qtyNum,
                      cost_price: costPaisa,
                      sale_price: salePaisa,
                      apply_sale_price_to_old: restockForm.applyToOld,
                    },
                  ],
                  paid,
                  status: restockForm.status,
                  method: restockForm.method,
                  note: restockForm.note,
                  apply_sale_price_to_old: restockForm.applyToOld,
                },
                { onSuccess: () => setRestockProduct(null) },
              );
            }}
          >
            {restockProduct.stock > 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                Existing stock: <span className="font-semibold text-slate-800">{restockProduct.stock} {restockProduct.unit}</span>
                {' · '}Avg cost: <span className="font-semibold text-slate-800">{formatTaka(restockProduct.cost_price)}</span>
                {' · '}Current sell: <span className="font-semibold text-slate-800">{formatTaka(restockProduct.sale_price)}</span>
                {(restockProduct.batches || []).length > 1
                  ? ` (${restockProduct.batches.length} FIFO batches)`
                  : ' (FIFO tracks old & new cost separately)'}
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Select
                label={t.inventory.supplier}
                value={restockForm.supplier_id}
                onChange={(e) =>
                  setRestockForm((s) => ({ ...s, supplier_id: e.target.value }))
                }
              >
                <option value="">—</option>
                {(suppliersQ.data || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
              <Input
                label={`${t.common.qty} (${restockProduct.unit}) *`}
                type="number"
                min="1"
                value={restockForm.qty}
                onChange={(e) => setRestockForm((s) => ({ ...s, qty: e.target.value }))}
                required
              />
              <Input
                label={`${t.products.purchasePrice} (৳) *`}
                type="number"
                min="0.01"
                step="0.01"
                value={restockForm.cost}
                onChange={(e) => setRestockForm((s) => ({ ...s, cost: e.target.value }))}
                required
              />
              <Input
                label={`${t.products.sellingPrice} (৳) *`}
                type="number"
                min="0.01"
                step="0.01"
                value={restockForm.salePrice}
                onChange={(e) => setRestockForm((s) => ({ ...s, salePrice: e.target.value }))}
                required
              />
            </div>

            {restockProduct.stock > 0 ? (
              <label className="flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 py-2.5 text-xs">
                <input
                  type="checkbox"
                  className="mt-0.5 accent-brand-500"
                  checked={restockForm.applyToOld}
                  onChange={(e) =>
                    setRestockForm((s) => ({ ...s, applyToOld: e.target.checked }))
                  }
                />
                <span>
                  <span className="font-semibold text-slate-800">
                    Apply new selling price to remaining {restockProduct.stock} {restockProduct.unit} too
                  </span>
                  <span className="mt-0.5 block text-slate-500">
                    {restockForm.applyToOld
                      ? `All stock will sell at ৳${restockForm.salePrice || '0'}. Old batch cost is still preserved (FIFO).`
                      : `Old ${restockProduct.stock} ${restockProduct.unit} sells at ${formatTaka(restockProduct.sale_price)} first, then new stock switches to ৳${restockForm.salePrice || '0'}.`}
                  </span>
                </span>
              </label>
            ) : null}

            <PurchasePaymentBox
              qty={restockForm.qty}
              unitPrice={restockForm.cost}
              supplierId={restockForm.supplier_id}
              suppliers={suppliersQ.data}
              status={restockForm.status}
              onStatusChange={(status) => setRestockForm((s) => ({ ...s, status }))}
              paidAmount={restockForm.paidAmount}
              onPaidAmountChange={(paidAmount) =>
                setRestockForm((s) => ({ ...s, paidAmount }))
              }
              method={restockForm.method}
              onMethodChange={(method) => setRestockForm((s) => ({ ...s, method }))}
              note={restockForm.note}
              onNoteChange={(note) => setRestockForm((s) => ({ ...s, note }))}
            />

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setRestockProduct(null)}
              >
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={createPurchase.isPending}>
                <PackagePlus className="h-4 w-4" />
                Save Purchase
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
