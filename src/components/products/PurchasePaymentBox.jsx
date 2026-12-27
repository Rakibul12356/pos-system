import { AlertCircle, Banknote } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { cn, formatTaka } from '@/lib/utils';
import { computePurchaseSplit, PURCHASE_METHODS } from './purchasePaymentUtils';

const STATUS_OPTIONS = [
  { value: 'paid', label: 'Full Paid', active: 'border-emerald-500 bg-emerald-50 text-emerald-700' },
  { value: 'partial', label: 'Partial', active: 'border-amber-500 bg-amber-50 text-amber-700' },
  { value: 'due', label: 'Due / Pending', active: 'border-rose-500 bg-rose-50 text-rose-700' },
];

export function PurchasePaymentBox({
  qty,
  unitPrice,
  supplierId,
  suppliers = [],
  status,
  onStatusChange,
  paidAmount,
  onPaidAmountChange,
  method,
  onMethodChange,
  note,
  onNoteChange,
}) {
  const q = Number(qty) || 0;
  const price = Number(unitPrice) || 0;
  const totalPaisa = Math.max(0, Math.round(q * price * 100));
  if (totalPaisa <= 0) return null;

  const { due } = computePurchaseSplit(totalPaisa, status, paidAmount);
  const selectedSupplier = suppliers.find((s) => s.id === supplierId);

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
            <Banknote className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">Purchase Payment</p>
            <p className="text-xs text-slate-500">
              {q} × {formatTaka(Math.round(price * 100))}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
            Total Purchase
          </p>
          <p className="text-lg font-extrabold text-slate-900">{formatTaka(totalPaisa)}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onStatusChange(opt.value)}
            className={cn(
              'rounded-xl border px-3 py-2 text-xs font-bold transition',
              status === opt.value
                ? opt.active
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {status === 'partial' ? (
          <div>
            <Input
              label="Paid Amount (৳) *"
              type="number"
              min="0"
              step="0.01"
              value={paidAmount}
              onChange={(e) => onPaidAmountChange(e.target.value)}
              required
            />
            <p className="mt-1 text-xs font-semibold text-rose-600">
              Remaining Due: {formatTaka(due)}
            </p>
          </div>
        ) : null}

        {status !== 'due' ? (
          <Select
            label="Payment Method"
            value={method}
            onChange={(e) => onMethodChange(e.target.value)}
          >
            {PURCHASE_METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </Select>
        ) : null}

        {onNoteChange ? (
          <Input
            label="Purchase Note"
            value={note}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder="Optional bill / memo no."
          />
        ) : null}
      </div>

      {due > 0 && !supplierId ? (
        <div className="flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Please select a supplier above to record this due amount.</span>
        </div>
      ) : selectedSupplier ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
          <span className="text-slate-600">
            <span className="font-semibold text-slate-800">{selectedSupplier.name}</span> current due:{' '}
            <span className="font-bold text-amber-600">
              {formatTaka(selectedSupplier.payable_balance || 0)}
            </span>
          </span>
          {due > 0 ? (
            <span className="font-bold text-rose-600">
              New total due: {formatTaka((selectedSupplier.payable_balance || 0) + due)}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
