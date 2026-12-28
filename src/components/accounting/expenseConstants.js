export const PRESET_CATEGORIES = [
  'Rent',
  'Electricity',
  'Transport',
  'Salary',
  'Utilities',
  'Maintenance',
  'Supplies',
  'Marketing',
  'Packaging',
  'Other',
];

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bkash', label: 'bKash' },
  { value: 'nagad', label: 'Nagad' },
  { value: 'card', label: 'Card' },
  { value: 'bank', label: 'Bank' },
];

const CATEGORY_TONES = ['green', 'blue', 'amber', 'slate', 'red'];

export function categoryTone(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash += name.charCodeAt(i);
  return CATEGORY_TONES[hash % CATEGORY_TONES.length];
}

export function paymentMethodLabel(value) {
  return PAYMENT_METHODS.find((m) => m.value === value)?.label || value || 'Cash';
}

export function ordinalDay(day) {
  const n = Math.min(31, Math.max(1, Number(day) || 1));
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  const mod10 = n % 10;
  if (mod10 === 1) return `${n}st`;
  if (mod10 === 2) return `${n}nd`;
  if (mod10 === 3) return `${n}rd`;
  return `${n}th`;
}

export function formatMonthLabel(monthStr) {
  if (!/^\d{4}-\d{2}$/.test(String(monthStr || ''))) return monthStr || '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${monthStr}-01T00:00:00Z`));
}

export function defaultDateForMonth(monthStr, dueDay = 1, todayStr) {
  if (!/^\d{4}-\d{2}$/.test(String(monthStr || ''))) return todayStr;
  if (todayStr && monthStr === todayStr.slice(0, 7)) return todayStr;
  const [y, m] = monthStr.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const clamped = Math.min(lastDay, Math.max(1, Number(dueDay) || 1));
  return `${monthStr}-${String(clamped).padStart(2, '0')}`;
}
