import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { t } from '@/config/strings';

export function ErrorState({ message = t.common.error, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-10 text-center dark:border-rose-900 dark:bg-rose-950/30">
      <AlertTriangle className="h-8 w-8 text-rose-500" />
      <p className="text-sm text-rose-700 dark:text-rose-300">{message}</p>
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          {t.common.retry}
        </Button>
      ) : null}
    </div>
  );
}
