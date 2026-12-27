import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search, Check, Trash2, ShoppingCart } from 'lucide-react';
import { toast } from 'react-toastify';
import { CategoryChips } from '@/components/pos/CategoryChips';
import { ProductGrid } from '@/components/pos/ProductGrid';
import { CartPanel } from '@/components/pos/CartPanel';
import { PaymentModal } from '@/components/pos/PaymentModal';
import { ReceiptModal } from '@/components/pos/ReceiptModal';
import { useCartStore } from '@/store/cartStore';
import { useCompleteSale } from '@/hooks/pos/usePos';
import {
  useCategories,
  useCreateProduct,
  useProductByBarcode,
  useProducts,
} from '@/hooks/products/useProducts';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { t } from '@/config/strings';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/axios';

export default function PosPage() {
  const searchRef = useRef(null);
  const barcodeRef = useRef(null);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const debouncedQ = useDebouncedValue(q, 250);
  const [payOpen, setPayOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [unknownBarcode, setUnknownBarcode] = useState('');
  const [quickProduct, setQuickProduct] = useState(null);
  const [payMethod, setPayMethod] = useState('cash');

  const addProduct = useCartStore((s) => s.addProduct);
  const clear = useCartStore((s) => s.clear);
  const totals = useCartStore((s) => s.totals);
  const items = useCartStore((s) => s.items);

  const settingsQ = useQuery({
    queryKey: ['settings'],
    queryFn: async () => (await api.get('/settings')).data,
  });
  const vatPercent = settingsQ.data?.vat_percent ?? 5;
  const bengali = !!settingsQ.data?.bengali_digits;
  const summary = totals(vatPercent);

  const cartQtyById = useMemo(
    () => Object.fromEntries(items.map((i) => [i.product_id, i.qty])),
    [items],
  );

  const productsQ = useProducts({
    q: debouncedQ,
    category,
    active: 'true',
    page: 1,
    pageSize: 48,
    sortBy: 'name',
    sortDir: 'asc',
  });
  const categoriesQ = useCategories();
  const barcodeMut = useProductByBarcode();
  const completeSale = useCompleteSale();
  const createProduct = useCreateProduct();

  const addWithStockCheck = useCallback(
    (product, { showSuccess = false } = {}) => {
      const res = addProduct(product, 1);
      if (!res?.ok) {
        toast.error(
          res?.reason === 'out_of_stock'
            ? `${product.name} is out of stock`
            : `Only ${product.stock} ${product.unit} in stock`,
        );
        return false;
      }
      if (showSuccess) toast.success(product.name);
      return true;
    },
    [addProduct],
  );

  const onScan = useCallback(
    async (code) => {
      try {
        const product = await barcodeMut.mutateAsync(code);
        addWithStockCheck(product, { showSuccess: true });
      } catch {
        toast.error(t.pos.unknownBarcode);
        setUnknownBarcode(code);
        setQuickProduct({
          name: '',
          category_id: (categoriesQ.data || []).find((c) => !c.parent_id)?.id || '',
          brand: '',
          unit: 'pc',
          cost_price: 0,
          sale_price: 0,
          barcodes: [code],
          stock: 1,
          min_stock: 5,
          active: true,
        });
      }
    },
    [addWithStockCheck, barcodeMut, categoriesQ.data],
  );

  const handleConfirmSale = (paymentInfo) => {
    completeSale.mutate(
      {
        items: summary.items,
        subtotal: summary.subtotal,
        discount: summary.discount,
        vat: summary.vat,
        vat_enabled: summary.vatEnabled,
        total: summary.total,
        ...paymentInfo,
      },
      {
        onSuccess: (sale) => {
          clear();
          setPayOpen(false);
          setPayMethod('cash');
          setReceipt(sale);
        },
      },
    );
  };

  const handlePayClick = () => {
    if (!items.length) return;
    if (payMethod === 'due') {
      setPayOpen(true);
      return;
    }
    handleConfirmSale({
      payments: [{ method: payMethod, amount: summary.total }],
      paid_amount: summary.total,
      due_amount: 0,
      customer_id: null,
      customer_name: null,
    });
  };

  useEffect(() => {
    const focusBarcode = () => {
      if (document.activeElement?.dataset?.keepFocus === 'true') return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        if (document.activeElement !== barcodeRef.current) return;
      }
      barcodeRef.current?.focus();
    };
    const id = setInterval(focusBarcode, 900);
    focusBarcode();
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F2' || (e.ctrlKey && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'F4' || e.key === 'F9') {
        e.preventDefault();
        if (items.length && !payOpen) handlePayClick();
      }
      if (e.key === 'Escape' && items.length && !payOpen) clear();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length, payMethod, payOpen, summary.total]);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 lg:flex-row">
      <section className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchRef}
            data-keep-focus="true"
            className="input h-11 rounded-2xl border-slate-200 bg-white pl-10 shadow-sm"
            placeholder="Search products… (Ctrl + K / F2)"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label={t.common.search}
          />
          <input
            ref={barcodeRef}
            data-pos-field="barcode"
            className="sr-only"
            aria-label={t.common.barcode}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                const code = e.currentTarget.value.trim();
                if (code) {
                  onScan(code);
                  e.currentTarget.value = '';
                }
              }
            }}
          />
        </div>

        <CategoryChips
          categories={categoriesQ.data || []}
          value={category}
          onChange={setCategory}
        />

        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-1">
          <ProductGrid
            products={productsQ.data?.data}
            isLoading={productsQ.isLoading}
            onAdd={(p) => addWithStockCheck(p)}
            bengali={bengali}
            cartQtyById={cartQtyById}
          />
        </div>
      </section>

      <aside className="flex min-h-[46vh] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm lg:min-h-0 lg:w-[400px] lg:shrink-0 xl:w-[420px]">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <ShoppingCart className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Current Sale</h2>
              <p className="text-xs text-slate-500">
                {items.length} item{items.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            disabled={!items.length}
            onClick={clear}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear All
          </button>
        </div>

        <div className="min-h-0 flex-1 px-3 py-3">
          <CartPanel
            vatPercent={vatPercent}
            bengali={bengali}
            payMethod={payMethod}
            onPayMethodChange={setPayMethod}
          />
        </div>

        <div className="border-t border-slate-100 p-3">
          <Button
            className="h-12 w-full rounded-xl text-base"
            disabled={!items.length || completeSale.isPending}
            onClick={handlePayClick}
          >
            <Check className="h-5 w-5" strokeWidth={2.5} />
            Complete Sale (F9)
          </Button>
        </div>
      </aside>

      <PaymentModal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        onConfirm={handleConfirmSale}
        total={summary.total}
        loading={completeSale.isPending}
        bengali={bengali}
        initialMethod={payMethod}
      />

      <ReceiptModal
        open={!!receipt}
        onClose={() => setReceipt(null)}
        sale={receipt}
        bengali={bengali}
      />

      <Modal
        open={!!quickProduct}
        onClose={() => {
          setQuickProduct(null);
          setUnknownBarcode('');
        }}
        title={t.pos.addProduct}
      >
        {quickProduct ? (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const stockNum = Math.max(0, Math.floor(Number(quickProduct.stock) || 0));
              const costPaisa = Math.round(Number(quickProduct.cost_price) * 100);
              createProduct.mutate(
                {
                  ...quickProduct,
                  stock: stockNum,
                  cost_price: costPaisa,
                  sale_price: Math.round(Number(quickProduct.sale_price) * 100),
                  ...(stockNum > 0 && costPaisa > 0
                    ? { purchase_payment: { status: 'paid', method: 'cash' } }
                    : {}),
                },
                {
                  onSuccess: (p) => {
                    if (p.stock > 0) addWithStockCheck(p);
                    setQuickProduct(null);
                    setUnknownBarcode('');
                  },
                },
              );
            }}
          >
            <p className="text-xs text-slate-500">
              {t.common.barcode}: {unknownBarcode}
            </p>
            <Input
              label={t.common.name}
              required
              value={quickProduct.name}
              onChange={(e) => setQuickProduct((s) => ({ ...s, name: e.target.value }))}
            />
            <Select
              label={t.common.category}
              value={quickProduct.category_id}
              onChange={(e) => setQuickProduct((s) => ({ ...s, category_id: e.target.value }))}
            >
              {(categoriesQ.data || [])
                .filter((c) => !c.parent_id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </Select>
            <div className="grid grid-cols-3 gap-2">
              <Input
                label={t.common.cost}
                type="number"
                step="0.01"
                value={quickProduct.cost_price}
                onChange={(e) => setQuickProduct((s) => ({ ...s, cost_price: e.target.value }))}
              />
              <Input
                label={t.common.salePrice}
                type="number"
                step="0.01"
                value={quickProduct.sale_price}
                onChange={(e) => setQuickProduct((s) => ({ ...s, sale_price: e.target.value }))}
              />
              <Input
                label={t.common.stock}
                type="number"
                min="0"
                value={quickProduct.stock}
                onChange={(e) => setQuickProduct((s) => ({ ...s, stock: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setQuickProduct(null)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={createProduct.isPending}>
                {t.common.save}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
