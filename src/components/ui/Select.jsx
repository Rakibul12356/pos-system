import { cn } from '@/lib/utils';

export function Select({ label, id, error, className, children, ...props }) {
  const selectId = id || props.name;
  return (
    <div className="w-full">
      {label ? (
        <label htmlFor={selectId} className="label">
          {label}
        </label>
      ) : null}
      <select
        id={selectId}
        className={cn('input', error && 'border-rose-500', className)}
        {...props}
      >
        {children}
      </select>
      {error ? <p className="mt-1 text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}
