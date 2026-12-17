import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, X } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { t } from '@/config/strings';
import { fromPaisa } from '@/lib/utils';

const schema = z.object({
  name: z.string().min(1),
  category_id: z.string().min(1),
  brand: z.string().optional(),
  unit: z.string().min(1),
  cost_price: z.coerce.number().min(0),
  sale_price: z.coerce.number().min(0),
  min_stock: z.coerce.number().min(0),
  stock: z.coerce.number().min(0).optional(),
  active: z.boolean(),
});

export function ProductForm({ initial, categories, onSubmit, loading }) {
  const [barcodes, setBarcodes] = useState(initial?.barcodes || ['']);
  const [image, setImage] = useState(initial?.image || null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      category_id: categories?.[0]?.id || '',
      brand: '',
      unit: 'pc',
      cost_price: 0,
      sale_price: 0,
      min_stock: 5,
      stock: 0,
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
        active: initial.active,
      });
      setBarcodes(initial.barcodes?.length ? initial.barcodes : ['']);
      setImage(initial.image || null);
    }
  }, [initial, reset]);

  const submit = (values) => {
    onSubmit({
      ...values,
      cost_price: Math.round(values.cost_price * 100),
      sale_price: Math.round(values.sale_price * 100),
      barcodes: barcodes.map((b) => b.trim()).filter(Boolean),
      image,
    });
  };

  return (
    <form className="space-y-3" onSubmit={handleSubmit(submit)}>
      <Input label={t.common.name} error={errors.name?.message} {...register('name')} />
      <Select label={t.common.category} {...register('category_id')}>
        {(categories || []).map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
      <div className="grid grid-cols-2 gap-2">
        <Input label={t.common.brand} {...register('brand')} />
        <Input label={t.common.unit} {...register('unit')} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Input
          label={t.common.cost}
          type="number"
          step="0.01"
          error={errors.cost_price?.message}
          {...register('cost_price')}
        />
        <Input
          label={t.common.salePrice}
          type="number"
          step="0.01"
          error={errors.sale_price?.message}
          {...register('sale_price')}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Input label={t.common.minStock} type="number" {...register('min_stock')} />
        {!initial ? (
          <Input label={t.common.stock} type="number" {...register('stock')} />
        ) : (
          <div />
        )}
      </div>

      <div>
        <p className="label">{t.products.barcodes}</p>
        <div className="space-y-2">
          {barcodes.map((bc, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                className="input"
                value={bc}
                onChange={(e) => {
                  const next = [...barcodes];
                  next[idx] = e.target.value;
                  setBarcodes(next);
                }}
              />
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setBarcodes(barcodes.filter((_, i) => i !== idx))}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
          <Button
            type="button"
            variant="secondary"
            onClick={() => setBarcodes([...barcodes, ''])}
          >
            <Plus className="h-4 w-4" />
            {t.products.addBarcode}
          </Button>
        </div>
      </div>

      <div>
        <p className="label">{t.products.image}</p>
        <input
          type="file"
          accept="image/*"
          className="block w-full text-sm"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => setImage(reader.result);
            reader.readAsDataURL(file);
          }}
        />
        {image ? (
          <img src={image} alt="" className="mt-2 h-24 w-24 rounded-lg object-cover" />
        ) : null}
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" {...register('active')} />
        {t.common.active}
      </label>

      <Button type="submit" className="w-full" disabled={loading}>
        {t.common.save}
      </Button>
    </form>
  );
}
