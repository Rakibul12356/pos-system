import { cn } from '@/lib/utils';
import { t } from '@/config/strings';

export function CategoryChips({ categories = [], value, onChange }) {
  const chips = [{ id: '', name: t.common.all }, ...categories];

  return (
    <div
      className="flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="tablist"
      aria-label={t.common.category}
    >
      {chips.map((c) => {
        const selected = (!value && c.id === '') || value === c.id;
        return (
          <button
            key={c.id || 'all'}
            type="button"
            role="tab"
            aria-selected={selected}
            className={cn(
              'shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition',
              selected
                ? 'bg-brand-500 text-white shadow-sm'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-brand-300',
            )}
            onClick={() => onChange(c.id)}
          >
            {c.name}
          </button>
        );
      })}
    </div>
  );
}
