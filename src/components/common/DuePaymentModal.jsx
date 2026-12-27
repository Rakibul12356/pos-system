import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { PURCHASE_METHODS } from '@/components/products/purchasePaymentUtils';
import { cn, formatTaka, fromPaisa, toPaisa } from '@/lib/utils';
import { t } from '@/config/strings';

export function DuePaymentModal({ open, onClose, title, currentDue = 0, loading, onSubmit }) {
  const [form, setForm] = useState({ amount: '', method: 'cash', note: '' });

  useEffect(() => {
    if (open) {
      setForm({
        amount: currentDue > 0 ? String(fromPaisa(currentDue)) : '',
        method: 'cash',
        note: '',
      });
    }
  }, [open, currentDue]);

  const enteredPaisa = Math.max(0, toPaisa(form.amount));
  const remainingDue = Math.max(0, currentDue - enteredPaisa);

  return (
    <Modal open={open} onClose={onClose} title={title}>
      {open ? (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              amount: enteredPaisa,
              method: form.method,
              note: form.note,
            });
          }}
        >
          <div className="space-y-1.5 rounded-xl bg-amber-50 px-3.5 py-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-medium text-amber-800">Current Total Due</span>
              <span className="font-bold text-amber-700">{formatTaka(currentDue)}</span>
            </div>
            <div className="flex items-center justify-between border-t border-amber-200/70 pt-1.5">
              <span className="font-medium text-slate-700">Remaining Due</span>
              <span
                className={cn(
                  'text-base font-extrabold',
                  remainingDue === 0 ? 'text-emerald-700' : 'text-rose-600',
                )}
              >
                {formatTaka(remainingDue)}
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label={`${t.accounting.amount} (৳) *`}
              type="number"
              min="0.01"
              max={fromPaisa(currentDue)}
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
              {PURCHASE_METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
          </div>

          <Input
            label={t.common.notes}
            value={form.note}
            onChange={(e) => setForm((s) => ({ ...s, note: e.target.value }))}
            placeholder="Optional payment note"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={loading || enteredPaisa <= 0}>
              Confirm Payment
            </Button>
          </div>
        </form>
      ) : null}
    </Modal>
  );
}
