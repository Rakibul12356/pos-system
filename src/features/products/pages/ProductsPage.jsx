import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/common/DataTable';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Drawer } from '@/components/ui/Drawer';
import { ProductForm } from '../components/ProductForm';
import {
  useCategories,
  useCreateProduct,
  useProducts,
  useUpdateProduct,
} from '../hooks/useProducts';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatTaka } from '@/lib/utils';
import { t } from '@/config/strings';

export default function ProductsPage() {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('name');
  const [sortDir, setSortDir] = useState('asc');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const debounced = useDebouncedValue(q);

  const filters = { q: debounced, category, page, pageSize: 10, sortBy, sortDir };
  const productsQ = useProducts(filters);
  const categoriesQ = useCategories();
  const createMut = useCreateProduct();
  const updateMut = useUpdateProduct();

  const columns = useMemo(
    () => [
      { accessorKey: 'name', header: t.common.name },
      { accessorKey: 'category_name', header: t.common.category, enableSorting: false },
      { accessorKey: 'brand', header: t.common.brand },
      {
        accessorKey: 'sale_price',
        header: t.common.salePrice,
        cell: ({ getValue }) => formatTaka(getValue()),
      },
      {
        accessorKey: 'stock',
        header: t.common.stock,
        cell: ({ row }) => (
          <span className={row.original.stock <= row.original.min_stock ? 'text-amber-600' : ''}>
            {row.original.stock} {row.original.unit}
          </span>
        ),
      },
      {
        accessorKey: 'active',
        header: t.common.status,
        cell: ({ getValue }) => (
          <Badge tone={getValue() ? 'green' : 'slate'}>
            {getValue() ? t.common.active : t.common.inactive}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: t.common.actions,
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            variant="ghost"
            className="px-2"
            onClick={() => {
              setEditing(row.original);
              setDrawerOpen(true);
            }}
          >
            {t.common.edit}
          </Button>
        ),
      },
    ],
    [],
  );

  const totalPages = Math.ceil((productsQ.data?.total || 0) / 10) || 1;

  return (
    <div>
      <PageHeader
        title={t.products.title}
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setDrawerOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            {t.products.add}
          </Button>
        }
      />

      <div className="mb-3 grid gap-2 sm:grid-cols-3">
        <Input
          placeholder={t.common.search}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <Select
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
        </Select>
      </div>

      <DataTable
        columns={columns}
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
      />

      <div className="mt-3 flex items-center justify-end gap-2">
        <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          ‹
        </Button>
        <span className="text-sm">
          {page} / {totalPages}
        </span>
        <Button
          variant="secondary"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          ›
        </Button>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? t.products.edit : t.products.add}
      >
        <ProductForm
          initial={editing}
          categories={categoriesQ.data}
          loading={createMut.isPending || updateMut.isPending}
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
      </Drawer>
    </div>
  );
}
