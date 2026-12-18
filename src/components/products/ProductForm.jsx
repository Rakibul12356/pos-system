import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Barcode,
  CheckCircle2,
  Eye,
  Package,
  Save,
  ScanLine,
  Upload,
} from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { t } from '@/config/strings';
import { fromPaisa } from '@/lib/utils';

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
  brand: z.string().optional(),
  unit: z.string().min(1, t.common.required),
  cost_price: num(0),
  sale_price: num(0),
  min_stock: num(0),
  stock: num(0).optional(),
  supplier_id: z.string().optional(),
  active: z.boolean().default(true),
});

function BarcodePreview({ value }) {
  const code = value || '0000000000000';
  const bars = code.split('').flatMap((digit, i) => {
    const n = Number(digit) || 0;
    return [2 + (n % 3), 1 + ((n + i) % 2), 1 + (n % 2)];
  });

  return (
    <div className="flex h-full flex-col items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
        <Eye className="h-3.5 w-3.5" />
        {t.products.barcodePreview}
      </div>
      <div className="flex h-16 items-end gap-px rounded bg-white px-3 py-2 shadow-sm">
        {bars.map((w, i) => (
          <span
            key={i}
            className="bg-slate-900"
            style={{ width: w, height: `${70 + (i % 5) * 6}%` }}
          />
        ))}
      </div>
      <p className="mt-2 font-mono text-sm font-semibold tracking-wider text-slate-700">
        {code}
      </p>
    </div>
  );
}

export function ProductForm({ initial, categories, suppliers, onSubmit, onCancel, loading }) {
  const [barcode, setBarcode] = useState(initial?.barcodes?.[0] || '');
  const [image, setImage] = useState(initial?.image || null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      name: '',
      category_id: categories?.[0]?.id || '',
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

  const generateBarcode = () => {
    const generated = `890${Date.now().toString().slice(-10)}`;
    setBarcode(generated);
  };

  const submit = (values) => {
    onSubmit({
      ...values,
      cost_price: Math.round(values.cost_price * 100),
      sale_price: Math.round(values.sale_price * 100),
      barcodes: barcode.trim() ? [barcode.trim()] : [],
      image,
      supplier_id: values.supplier_id || null,
    });
  };

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit(submit)}>
      <div className="grid gap-3 lg:grid-cols-2">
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
          {barcode.trim() ? (
            <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-emerald-100/80 px-3 py-2 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {t.products.barcodeReady}
            </p>
          ) : null}
        </div>
        <BarcodePreview value={barcode.trim()} />
      </div>

      <button
        type="button"
        onClick={generateBarcode}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-300 bg-white py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
      >
        <Barcode className="h-4 w-4" />
        {t.products.generateBarcode}
      </button>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label={`${t.common.name} *`}
          error={errors.name?.message}
          {...register('name')}
        />
        <Select label={`${t.common.category} *`} {...register('category_id')}>
          {(categories || []).map((c) => (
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
        <Select label={t.inventory.supplier} {...register('supplier_id')}>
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
            <Input
              label={t.common.stock}
              type="number"
              error={errors.stock?.message}
              {...register('stock')}
            />
          )}
          <Input
            label={t.products.minStock}
            type="number"
            error={errors.min_stock?.message}
            {...register('min_stock')}
          />
        </div>
      </div>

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

      <div className="sticky bottom-0 -mx-5 -mb-4 mt-1 flex justify-end gap-2 border-t border-slate-200 bg-white px-5 py-3">
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel}>
            {t.common.cancel}
          </Button>
        ) : null}
        <Button type="submit" disabled={loading}>
          <Save className="h-4 w-4" />
          {initial ? t.common.save : t.products.saveProduct}
        </Button>
      </div>
    </form>
  );
}
