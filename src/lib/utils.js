import { clsx } from 'clsx';
import { format } from 'date-fns';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const TZ = 'Asia/Dhaka';

/** Merge class names. */
export function cn(...inputs) {
  return clsx(inputs);
}

/** Convert ASCII digits to Bengali digits. */
export function toBengaliDigits(value) {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

/**
 * Format integer paisa (1 BDT = 100 paisa) as Taka.
 * @param {number} paisa
 * @param {{ bengali?: boolean, showSymbol?: boolean }} [opts]
 */
export function formatTaka(paisa, opts = {}) {
  const { bengali = false, showSymbol = true } = opts;
  const amount = (Number(paisa || 0) / 100).toFixed(2);
  const [intPart, decPart] = amount.split('.');
  const withComma = Number(intPart).toLocaleString('en-BD');
  let formatted = `${withComma}.${decPart}`;
  if (bengali) formatted = toBengaliDigits(formatted);
  return showSymbol ? `৳${formatted}` : formatted;
}

/** Convert BDT float/string to paisa integer. */
export function toPaisa(bdt) {
  return Math.round(Number(bdt || 0) * 100);
}

/** Convert paisa integer to BDT number. */
export function fromPaisa(paisa) {
  return Number(paisa || 0) / 100;
}

/** Get a Date representing "now" interpreted in Asia/Dhaka wall clock. */
export function nowDhaka() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type)?.value;
  return new Date(
    `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}`,
  );
}

/** Format date/time in Asia/Dhaka. */
export function formatDhaka(date, pattern = 'dd MMM yyyy, hh:mm a') {
  const d = date ? new Date(date) : new Date();
  if (pattern === 'yyyy-MM-dd') {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
  }

  try {
    // Convert Dhaka wall time then format with date-fns local pattern on reconstructed Date
    const iso = new Intl.DateTimeFormat('en-CA', {
      timeZone: TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
      .format(d)
      .replace(', ', 'T');
    return format(new Date(iso), pattern);
  } catch {
    return d.toLocaleString('bn-BD', { timeZone: TZ });
  }
}

/** Today's date string YYYY-MM-DD in Dhaka. */
export function todayDhaka() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/** Debounce helper. */
export function debounce(fn, wait = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

/** Download CSV from rows. */
export function downloadCsv(filename, rows) {
  const csv = rows
    .map((row) =>
      row
        .map((cell) => {
          const val = cell == null ? '' : String(cell);
          return `"${val.replace(/"/g, '""')}"`;
        })
        .join(','),
    )
    .join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Generate simple id. */
export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}
