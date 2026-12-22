import type { ReactNode } from 'react';

export type AlertTone = 'info' | 'warning' | 'success' | 'danger';

interface AlertBannerProps {
  tone?: AlertTone;
  icon?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<AlertTone, string> = {
  info: 'bg-accent-soft text-accent-soft-ink border-accent/25',
  warning: 'bg-status-warning-soft text-status-warning border-status-warning/30',
  success: 'bg-status-success-soft text-status-success border-status-success/25',
  danger: 'bg-status-danger-soft text-status-danger border-status-danger/25',
};

const DEFAULT_ICONS: Record<AlertTone, string> = {
  info: 'info',
  warning: 'warning',
  success: 'check_circle',
  danger: 'error',
};

export function AlertBanner({
  tone = 'info',
  icon,
  children,
  action,
  className = '',
}: AlertBannerProps) {
  return (
    <div
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
      className={`border px-4 py-2.5 text-body-sm flex items-center justify-center gap-2.5 ${TONE_CLASSES[tone]} ${className}`}
    >
      <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
        {icon || DEFAULT_ICONS[tone]}
      </span>
      <div className="min-w-0">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
