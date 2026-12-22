import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

interface DropdownProps {
  trigger: (props: {
    isOpen: boolean;
    toggle: () => void;
    triggerProps: {
      'aria-expanded': boolean;
      'aria-haspopup': 'menu';
      'aria-controls': string;
    };
  }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  menuLabel?: string;
  widthClass?: string;
}

export function Dropdown({
  trigger,
  children,
  align = 'right',
  menuLabel = 'Menu options',
  widthClass = 'min-w-[196px]',
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        e.target instanceof Node &&
        !containerRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative inline-flex">
      {trigger({
        isOpen,
        toggle: () => setIsOpen((prev) => !prev),
        triggerProps: {
          'aria-expanded': isOpen,
          'aria-haspopup': 'menu',
          'aria-controls': menuId,
        },
      })}

      {isOpen && (
        <div
          id={menuId}
          role="menu"
          aria-label={menuLabel}
          className={`animate-tripora-pop-in absolute top-[calc(100%+8px)] z-50 ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${widthClass} rounded-lg bg-surface border border-hairline shadow-lg p-1.5 flex flex-col gap-0.5`}
        >
          {children(() => setIsOpen(false))}
        </div>
      )}
    </div>
  );
}

interface DropdownItemProps {
  icon?: ReactNode;
  label: string;
  description?: string;
  active?: boolean;
  onClick: () => void;
}

export function DropdownItem({
  icon,
  label,
  description,
  active = false,
  onClick,
}: DropdownItemProps) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={active}
      onClick={onClick}
      className={`w-full flex items-center justify-between gap-3 rounded-DEFAULT px-3 py-2 text-left transition-colors duration-state-change cursor-pointer ${
        active
          ? 'bg-accent-soft text-accent-soft-ink'
          : 'text-ink hover:bg-subtle'
      }`}
    >
      <span className="flex items-center gap-2.5 min-w-0">
        {icon && (
          <span
            className={`shrink-0 flex items-center ${
              active ? 'text-accent' : 'text-ink-secondary'
            }`}
          >
            {icon}
          </span>
        )}
        <span className="flex flex-col min-w-0">
          <span className="font-label text-label-lg leading-tight truncate">{label}</span>
          {description && (
            <span className="font-body text-[11px] text-ink-muted leading-tight truncate">
              {description}
            </span>
          )}
        </span>
      </span>

      {active && (
        <span
          className="material-symbols-outlined text-[16px] text-accent shrink-0"
          aria-hidden="true"
        >
          check
        </span>
      )}
    </button>
  );
}
