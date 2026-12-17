import { Plus } from 'lucide-react';
import { formatTaka, cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { t } from '@/config/strings';

const TINTS = [
  'from-emerald-100 to-emerald-50',
  'from-amber-100 to-orange-50',
  'from-sky-100 to-cyan-50',
  'from-lime-100 to-green-50',
  'from-rose-100 to-pink-50',
  'from-violet-100 to-fuchsia-50',
];

function tint(id = '') {
  let n = 0;
  for (let i = 0; i < id.length; i += 1) n += id.charCodeAt(i);
  return TINTS[n % TINTS.length];
}

export function ProductGrid({ products, isLoading, onAdd, bengali, cartQtyById = {} }) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-56 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (!products?.length) {
    return <EmptyState title={t.common.empty} description="Try another search or category" />;
  }

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
      {products.map((p) => {
        const inCart = cartQtyById[p.id] || 0;
        return (
          <article
            key={p.id}
            className={cn(
              'group relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md',
              inCart ? 'border-brand-400 ring-2 ring-brand-400/25' : 'border-slate-200',
            )}
          >
            {inCart ? (
              <span className="absolute left-2 top-2 z-10 rounded-full bg-brand-500 px-2 py-0.5 text-[11px] font-bold text-white">
                ×{inCart}
              </span>
            ) : null}

            <div
              className={cn(
                'relative flex h-32 items-center justify-center bg-gradient-to-br',
                tint(p.id),
              )}
            >
              <span className="text-4xl font-extrabold text-slate-700/40">
                {(p.name || '?').charAt(0)}
              </span>
            </div>

            <div className="flex flex-1 flex-col p-3">
              <h3 className="line-clamp-2 text-sm font-bold text-slate-800">{p.name}</h3>
              <p className="mt-1 text-xs text-slate-500">
                {p.brand || 'Local'} · {p.unit}
              </p>

              <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                <p className="text-[15px] font-extrabold text-slate-900">
                  {formatTaka(p.sale_price, { bengali })}
                  <span className="text-xs font-medium text-slate-400">/{p.unit}</span>
                </p>
                <button
                  type="button"
                  onClick={() => onAdd(p)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-sm transition hover:bg-brand-600 active:scale-95"
                  aria-label={`Add ${p.name}`}
                >
                  <Plus className="h-5 w-5" strokeWidth={2.5} />
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
