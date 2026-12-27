import { cn } from '@/lib/utils';
import { t } from '@/config/strings';

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  className,
}) {
  const safeTotal = total || 0;
  const totalPages = Math.max(1, Math.ceil(safeTotal / pageSize) || 1);
  const from = safeTotal === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, safeTotal);

  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 text-center lg:flex-row lg:items-center lg:justify-between lg:text-left',
        className,
      )}
    >
      <p className="text-sm text-slate-600">
        {t.common.showingResults(from, to, safeTotal)}
      </p>
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-slate-800 bg-white px-4 py-2 text-sm font-medium text-slate-900 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
        >
          {t.common.previous}
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-slate-800 bg-white px-4 py-2 text-sm font-medium text-slate-900 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
        >
          {t.common.next}
        </button>
      </div>
    </div>
  );
}
