import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { DataTable } from '@/components/common/DataTable';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from '@/hooks/products/useProducts';
import api from '@/lib/axios';
import { cn, fromPaisa, toPaisa } from '@/lib/utils';
import { t } from '@/config/strings';
import { toast } from 'react-toastify';

export default function SettingsPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState(null);
  const [userOpen, setUserOpen] = useState(false);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'cashier',
  });
  const [selectedCatId, setSelectedCatId] = useState('');
  const [catOpen, setCatOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', parent_id: '' });

  const settingsQ = useQuery({
    queryKey: ['settings'],
    queryFn: async () => (await api.get('/settings')).data,
  });

  const usersQ = useQuery({
    queryKey: ['users'],
    queryFn: async () => (await api.get('/users')).data,
  });
  const categoriesQ = useCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const mainCategories = useMemo(
    () => (categoriesQ.data || []).filter((c) => !c.parent_id),
    [categoriesQ.data],
  );

  const activeCategoryId = mainCategories.some((c) => c.id === selectedCatId)
    ? selectedCatId
    : mainCategories[0]?.id || '';

  const activeCategory = mainCategories.find((c) => c.id === activeCategoryId) || null;

  const subCategories = useMemo(
    () => (categoriesQ.data || []).filter((c) => c.parent_id === activeCategoryId),
    [categoriesQ.data, activeCategoryId],
  );

  const openCategoryModal = ({ edit = null, parentId = '' } = {}) => {
    setEditingCat(edit);
    setCatForm({
      name: edit?.name || '',
      parent_id: edit ? edit.parent_id || '' : parentId,
    });
    setCatOpen(true);
  };

  const modalParentName = catForm.parent_id
    ? mainCategories.find((c) => c.id === catForm.parent_id)?.name
    : null;

  useEffect(() => {
    if (settingsQ.data) {
      setForm({
        ...settingsQ.data,
        daily_target_taka: fromPaisa(settingsQ.data.daily_target ?? 250000),
        weekly_target_taka: fromPaisa(settingsQ.data.weekly_target ?? 2100000),
      });
    }
  }, [settingsQ.data]);

  const saveSettings = useMutation({
    mutationFn: async (payload) => (await api.put('/settings', payload)).data,
    onSuccess: () => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: ['settings'] });
    },
  });

  const createUser = useMutation({
    mutationFn: async (payload) => (await api.post('/users', payload)).data,
    onSuccess: () => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: ['users'] });
      setUserOpen(false);
    },
  });

  const updateUser = useMutation({
    mutationFn: async ({ id, payload }) => (await api.put(`/users/${id}`, payload)).data,
    onSuccess: () => {
      toast.success(t.common.success);
      qc.invalidateQueries({ queryKey: ['users'] });
    },
  });

  const userColumns = [
    { accessorKey: 'name', header: t.common.name },
    { accessorKey: 'email', header: t.auth.email },
    {
      accessorKey: 'role',
      header: t.settings.role,
      cell: ({ getValue }) => t.roles[getValue()] || getValue(),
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
      cell: ({ row }) => (
        <Button
          variant="ghost"
          className="px-2"
          onClick={() =>
            updateUser.mutate({
              id: row.original.id,
              payload: { active: !row.original.active },
            })
          }
        >
          {row.original.active ? t.settings.disable : t.common.active}
        </Button>
      ),
    },
  ];

  if (!form) return null;

  return (
    <div className="space-y-8">
      <PageHeader title={t.settings.title} />

      <section className="card max-w-xl space-y-3 p-4">
        <h2 className="font-semibold">{t.settings.shopInfo}</h2>
        <Input
          label={t.settings.shopName}
          value={form.shop_name}
          onChange={(e) => setForm((s) => ({ ...s, shop_name: e.target.value }))}
        />
        <Input
          label={t.settings.address}
          value={form.address}
          onChange={(e) => setForm((s) => ({ ...s, address: e.target.value }))}
        />
        <Input
          label={t.settings.phone}
          value={form.phone}
          onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))}
        />
        <Input
          label={t.settings.vatPercent}
          type="number"
          value={form.vat_percent}
          onChange={(e) => setForm((s) => ({ ...s, vat_percent: Number(e.target.value) }))}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Daily Sales Target (৳)"
            type="number"
            min="0"
            step="0.01"
            value={form.daily_target_taka}
            onChange={(e) => setForm((s) => ({ ...s, daily_target_taka: e.target.value }))}
          />
          <Input
            label="Weekly Sales Target (৳)"
            type="number"
            min="0"
            step="0.01"
            value={form.weekly_target_taka}
            onChange={(e) => setForm((s) => ({ ...s, weekly_target_taka: e.target.value }))}
          />
        </div>
        <Input
          label={t.settings.receiptFooter}
          value={form.receipt_footer}
          onChange={(e) => setForm((s) => ({ ...s, receipt_footer: e.target.value }))}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={!!form.bengali_digits}
            onChange={(e) => setForm((s) => ({ ...s, bengali_digits: e.target.checked }))}
          />
          {t.settings.bengaliDigits}
        </label>
        <Button
          onClick={() => {
            const { daily_target_taka, weekly_target_taka, ...rest } = form;
            saveSettings.mutate({
              ...rest,
              daily_target: toPaisa(daily_target_taka),
              weekly_target: toPaisa(weekly_target_taka),
            });
          }}
          disabled={saveSettings.isPending}
        >
          {t.common.save}
        </Button>
      </section>

      <div className="space-y-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 sm:pb-4">
            <h2 className="whitespace-nowrap text-base font-bold text-slate-900 sm:text-lg">
              {t.common.category}
            </h2>
            <Button
              className="shrink-0 whitespace-nowrap px-3 py-2 text-xs sm:px-4 sm:py-2.5 sm:text-sm"
              onClick={() => openCategoryModal()}
            >
              <Plus className="h-4 w-4 shrink-0" />
              Add Category
            </Button>
          </div>
          {mainCategories.length ? (
            <div className="flex flex-wrap gap-2 sm:gap-2.5">
              {mainCategories.map((cat) => {
                const isSelected = activeCategoryId === cat.id;
                return (
                  <div
                    key={cat.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedCatId(cat.id)}
                    onDoubleClick={() => openCategoryModal({ edit: cat })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedCatId(cat.id);
                      }
                    }}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition sm:gap-2 sm:px-3.5 sm:py-2 sm:text-sm',
                      isSelected
                        ? 'border border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-500/20'
                        : 'border border-transparent bg-brand-50 text-brand-600 hover:border-brand-200 hover:bg-brand-100/70',
                    )}
                  >
                    <span>{cat.name}</span>
                    <button
                      type="button"
                      className="rounded p-0.5 text-brand-600 transition hover:bg-brand-100 hover:text-rose-600"
                      aria-label={`${t.common.delete} ${cat.name}`}
                      disabled={deleteCategory.isPending}
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCategory.mutate(cat.id);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No categories yet.</p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 sm:pb-4">
            <div className="min-w-0">
              <h2 className="whitespace-nowrap text-base font-bold text-slate-900 sm:text-lg">
                Sub-category
              </h2>
              {activeCategory ? (
                <p className="truncate text-xs font-medium text-brand-600">{activeCategory.name}</p>
              ) : null}
            </div>
            <Button
              className="shrink-0 whitespace-nowrap px-3 py-2 text-xs sm:px-4 sm:py-2.5 sm:text-sm"
              disabled={!activeCategoryId}
              onClick={() => openCategoryModal({ parentId: activeCategoryId })}
            >
              <Plus className="h-4 w-4 shrink-0" />
              Add Sub-category
            </Button>
          </div>
          {subCategories.length ? (
            <div className="flex flex-wrap gap-2 sm:gap-2.5">
              {subCategories.map((sub) => (
                <div
                  key={sub.id}
                  onDoubleClick={() => openCategoryModal({ edit: sub })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-transparent bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-600 transition hover:border-brand-200 sm:gap-2 sm:px-3.5 sm:py-2 sm:text-sm"
                >
                  <span>{sub.name}</span>
                  <button
                    type="button"
                    className="rounded p-0.5 text-brand-600 transition hover:bg-brand-100 hover:text-rose-600"
                    aria-label={`${t.common.delete} ${sub.name}`}
                    disabled={deleteCategory.isPending}
                    onClick={() => deleteCategory.mutate(sub.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No sub-categories yet.</p>
          )}
        </section>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">{t.settings.users}</h2>
          <Button onClick={() => setUserOpen(true)}>{t.settings.addUser}</Button>
        </div>
        <DataTable
          columns={userColumns}
          data={usersQ.data || []}
          isLoading={usersQ.isLoading}
          isError={usersQ.isError}
          onRetry={usersQ.refetch}
        />
      </section>

      <Modal
        open={catOpen}
        onClose={() => setCatOpen(false)}
        title={
          editingCat
            ? t.settings.editCategory
            : catForm.parent_id
              ? t.settings.addSubcategory
              : t.settings.addCategory
        }
        subtitle={modalParentName ? `${t.common.category}: ${modalParentName}` : undefined}
      >
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const payload = {
              name: catForm.name.trim(),
              parent_id: catForm.parent_id || null,
            };
            if (!payload.name) return;
            if (editingCat) {
              updateCategory.mutate(
                { id: editingCat.id, payload },
                { onSuccess: () => setCatOpen(false) },
              );
            } else {
              createCategory.mutate(payload, {
                onSuccess: (created) => {
                  setCatOpen(false);
                  if (!payload.parent_id && created?.id) {
                    setSelectedCatId(created.id);
                  }
                },
              });
            }
          }}
        >
          <Input
            label={`${t.common.name} *`}
            value={catForm.name}
            onChange={(e) => setCatForm((s) => ({ ...s, name: e.target.value }))}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCatOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button
              type="submit"
              disabled={createCategory.isPending || updateCategory.isPending}
            >
              {t.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={userOpen} onClose={() => setUserOpen(false)} title={t.settings.addUser}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createUser.mutate(userForm);
          }}
        >
          <Input
            label={t.common.name}
            value={userForm.name}
            onChange={(e) => setUserForm((s) => ({ ...s, name: e.target.value }))}
            required
          />
          <Input
            label={t.auth.email}
            type="email"
            value={userForm.email}
            onChange={(e) => setUserForm((s) => ({ ...s, email: e.target.value }))}
            required
          />
          <Input
            label={t.auth.password}
            type="password"
            value={userForm.password}
            onChange={(e) => setUserForm((s) => ({ ...s, password: e.target.value }))}
            required
          />
          <Select
            label={t.settings.role}
            value={userForm.role}
            onChange={(e) => setUserForm((s) => ({ ...s, role: e.target.value }))}
          >
            <option value="admin">{t.roles.admin}</option>
            <option value="cashier">{t.roles.cashier}</option>
          </Select>
          <Button type="submit">{t.common.save}</Button>
        </form>
      </Modal>
    </div>
  );
}
