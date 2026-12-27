import { useEffect, useState } from 'react';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { cn, formatTaka } from '@/lib/utils';
import { t } from '@/config/strings';

function QtyField({ qty, maxStock, onCommit }) {
  const [draft, setDraft] = useState(String(qty));

  useEffect(() => {
    setDraft(String(qty));
  }, [qty]);

  const clamp = (n) => (maxStock != null ? Math.min(n, maxStock) : n);

  const commit = (value = draft) => {
    const n = clamp(Math.max(1, Math.floor(Number(value) || 1)));
    onCommit(n);
    setDraft(String(n));
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      data-keep-focus="true"
      aria-label={t.common.qty}
      className="h-7 w-12 bg-transparent text-center text-sm font-bold outline-none"
      value={draft}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const next = e.target.value.replace(/[^\d]/g, '');
        setDraft(next);
        const n = Math.floor(Number(next));
        if (n >= 1) {
          const clamped = clamp(n);
          onCommit(clamped);
          if (clamped !== n) setDraft(String(clamped));
        }
      }}
      onBlur={() => commit()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
    />
  );
}

const METHODS = [
  { id: 'cash', label: t.pos.cash },
  { id: 'card', label: t.pos.card },
  { id: 'bkash', label: t.pos.bkash },
  { id: 'nagad', label: t.pos.nagad },
  { id: 'due', label: t.pos.duePay },
];

export function CartPanel({ vatPercent, bengali, payMethod, onPayMethodChange }) {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';
  const items = useCartStore((s) => s.items);
  const bumpQty = useCartStore((s) => s.bumpQty);
  const setQty = useCartStore((s) => s.setQty);
  const billDiscount = useCartStore((s) => s.billDiscount);
  const setBillDiscount = useCartStore((s) => s.setBillDiscount);
  const vatEnabled = useCartStore((s) => s.vatEnabled);
  const setVatEnabled = useCartStore((s) => s.setVatEnabled);
  const totals = useCartStore((s) => s.totals);
  const summary = totals(vatPercent);

  if (!items.length) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-brand-500">
          <ShoppingBag className="h-6 w-6" />
        </div>
        <p className="font-semibold text-slate-700">{t.pos.emptyCart}</p>
        <p className="text-sm text-slate-500">Add products to start a sale</p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ul className="no-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto">
        {summary.items.map((item) => (
          <li
            key={item.product_id}
            className="rounded-xl border border-slate-100 bg-slate-50 p-2.5"
          >
            <div className="flex items-start gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-sm font-bold text-emerald-700">
                {item.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatTaka(item.unit_price, { bengali })}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="rounded-md p-1 text-rose-500 hover:bg-rose-50"
                    onClick={() => bumpQty(item.product_id, -item.qty)}
                    aria-label={t.common.delete}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                    <button
                      type="button"
                      className="flex h-7 w-7 items-center justify-center text-slate-600"
                      onClick={() => bumpQty(item.product_id, -1)}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <QtyField
                      qty={item.qty}
                      maxStock={item.max_stock}
                      onCommit={(n) => setQty(item.product_id, n)}
                    />
                    <button
                      type="button"
                      disabled={item.max_stock != null && item.qty >= item.max_stock}
                      className="flex h-7 w-7 items-center justify-center text-slate-600 disabled:cursor-not-allowed disabled:opacity-35"
                      onClick={() => bumpQty(item.product_id, 1)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {formatTaka(item.line_total, { bengali })}
                  </p>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-3 space-y-3 border-t border-slate-200 pt-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-500">
              {t.pos.billDiscount} (%)
            </span>
            <div className="relative">
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                className="input h-9 pr-8"
                data-keep-focus="true"
                placeholder="0"
                value={billDiscount || ''}
                onChange={(e) => setBillDiscount(Number(e.target.value || 0))}
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                %
              </span>
            </div>
          </label>
          <label className="flex h-full items-end">
            <span className="flex h-9 w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm">
              <input
                type="checkbox"
                className="accent-brand-500"
                checked={vatEnabled}
                onChange={(e) => setVatEnabled(e.target.checked)}
              />
              Tax {vatPercent}%
            </span>
          </label>
        </div>

        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-500">
            <span>Subtotal</span>
            <span>{formatTaka(summary.subtotal, { bengali })}</span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>
              Discount{summary.discountPercent ? ` (${summary.discountPercent}%)` : ''}
            </span>
            <span>-{formatTaka(summary.discount, { bengali })}</span>
          </div>
          {isAdmin ? (
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Profit</span>
              <span
                className={cn(
                  'font-semibold',
                  summary.profit > 0
                    ? 'text-emerald-600'
                    : summary.profit === 0
                      ? 'text-amber-600'
                      : 'text-rose-600',
                )}
              >
                {summary.profit > 0
                  ? `+${formatTaka(summary.profit, { bengali })}`
                  : summary.profit === 0
                    ? formatTaka(0, { bengali })
                    : `-${formatTaka(Math.abs(summary.profit), { bengali })} (Loss)`}
              </span>
            </div>
          ) : null}
          {isAdmin && summary.profit < 0 ? (
            <p className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600">
              Discount exceeds profit — selling at a loss!
            </p>
          ) : null}
          <div className="flex justify-between text-slate-500">
            <span>Tax</span>
            <span>{formatTaka(summary.vat, { bengali })}</span>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-brand-500 px-4 py-3 text-white shadow-sm">
          <span className="text-sm font-semibold">Total Amount</span>
          <span className="text-xl font-extrabold">{formatTaka(summary.total, { bengali })}</span>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onPayMethodChange?.(m.id)}
              className={cn(
                'rounded-xl px-1 py-2 text-xs font-bold transition',
                payMethod === m.id
                  ? 'bg-brand-500 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-300',
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
