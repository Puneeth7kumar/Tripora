import { useEffect, useId, type ReactNode } from 'react';
import { IconButton } from './Button';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  maxWidthClass = 'max-w-md',
  children,
}: ModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="animate-tripora-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-deep-charcoal/55 backdrop-blur-sm p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`animate-tripora-modal-in w-full ${maxWidthClass} bg-surface border border-hairline rounded-xl p-6 md:p-7 shadow-lg flex flex-col gap-5`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            {eyebrow && (
              <span className="font-label text-label-sm uppercase tracking-widest text-accent">
                {eyebrow}
              </span>
            )}
            <h2 id={titleId} className="font-display text-display-md-mobile text-ink">
              {title}
            </h2>
          </div>
          <IconButton
            variant="outline"
            size="sm"
            label="Close dialog"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </IconButton>
        </div>

        {children}
      </div>
    </div>
  );
}
