import type { HTMLAttributes, ReactNode } from 'react';

export type CardVariant = 'elevated' | 'subtle' | 'glass' | 'interactive';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const CARD_VARIANTS: Record<CardVariant, string> = {
  elevated: 'bg-surface border border-hairline shadow-sm',
  subtle: 'bg-subtle border border-hairline',
  glass: 'bg-elevated backdrop-blur-xl border border-hairline shadow-md',
  interactive:
    'bg-surface border border-hairline shadow-sm transition-all duration-200 ease-state-change hover:-translate-y-0.5 hover:shadow-md hover:border-border-strong',
};

const PADDING_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-7 md:p-8',
};

export function Card({
  variant = 'elevated',
  padding = 'md',
  className = '',
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-lg text-ink ${CARD_VARIANTS[variant]} ${PADDING_CLASSES[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={`flex flex-col gap-1 ${className}`}>{children}</div>;
}

export function CardContent({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={`flex flex-col gap-4 ${className}`}>{children}</div>;
}

export function CardFooter({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 pt-4 border-t border-hairline ${className}`}
    >
      {children}
    </div>
  );
}
