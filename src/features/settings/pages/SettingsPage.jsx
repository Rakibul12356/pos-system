import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { DataTable } from '@/components/common/DataTable';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import api from '@/lib/axios';
import { t } from '@/config/strings';
import { toast } from 'sonner';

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

  const settingsQ = useQuery({
    queryKey: ['settings'],
    queryFn: async () => (await api.get('/settings')).data,
  });

  const usersQ = useQuery({
    queryKey: ['users'],
    queryFn: async () => (await api.get('/users')).data,
  });

  useEffect(() => {
    if (settingsQ.data) setForm(settingsQ.data);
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
        <Button onClick={() => saveSettings.mutate(form)} disabled={saveSettings.isPending}>
          {t.common.save}
        </Button>
      </section>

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
            <option value="manager">{t.roles.manager}</option>
            <option value="cashier">{t.roles.cashier}</option>
          </Select>
          <Button type="submit">{t.common.save}</Button>
        </form>
      </Modal>
    </div>
  );
}
