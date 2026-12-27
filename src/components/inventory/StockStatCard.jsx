import { cn } from '@/lib/utils';

const tones = {
  green: {
    card: 'border-emerald-100 bg-emerald-50/70',
    icon: 'bg-emerald-100 text-emerald-700',
    bar: 'bg-emerald-500',
    pill: 'bg-emerald-100 text-emerald-700',
  },
  blue: {
    card: 'border-sky-100 bg-sky-50/70',
    icon: 'bg-sky-100 text-sky-700',
    bar: 'bg-sky-500',
    pill: 'bg-emerald-100 text-emerald-700',
  },
  amber: {
    card: 'border-amber-100 bg-amber-50/70',
    icon: 'bg-amber-100 text-amber-700',
    bar: 'bg-amber-500',
    pill: 'bg-amber-100 text-amber-700',
  },
  rose: {
    card: 'border-rose-100 bg-rose-50/70',
    icon: 'bg-rose-100 text-rose-700',
    bar: 'bg-rose-500',
    pill: 'bg-rose-100 text-rose-700',
  },
};

export function StockStatCard({ label, value, percent, icon: Icon, tone = 'green' }) {
  const c = tones[tone];

  return (
    <div className={cn('rounded-2xl border p-4 shadow-sm', c.card)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={cn('rounded-full p-2.5', c.icon)}>
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
          </div>
        </div>
        {typeof percent === 'number' ? (
          <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold', c.pill)}>
            {percent.toFixed(1)}%
          </span>
        ) : null}
      </div>
      {typeof percent === 'number' ? (
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/80">
          <div
            className={cn('h-full rounded-full transition-all', c.bar)}
            style={{ width: `${Math.min(100, Math.max(percent, 2))}%` }}
          />
        </div>
      ) : (
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/80">
          <div className={cn('h-full w-full rounded-full', c.bar)} />
        </div>
      )}
    </div>
  );
}
