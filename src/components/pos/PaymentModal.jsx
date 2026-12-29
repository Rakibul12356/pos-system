import { useEffect, useMemo, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useCartStore } from '@/store/cartStore';
import { formatTaka, fromPaisa, toPaisa } from '@/lib/utils';
import { t } from '@/config/strings';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/axios';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

const METHODS = [
  { id: 'cash', label: t.pos.cash },
  { id: 'bkash', label: t.pos.bkash },
  { id: 'nagad', label: t.pos.nagad },
  { id: 'card', label: t.pos.card },
  { id: 'due', label: t.pos.duePay },
];

export function PaymentModal({
  open,
  onClose,
  onConfirm,
  total,
  loading,
  bengali,
  initialMethod = 'cash',
}) {
  const customer = useCartStore((s) => s.customer);
  const setCustomer = useCartStore((s) => s.setCustomer);
  const [method, setMethod] = useState('cash');
  const [splitMode, setSplitMode] = useState(false);
  const [received, setReceived] = useState(fromPaisa(total));
  const [splitA, setSplitA] = useState({ method: 'cash', amount: fromPaisa(total) });
  const [splitB, setSplitB] = useState({ method: 'bkash', amount: 0 });
  const [cusQ, setCusQ] = useState('');
  const debounced = useDebouncedValue(cusQ, 250);

  useEffect(() => {
    if (open) {
      setReceived(fromPaisa(total));
      setSplitA({ method: 'cash', amount: fromPaisa(total) });
      setSplitB({ method: 'bkash', amount: 0 });
      setMethod(initialMethod || 'cash');
      setSplitMode(false);
      setCusQ('');
    }
  }, [open, total, initialMethod]);

  const customersQuery = useQuery({
    queryKey: ['customers', 'pos', debounced],
    queryFn: async () => {
      const { data } = await api.get('/customers', { params: { q: debounced } });
      return data;
    },
    enabled: open,
  });

  const change = useMemo(() => {
    if (method === 'due' || splitMode) return 0;
    return Math.max(0, toPaisa(received) - total);
  }, [received, total, method, splitMode]);

  const needsCustomer =
    method === 'due' ||
    (!splitMode && toPaisa(received) < total) ||
    (splitMode &&
      (splitA.method === 'due' ||
        splitB.method === 'due' ||
        toPaisa(splitA.amount) + toPaisa(splitB.amount) < total));

  const submit = () => {
    if (needsCustomer && !customer) {
      return;
    }

    let payments;
    let paid_amount = 0;
    let due_amount = 0;

    if (splitMode) {
      const amtA = Math.min(total, Math.max(0, toPaisa(splitA.amount)));
      const amtB = Math.min(Math.max(0, total - amtA), Math.max(0, toPaisa(splitB.amount)));
      payments = [
        { method: splitA.method, amount: amtA },
        { method: splitB.method, amount: amtB },
      ];
      paid_amount = payments.filter((p) => p.method !== 'due').reduce((s, p) => s + p.amount, 0);
      due_amount = payments.filter((p) => p.method === 'due').reduce((s, p) => s + p.amount, 0);
      const gap = total - paid_amount - due_amount;
      if (gap > 0) due_amount += gap;
    } else if (method === 'due') {
      payments = [{ method: 'due', amount: 0 }];
      paid_amount = 0;
      due_amount = total;
    } else {
      const amt = Math.min(toPaisa(received), total);
      payments = [{ method, amount: amt }];
      paid_amount = amt;
      due_amount = Math.max(0, total - amt);
    }

    onConfirm({
      payments,
      paid_amount,
      due_amount,
      customer_id: customer?.id || null,
      customer_name: customer?.name || null,
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={t.pos.pay} wide>
      <div className="space-y-4">
        <p className="text-2xl font-bold text-brand-700 dark:text-brand-300">
          {formatTaka(total, { bengali })}
        </p>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={splitMode} onChange={(e) => setSplitMode(e.target.checked)} />
          {t.pos.split}
        </label>

        {!splitMode ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {METHODS.map((m) => (
              <button
                key={m.id}
                type="button"
                className={
                  method === m.id
                    ? 'btn-primary'
                    : 'btn-secondary'
                }
                onClick={() => setMethod(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Select
                label="Payment 1"
                value={splitA.method}
                onChange={(e) => setSplitA((s) => ({ ...s, method: e.target.value }))}
              >
                {METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </Select>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={splitA.amount}
                onChange={(e) => {
                  const val = e.target.value;
                  const aPaisa = Math.max(0, toPaisa(val));
                  const remPaisa = Math.max(0, total - aPaisa);
                  setSplitA((s) => ({ ...s, amount: val }));
                  setSplitB((s) => ({ ...s, amount: remPaisa > 0 ? fromPaisa(remPaisa) : 0 }));
                }}
              />
            </div>
            <div className="space-y-2">
              <Select
                label="Payment 2"
                value={splitB.method}
                onChange={(e) => setSplitB((s) => ({ ...s, method: e.target.value }))}
              >
                {METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </Select>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={splitB.amount}
                onChange={(e) => {
                  const val = e.target.value;
                  const bPaisa = Math.max(0, toPaisa(val));
                  const remPaisa = Math.max(0, total - bPaisa);
                  setSplitB((s) => ({ ...s, amount: val }));
                  setSplitA((s) => ({ ...s, amount: remPaisa > 0 ? fromPaisa(remPaisa) : 0 }));
                }}
              />
            </div>
          </div>
        )}

        {!splitMode && method !== 'due' ? (
          <div>
            <Input
              label={t.pos.amountReceived}
              type="number"
              value={received}
              onChange={(e) => setReceived(e.target.value)}
            />
            <p className="mt-1 text-sm text-slate-500">
              {t.pos.change}: {formatTaka(change, { bengali })}
            </p>
          </div>
        ) : null}

        <div>
          <Input
            label={t.pos.customer}
            placeholder={t.pos.selectCustomer}
            value={cusQ}
            onChange={(e) => setCusQ(e.target.value)}
          />
          {needsCustomer && !customer ? (
            <p className="mt-1 text-xs text-rose-600">{t.pos.customerRequired}</p>
          ) : null}
          {customer ? (
            <div className="mt-2 flex items-center justify-between rounded-lg bg-brand-50 px-3 py-2 text-sm dark:bg-brand-950/40">
              <span>
                {customer.code ? `${customer.code} · ` : ''}
                {customer.name} · {customer.mobile}
              </span>
              <button type="button" className="text-xs underline" onClick={() => setCustomer(null)}>
                {t.common.clear}
              </button>
            </div>
          ) : (
            <ul className="mt-2 max-h-36 overflow-auto rounded-lg border border-slate-200 dark:border-slate-800">
              {(customersQuery.data || []).slice(0, 6).map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                    onClick={() => {
                      setCustomer(c);
                      setCusQ(c.mobile);
                    }}
                  >
                    <span>
                      {c.code ? (
                        <span className="mr-1.5 font-mono text-xs font-semibold text-slate-500">
                          {c.code}
                        </span>
                      ) : null}
                      {c.name} · {c.mobile}
                    </span>
                    <span className="text-xs text-slate-500">{formatTaka(c.due_balance, { bengali })}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button
            disabled={loading || (needsCustomer && !customer)}
            onClick={submit}
          >
            {t.pos.completeSale}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
