import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Package,
  Save,
  ScanLine,
  Upload,
} from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { PurchasePaymentBox } from '@/components/products/PurchasePaymentBox';
import { computePurchaseSplit } from '@/components/products/purchasePaymentUtils';
import { t } from '@/config/strings';
import { fromPaisa, toPaisa } from '@/lib/utils';

const UNITS = ['pc', 'kg', 'g', 'L', 'ml', 'pack', 'box', 'bottle', 'dozen', 'bag', 'cup', 'tube', 'roll', 'can'];

const num = (min = 0) =>
  z.preprocess((v) => {
    if (v === '' || v === null || v === undefined) return undefined;
    const n = typeof v === 'number' ? v : Number(v);
    return Number.isFinite(n) ? n : undefined;
  }, z.number({ required_error: t.common.required }).min(min));

const schema = z.object({
  name: z.string().trim().min(1, t.common.required),
  category_id: z.string().min(1, t.common.required),
  subcategory_id: z.string().optional(),
  brand: z.string().optional(),
  unit: z.string().min(1, t.common.required),
  cost_price: num(0),
  sale_price: num(0),
  min_stock: num(0),
  stock: num(0).optional(),
  supplier_id: z.string().optional(),
  active: z.boolean().default(true),
});

const PRODUCT_FORM_ID = 'product-form';

