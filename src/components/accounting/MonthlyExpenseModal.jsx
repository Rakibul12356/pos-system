import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { t } from '@/config/strings';
import { fromPaisa, toPaisa } from '@/lib/utils';
import { toast } from 'react-toastify';
import { PAYMENT_METHODS, PRESET_CATEGORIES } from './expenseConstants';

function buildInitialForm(editing) {
  if (!editing) {
    return {
      title: '',
      categoryChoice: 'Rent',
      customCategory: '',
      amount: '',
      due_day: '5',
      method: 'cash',
      reference: '',
      note: '',
      active: true,
    };
  }
  const isPreset = PRESET_CATEGORIES.includes(editing.category);
  return {
    title: editing.title || '',
    categoryChoice: isPreset ? editing.category : '__custom__',
    customCategory: isPreset ? '' : editing.category || '',
    amount: String(fromPaisa(editing.amount)),
    due_day: String(editing.due_day || 1),
    method: editing.method || 'cash',
    reference: editing.reference || '',
    note: editing.note || '',
    active: editing.active !== false,
  };
}

export function MonthlyExpenseModal({ open, onClose, editing, onSave, isPending }) {
  const [form, setForm] = useState(() => buildInitialForm(editing));

  useEffect(() => {
    if (open) setForm(buildInitialForm(editing));
  }, [open, editing]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const category =
      form.categoryChoice === '__custom__'
        ? form.customCategory.trim()
        : form.categoryChoice.trim();
    const title = form.title.trim() || category;
    const amount = toPaisa(form.amount);
    const dueDayNum = Math.min(31, Math.max(1, Math.round(Number(form.due_day) || 1)));

    if (!title || !category || amount <= 0) {
      toast.error(t.common.required);
      return;
    }

    onSave({
      title,
      category,
      amount,
      due_day: dueDayNum,
      method: form.method || 'cash',
      reference: form.reference.trim(),
      note: form.note.trim(),
      active: form.active,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Monthly Expense' : t.accounting.addMonthlyExpense}
      subtitle="Save recurring bills like rent, electricity, internet, or salary for quick monthly entry."
    >
      <form className="space-y-3" onSubmit={handleSubmit}>
        <Input
          label="Expense Name *"
          value={form.title}
          onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
          placeholder="e.g. Shop Monthly Rent, DESCO Electricity Bill"
          required
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label={`${t.accounting.category} *`}
            value={form.categoryChoice}
            onChange={(e) => setForm((s) => ({ ...s, categoryChoice: e.target.value }))}
          >
            {PRESET_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value="__custom__">Custom category…</option>
          </Select>

          <Input
            label="Due Day of Month (1–31) *"
            type="number"
            min="1"
            max="31"
            value={form.due_day}
            onChange={(e) => setForm((s) => ({ ...s, due_day: e.target.value }))}
            required
          />
        </div>

        {form.categoryChoice === '__custom__' ? (
          <Input
            label="Custom category name *"
            value={form.customCategory}
            onChange={(e) => setForm((s) => ({ ...s, customCategory: e.target.value }))}
            placeholder="e.g. Internet, Security"
            required
          />
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label={`Default ${t.accounting.amount} (৳) *`}
            type="number"
            min="0.01"
            step="0.01"
            value={form.amount}
            onChange={(e) => setForm((s) => ({ ...s, amount: e.target.value }))}
            required
          />
          <Select
            label={t.pos.paymentMethod}
            value={form.method}
            onChange={(e) => setForm((s) => ({ ...s, method: e.target.value }))}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Reference / Account No."
            value={form.reference}
            onChange={(e) => setForm((s) => ({ ...s, reference: e.target.value }))}
            placeholder="Optional meter / account ID"
          />
          <Input
            label={t.common.notes}
            value={form.note}
            onChange={(e) => setForm((s) => ({ ...s, note: e.target.value }))}
            placeholder="Optional description"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            checked={form.active}
            onChange={(e) => setForm((s) => ({ ...s, active: e.target.checked }))}
          />
          Active monthly reminder (track paid/pending status each month)
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" disabled={isPending}>
            {t.common.save}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
