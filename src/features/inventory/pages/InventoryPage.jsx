import { useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { DataTable } from '@/components/common/DataTable';
import { useCreatePurchase, useMovements } from '../hooks/useInventory';
import { useProductByBarcode } from '@/features/products/hooks/useProducts';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/axios';
import { formatDhaka, formatTaka, toPaisa } from '@/lib/utils';
import { t } from '@/config/strings';
import { toast } from 'sonner';
import { Modal } from '@/components/ui/Modal';
import { useCreateProduct, useCategories } from '@/features/products/hooks/useProducts';

export default function InventoryPage() {
  const [lines, setLines] = useState([]);
  const [supplierId, setSupplierId] = useState('');
  const [barcode, setBarcode] = useState('');
  const [qty, setQty] = useState(1);
  const [cost, setCost] = useState('');
  const [currentProduct, setCurrentProduct] = useState(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quick, setQuick] = useState(null);

  const barcodeMut = useProductByBarcode();
  const createPurchase = useCreatePurchase();
  const createProduct = useCreateProduct();
  const categoriesQ = useCategories();
  const movementsQ = useMovements({ page: 1, pageSize: 12 });
  const suppliersQ = useQuery({
    queryKey: ['suppliers'],
    queryFn: async () => (await api.get('/suppliers')).data,
  });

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

  const submit = () => {
    if (!supplierId || !lines.length) {
      toast.error(t.common.required);
      return;
    }
    createPurchase.mutate(
      { supplier_id: supplierId, items: lines, paid: 0 },
      { onSuccess: () => setLines([]) },
    );
  };

  const movColumns = [
    {
      accessorKey: 'created_at',
      header: t.common.date,
      cell: ({ getValue }) => formatDhaka(getValue(), 'dd MMM, HH:mm'),
    },
    { accessorKey: 'product_name', header: t.common.name },
    { accessorKey: 'type', header: t.common.status },
    { accessorKey: 'qty', header: t.common.qty },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t.inventory.title} />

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
          <p className="mt-2 text-sm text-brand-700 dark:text-brand-300">
            {currentProduct.name}
          </p>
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
              className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-900"
            >
              <span>
                {l.name} × {l.qty}
              </span>
              <span>{formatTaka(l.qty * l.cost_price)}</span>
            </li>
          ))}
        </ul>
        <Button className="mt-4" onClick={submit} disabled={createPurchase.isPending}>
          {t.inventory.submitPurchase}
        </Button>
      </div>

      <div>
        <h2 className="mb-3 font-semibold">{t.inventory.movements}</h2>
        <DataTable
          columns={movColumns}
          data={movementsQ.data?.data || []}
          isLoading={movementsQ.isLoading}
          isError={movementsQ.isError}
          onRetry={movementsQ.refetch}
        />
      </div>

      <Modal open={quickOpen} onClose={() => setQuickOpen(false)} title={t.pos.addProduct}>
        {quick ? (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              createProduct.mutate(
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