export function ProductForm({ initial, categories, suppliers, onSubmit }) {
  const [barcode, setBarcode] = useState(initial?.barcodes?.[0] || '');
  const [image, setImage] = useState(initial?.image || null);
  const [payStatus, setPayStatus] = useState('paid');
  const [paidAmount, setPaidAmount] = useState('');
  const [payMethod, setPayMethod] = useState('cash');
  const mainCategories = (categories || []).filter((c) => !c.parent_id);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      name: '',
      category_id: mainCategories?.[0]?.id || '',
      subcategory_id: '',
      brand: '',
      unit: 'pc',
      cost_price: '',
      sale_price: '',
      min_stock: 5,
      stock: 0,
      supplier_id: '',
      active: true,
    },
  });

  useEffect(() => {
    if (initial) {
      reset({
        name: initial.name,
        category_id: initial.category_id,
        subcategory_id: initial.subcategory_id || '',
        brand: initial.brand || '',
        unit: initial.unit,
        cost_price: fromPaisa(initial.cost_price),
        sale_price: fromPaisa(initial.sale_price),
        min_stock: initial.min_stock,
        stock: initial.stock,
        supplier_id: initial.supplier_id || '',
        active: initial.active,
      });
      setBarcode(initial.barcodes?.[0] || '');
      setImage(initial.image || null);
    }
  }, [initial, reset]);

  const selectedCategoryId = watch('category_id');
  const watchedStock = watch('stock');
  const watchedCost = watch('cost_price');
  const watchedSupplier = watch('supplier_id');
  const subcategories = (categories || []).filter((c) => c.parent_id === selectedCategoryId);
  const categoryField = register('category_id');
  const supplierField = register('supplier_id');

  const submit = (values) => {
    const costPaisa = Math.round(values.cost_price * 100);
    const stockQty = Number(values.stock) || 0;
    const purchaseTotal = stockQty * costPaisa;

    let purchase_payment;
    if (!initial && purchaseTotal > 0) {
      const { due } = computePurchaseSplit(purchaseTotal, payStatus, paidAmount);
      if (due > 0 && !values.supplier_id) {
        setError('supplier_id', { message: 'Supplier is required for due purchases' });
        return;
      }
      purchase_payment = {
        status: payStatus,
        paid_amount: payStatus === 'partial' ? toPaisa(paidAmount) : undefined,
        method: payMethod,
      };
    }

    const { stock: _ignoredStock, ...restValues } = values;
    onSubmit({
      ...(initial ? restValues : values),
      subcategory_id: values.subcategory_id || null,
      cost_price: costPaisa,
      sale_price: Math.round(values.sale_price * 100),
      barcodes: barcode.trim() ? [barcode.trim()] : [],
      image,
      supplier_id: values.supplier_id || null,
      ...(purchase_payment ? { purchase_payment } : {}),
    });
  };

  return (
    <form id={PRODUCT_FORM_ID} className="flex flex-col gap-5" onSubmit={handleSubmit(submit)}>
      <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
        <p className="text-sm font-semibold text-slate-800">{t.common.barcode}</p>
        <p className="mb-3 text-xs text-slate-500">{t.products.barcodeHint}</p>
        <div className="flex gap-2">
          <input
            className="input"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            placeholder={t.inventory.scanHint}
          />
          <Button type="button" variant="secondary" onClick={() => barcode && setBarcode(barcode.trim())}>
            <ScanLine className="h-4 w-4" />
            Scan
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label={`${t.common.name} *`}
          error={errors.name?.message}
          {...register('name')}
        />
        <Select
          label={`${t.common.category} *`}
          name={categoryField.name}
          ref={categoryField.ref}
          onBlur={categoryField.onBlur}
          onChange={(e) => {
            categoryField.onChange(e);
            setValue('subcategory_id', '');
          }}
        >
          {mainCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select
          label={t.products.subcategory}
          disabled={!subcategories.length}
          {...register('subcategory_id')}
        >
          <option value="">—</option>
          {subcategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Input label={t.common.brand} {...register('brand')} />
        <Select label={`${t.common.unit} *`} {...register('unit')}>
          {UNITS.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </Select>
        <Input
          label={`${t.products.purchasePrice} *`}
          type="number"
          step="0.01"
          error={errors.cost_price?.message}
          {...register('cost_price')}
        />
        <Input
          label={`${t.products.sellingPrice} *`}
          type="number"
          step="0.01"
          error={errors.sale_price?.message}
          {...register('sale_price')}
        />
        <Select
          label={t.inventory.supplier}
          error={errors.supplier_id?.message}
          name={supplierField.name}
          ref={supplierField.ref}
          onBlur={supplierField.onBlur}
          onChange={(e) => {
            supplierField.onChange(e);
            clearErrors('supplier_id');
          }}
        >
          <option value="">—</option>
          {(suppliers || []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
        <div className="grid grid-cols-2 gap-2">
          {!initial ? (
            <Input
              label={`${t.products.initialStock} *`}
              type="number"
              error={errors.stock?.message}
              {...register('stock')}
            />
          ) : (
            <div>
              <Input
                label={t.common.stock}
                type="number"
                disabled
                {...register('stock')}
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Use Restock in Inventory to adjust stock
              </p>
            </div>
          )}
          <Input
            label={t.products.minStock}
            type="number"
            error={errors.min_stock?.message}
            {...register('min_stock')}
          />
        </div>
      </div>

      {!initial ? (
        <PurchasePaymentBox
          qty={watchedStock}
          unitPrice={watchedCost}
          supplierId={watchedSupplier}
          suppliers={suppliers}
          status={payStatus}
          onStatusChange={setPayStatus}
          paidAmount={paidAmount}
          onPaidAmountChange={setPaidAmount}
          method={payMethod}
          onMethodChange={setPayMethod}
        />
      ) : null}

      <div>
        <p className="label">{t.products.image}</p>
        <div className="flex flex-wrap items-start gap-3">
          {image ? (
            <img src={image} alt="" className="h-20 w-20 rounded-xl object-cover ring-1 ring-slate-200" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
              <Package className="h-7 w-7" />
            </div>
          )}
          <label className="flex min-h-[5rem] flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-center text-xs text-slate-500 hover:border-emerald-300 hover:bg-emerald-50/40">
            <Upload className="mb-1 h-4 w-4 text-emerald-600" />
            <span className="font-medium text-slate-700">{t.products.imageHint}</span>
            <span>JPG, PNG — Max 2MB</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 2 * 1024 * 1024) return;
                const reader = new FileReader();
                reader.onload = () => setImage(reader.result);
                reader.readAsDataURL(file);
              }}
            />
          </label>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="accent-brand-500" {...register('active')} />
        {t.common.active}
      </label>
    </form>
  );
}

export function ProductFormActions({ initial, loading, onCancel }) {
  return (
    <div className="flex justify-end gap-2">
      {onCancel ? (
        <Button type="button" variant="secondary" onClick={onCancel}>
          {t.common.cancel}
        </Button>
      ) : null}
      <Button type="submit" form={PRODUCT_FORM_ID} disabled={loading}>
        <Save className="h-4 w-4" />
        {initial ? t.common.save : t.products.saveProduct}
      </Button>
    </div>
  );
}
