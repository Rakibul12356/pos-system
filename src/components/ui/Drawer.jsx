import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { t } from '@/config/strings';

export function Drawer({ open, onClose, title, children, className }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label={t.common.close}
        className="absolute inset-0 bg-slate-900/40"
        onClick={onClose}
      />
      <aside
        className={cn(
          'relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-xl dark:bg-slate-900',
          className,
        )}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" className="btn-ghost p-2" onClick={onClose} aria-label={t.common.close}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-4">{children}</div>
      </aside>
    </div>
  );
}
