import { cn } from '@/lib/utils';
import { t } from '@/config/strings';

export function CategoryChips({ categories = [], value, onChange }) {
  const mainCategories = categories.filter((c) => !c.parent_id);
  const selectedObj = categories.find((c) => c.id === value);
  const activeMainId = selectedObj ? selectedObj.parent_id || selectedObj.id : '';
  const subcategories = activeMainId
    ? categories.filter((c) => c.parent_id === activeMainId)
    : [];
  const chips = [{ id: '', name: t.common.all }, ...mainCategories];

  return (
    <div className="space-y-2">
      <div
        className="flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="tablist"
        aria-label={t.common.category}
      >
        {chips.map((c) => {
          const selected = (!activeMainId && c.id === '') || activeMainId === c.id;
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

      {subcategories.length > 0 ? (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            className={cn(
              'shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition',
              value === activeMainId
                ? 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-brand-300',
            )}
            onClick={() => onChange(activeMainId)}
          >
            {t.common.all}
          </button>
          {subcategories.map((sub) => (
            <button
              key={sub.id}
              type="button"
              className={cn(
                'shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition',
                value === sub.id
                  ? 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-brand-300',
              )}
              onClick={() => onChange(sub.id)}
            >
              {sub.name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
