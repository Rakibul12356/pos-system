import { cn } from '@/lib/utils';

export function Input({ label, id, error, className, ...props }) {
  const inputId = id || props.name;
  return (
    <div className="w-full">
      {label ? (
        <label htmlFor={inputId} className="label">
          {label}
        </label>
      ) : null}
      <input id={inputId} className={cn('input', error && 'border-rose-500', className)} {...props} />
      {error ? <p className="mt-1 text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}
