import { cn } from '@/lib/utils';

const variants = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  danger: 'btn-danger',
  ghost: 'btn-ghost',
};

export function Button({
  variant = 'primary',
  className,
  type = 'button',
  children,
  ...props
}) {
  return (
    <button type={type} className={cn(variants[variant] || variants.primary, className)} {...props}>
      {children}
    </button>
  );
}
