import { Inbox } from 'lucide-react';
import { t } from '@/config/strings';

export function EmptyState({ title = t.common.empty, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-12 text-center dark:border-slate-700">
      <Inbox className="h-10 w-10 text-slate-400" />
      <p className="font-medium text-slate-700 dark:text-slate-200">{title}</p>
      {description ? <p className="max-w-sm text-sm text-slate-500">{description}</p> : null}
      {action}
    </div>
  );
}
