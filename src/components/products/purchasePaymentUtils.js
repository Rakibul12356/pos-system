import { toPaisa } from '@/lib/utils';

export const PURCHASE_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bkash', label: 'bKash' },
  { value: 'nagad', label: 'Nagad' },
  { value: 'bank', label: 'Bank' },
  { value: 'card', label: 'Card' },
];

export function computePurchaseSplit(totalPaisa, status, paidInput) {
  if (totalPaisa <= 0) return { paid: 0, due: 0 };
  if (status === 'paid') return { paid: totalPaisa, due: 0 };
  if (status === 'due') return { paid: 0, due: totalPaisa };
  const paid = Math.min(totalPaisa, Math.max(0, toPaisa(paidInput)));
  return { paid, due: Math.max(0, totalPaisa - paid) };
}
