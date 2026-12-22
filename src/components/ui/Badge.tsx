import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'accent' | 'brass' | 'success' | 'warning' | 'danger';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const BADGE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-subtle text-ink-secondary border-hairline',
  accent: 'bg-accent-soft text-accent-soft-ink border-accent/20',
  brass: 'bg-brass-soft text-brass border-brass/25',
  success: 'bg-status-success-soft text-status-success border-status-success/25',
  warning: 'bg-status-warning-soft text-status-warning border-status-warning/25',
  danger: 'bg-status-danger-soft text-status-danger border-status-danger/25',
};

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-label text-label-sm tracking-wide uppercase ${BADGE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
