import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Boxes,
  CalendarDays,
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
import { StockStatCard } from '../components/StockStatCard';
import { ProductForm } from '@/features/products/components/ProductForm';
import {
  useCategories,
  useCreateProduct,
  useProductByBarcode,
  useProducts,
  useUpdateProduct,
} from '@/features/products/hooks/useProducts';
import { useCreatePurchase, useMovements } from '../hooks/useInventory';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/axios';
import { cn, formatDhaka, formatTaka, todayDhaka, toPaisa } from '@/lib/utils';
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

const TABS = [
  { id: 'products' },
  { id: 'purchase' },
  { id: 'movements' },
];

export default function InventoryPage() {
  const [tab, setTab] = useState('products');

  // products tab
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('name');
  const [sortDir, setSortDir] = useState('asc');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const pageSize = 10;
  const debounced = useDebouncedValue(q);

  // purchase tab
  const [lines, setLines] = useState([]);
  const [supplierId, setSupplierId] = useState('');
  const [barcode, setBarcode] = useState('');
  const [qty, setQty] = useState(1);
  const [cost, setCost] = useState('');
  const [currentProduct, setCurrentProduct] = useState(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quick, setQuick] = useState(null);

  // movements tab
  const [movQ, setMovQ] = useState('');
  const [movType, setMovType] = useState('');
  const [movFrom, setMovFrom] = useState('');
  const [movTo, setMovTo] = useState(todayDhaka());
  const [movPage, setMovPage] = useState(1);
  const movPageSize = 10;
  const debouncedMovQ = useDebouncedValue(movQ);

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
  const barcodeMut = useProductByBarcode();
  const createPurchase = useCreatePurchase();
  const movementsQ = useMovements({
    page: movPage,
    pageSize: movPageSize,
    q: debouncedMovQ || undefined,
    type: movType || undefined,
    from: movFrom || undefined,
    to: movTo || undefined,
  });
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
    const stockValue = list.reduce((s, p) => s + p.stock * p.cost_price, 0);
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
        cell: ({ getValue }) => (
          <Badge tone={categoryTone(getValue())}>{getValue() || '—'}</Badge>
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
        cell: ({ getValue }) => formatTaka(getValue()),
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

  const movColumns = useMemo(
    () => [
      {
        accessorKey: 'created_at',
        header: t.common.date,
        cell: ({ getValue }) => formatDhaka(getValue(), 'dd MMM, HH:mm'),
      },
      {
        accessorKey: 'product_name',
        header: t.common.name,
        cell: ({ getValue }) => (
          <span className="font-medium text-slate-800">{getValue() || '—'}</span>
        ),
      },
      {
        accessorKey: 'type',
        header: t.common.status,
        cell: ({ getValue }) => {
          const type = getValue();
          const tone = type === 'purchase' ? 'green' : type === 'return' ? 'amber' : 'slate';
          return <Badge tone={tone}>{type}</Badge>;
        },
      },
      {
        accessorKey: 'qty',
        header: t.common.qty,
        cell: ({ getValue }) => {
          const qv = getValue();
          return (
            <span className={cn('font-semibold', qv < 0 ? 'text-rose-600' : 'text-emerald-700')}>
              {qv > 0 ? `+${qv}` : qv}
            </span>
          );
        },
      },
    ],
    [],
  );

  const scan = async () => {
    if (!barcode.trim()) return;
    try {
      const p = await barcodeMut.mutateAsync(barcode.trim());
      setCurrentProduct(p);
      setCost(String(p.cost_price / 100));
    } catch {
      toast.error(t.pos.unknownBarcode);
      setQuick({
        name: '',
        category_id: categoriesQ.data?.[0]?.id || '',
        brand: '',
        unit: 'pc',
        cost_price: '',
        sale_price: '',
        barcodes: [barcode.trim()],
        stock: 0,
        min_stock: 5,
        active: true,
      });
      setQuickOpen(true);
    }
  };

  const addLine = () => {
    if (!currentProduct) return;
    setLines((prev) => [
      ...prev,
      {
        product_id: currentProduct.id,
        name: currentProduct.name,
        qty: Number(qty) || 1,
        cost_price: toPaisa(cost),
      },
    ]);
    setCurrentProduct(null);
    setBarcode('');
    setQty(1);
    setCost('');
  };

  const submitPurchase = () => {
    if (!supplierId || !lines.length) {
      toast.error(t.common.required);
      return;
    }
    createPurchase.mutate(
      { supplier_id: supplierId, items: lines, paid: 0 },
      {
        onSuccess: () => {
          setLines([]);
          setTab('movements');
        },
      },
    );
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
              onClick={() => toast.info(t.inventory.exportReport)}
            >
              <Download className="h-4 w-4" />
              {t.inventory.exportReport}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setTab('purchase');
              }}
            >
              <PackagePlus className="h-4 w-4" />
              {t.inventory.stockIn}
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setDrawerOpen(true);
                setTab('products');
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

      <div className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'rounded-xl px-4 py-2.5 text-sm font-semibold transition',
              tab === item.id
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50',
            )}
          >
            {item.id === 'products'
              ? t.inventory.tabProducts
              : item.id === 'purchase'
                ? t.inventory.tabPurchase
                : t.inventory.tabMovements}
          </button>
        ))}
      </div>

      {tab === 'products' ? (
        <>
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
                {(categoriesQ.data || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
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
        </>
      ) : null}

      {tab === 'purchase' ? (
        <div className="card p-4">
          <h2 className="mb-3 font-semibold">{t.inventory.purchase}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              label={t.inventory.supplier}
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
            >
              <option value="">—</option>
              {(suppliersQ.data || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Input
              label={t.common.barcode}
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), scan())}
              placeholder={t.inventory.scanHint}
            />
            <Input
              label={t.common.qty}
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
            <Input
              label={t.common.cost}
              type="number"
              step="0.01"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
            />
          </div>
          {currentProduct ? (
            <p className="mt-2 text-sm text-brand-700">{currentProduct.name}</p>
          ) : null}
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" onClick={scan}>
              Scan
            </Button>
            <Button onClick={addLine} disabled={!currentProduct}>
              {t.common.add}
            </Button>
          </div>
          <ul className="mt-4 space-y-2">
            {lines.map((l, i) => (
              <li
                key={`${l.product_id}-${i}`}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
              >
                <span>
                  {l.name} × {l.qty}
                </span>
                <span>{formatTaka(l.qty * l.cost_price)}</span>
              </li>
            ))}
          </ul>
          <Button className="mt-4" onClick={submitPurchase} disabled={createPurchase.isPending}>
            {t.inventory.submitPurchase}
          </Button>
        </div>
      ) : null}

      {tab === 'movements' ? (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative max-w-md min-w-[12rem] flex-1 basis-[14rem]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  className="input h-10 pl-10"
                  placeholder={t.inventory.searchMovements}
                  value={movQ}
                  onChange={(e) => {
                    setMovQ(e.target.value);
                    setMovPage(1);
                  }}
                />
              </div>
              <select
                className="input h-10 w-auto min-w-[8.5rem] shrink-0"
                value={movType}
                onChange={(e) => {
                  setMovType(e.target.value);
                  setMovPage(1);
                }}
              >
                <option value="">{t.common.all}</option>
                <option value="sale">{t.inventory.typeSale}</option>
                <option value="purchase">{t.inventory.typePurchase}</option>
                <option value="return">{t.inventory.typeReturn}</option>
              </select>
              <div className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3">
                <CalendarDays className="h-4 w-4 shrink-0 text-brand-600" />
                <input
                  type="date"
                  className="h-8 w-[8.5rem] border-0 bg-transparent text-sm text-slate-700 outline-none"
                  value={movFrom}
                  onChange={(e) => {
                    setMovFrom(e.target.value);
                    setMovPage(1);
                  }}
                />
                <span className="text-xs font-medium text-slate-400">to</span>
                <input
                  type="date"
                  className="h-8 w-[8.5rem] border-0 bg-transparent text-sm text-slate-700 outline-none"
                  value={movTo}
                  onChange={(e) => {
                    setMovTo(e.target.value);
                    setMovPage(1);
                  }}
                />
              </div>
              {(movQ || movType || movFrom) && (
                <Button
                  variant="secondary"
                  className="h-10 shrink-0"
                  onClick={() => {
                    setMovQ('');
                    setMovType('');
                    setMovFrom('');
                    setMovTo(todayDhaka());
                    setMovPage(1);
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>

          <DataTable
            columns={movColumns}
            data={movementsQ.data?.data || []}
            isLoading={movementsQ.isLoading}
            isError={movementsQ.isError}
            onRetry={movementsQ.refetch}
            pagination={{
              page: movPage,
              pageSize: movPageSize,
              total: movementsQ.data?.total || 0,
              onPageChange: setMovPage,
            }}
          />
        </>
      ) : null}

      <Modal
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? t.products.edit : t.products.add}
        subtitle={editing ? t.products.editSubtitle : t.products.addSubtitle}
        xwide
      >
        <ProductForm
          initial={editing}
          categories={categoriesQ.data}
          suppliers={suppliersQ.data}
          loading={createMut.isPending || updateMut.isPending}
          onCancel={() => setDrawerOpen(false)}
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

      <Modal open={quickOpen} onClose={() => setQuickOpen(false)} title={t.pos.addProduct}>
        {quick ? (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              createMut.mutate(
                {
                  ...quick,
                  cost_price: toPaisa(quick.cost_price),
                  sale_price: toPaisa(quick.sale_price),
                },
                {
                  onSuccess: (p) => {
                    setCurrentProduct(p);
                    setCost(String(p.cost_price / 100));
                    setQuickOpen(false);
                  },
                },
              );
            }}
          >
            <Input
              label={t.common.name}
              value={quick.name}
              onChange={(e) => setQuick((s) => ({ ...s, name: e.target.value }))}
              required
            />
            <Select
              label={t.common.category}
              value={quick.category_id}
              onChange={(e) => setQuick((s) => ({ ...s, category_id: e.target.value }))}
            >
              {(categoriesQ.data || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-2">
              <Input
                label={t.common.cost}
                type="number"
                value={quick.cost_price}
                onChange={(e) => setQuick((s) => ({ ...s, cost_price: e.target.value }))}
              />
              <Input
                label={t.common.salePrice}
                type="number"
                value={quick.sale_price}
                onChange={(e) => setQuick((s) => ({ ...s, sale_price: e.target.value }))}
              />
            </div>
            <Button type="submit">{t.common.save}</Button>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
