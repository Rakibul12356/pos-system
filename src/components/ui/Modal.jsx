import { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { t } from '@/config/strings';

export function Modal({ open, onClose, title, subtitle, children, className, wide, xwide, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.documentElement.classList.add('overflow-hidden');
    document.body.classList.add('overflow-hidden');
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.classList.remove('overflow-hidden');
      document.body.classList.remove('overflow-hidden');
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100]">
      <button
        type="button"
        aria-label={t.common.close}
        className="absolute inset-0 bg-slate-900/55"
        onClick={onClose}
      />

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={cn(
            'pointer-events-auto flex w-full max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl',
            xwide ? 'max-w-4xl' : wide ? 'max-w-3xl' : 'max-w-lg',
            className,
          )}
        >
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
              {subtitle ? <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p> : null}
            </div>
            <button
              type="button"
              className="btn-ghost -mr-1 shrink-0 p-2"
              onClick={onClose}
              aria-label={t.common.close}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 py-4">
            {children}
          </div>

          {footer ? (
            <div className="shrink-0 border-t border-slate-200 bg-white px-5 py-3">{footer}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
