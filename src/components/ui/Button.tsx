import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'inverted';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  pill?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-accent-ink border border-transparent shadow-xs hover:bg-accent-hover hover:shadow-sm',
  secondary:
    'bg-accent-soft text-accent-soft-ink border border-transparent hover:brightness-95 dark:hover:brightness-110',
  outline:
    'bg-surface text-ink border border-hairline shadow-xs hover:bg-subtle hover:border-border-strong',
  ghost:
    'bg-transparent text-ink-secondary border border-transparent hover:bg-subtle hover:text-ink',
  danger:
    'bg-status-danger-soft text-status-danger border border-status-danger/25 hover:bg-status-danger hover:text-pure-white',
  inverted:
    'bg-pure-white text-deep-charcoal border border-transparent shadow-md hover:bg-soft-sage',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[34px] px-3 py-1.5 text-label-md gap-1.5',
  md: 'min-h-[40px] px-4 py-2 text-label-lg gap-2',
  lg: 'min-h-[46px] px-6 py-2.5 text-label-lg gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  pill = true,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-label whitespace-nowrap shrink-0 cursor-pointer select-none transition-all duration-state-change ease-state-change active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:opacity-55 disabled:pointer-events-none ${
        pill ? 'rounded-full' : 'rounded-DEFAULT'
      } ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <span
          className="material-symbols-outlined text-[16px] animate-spin shrink-0"
          aria-hidden="true"
        >
          progress_activity
        </span>
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'outline' | 'ghost' | 'subtle';
  size?: 'sm' | 'md';
  label: string;
}

export function IconButton({
  variant = 'outline',
  size = 'md',
  label,
  className = '',
  children,
  type = 'button',
  ...props
}: IconButtonProps) {
  const variantCls =
    variant === 'outline'
      ? 'bg-surface border border-hairline text-ink-secondary hover:text-ink hover:bg-subtle hover:border-border-strong shadow-xs'
      : variant === 'subtle'
        ? 'bg-subtle border border-transparent text-ink-secondary hover:text-ink hover:bg-muted'
        : 'bg-transparent border border-transparent text-ink-secondary hover:text-ink hover:bg-subtle';

  const sizeCls = size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';

  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center rounded-full shrink-0 cursor-pointer transition-all duration-state-change ease-state-change active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:opacity-50 disabled:pointer-events-none ${variantCls} ${sizeCls} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
