import { useTheme, type ThemeMode } from '../../context/ThemeContext';
import { Dropdown, DropdownItem } from './Dropdown';
import { SegmentedControl } from './SegmentedControl';

const MODE_OPTIONS: Array<{
  value: ThemeMode;
  label: string;
  iconName: string;
  description: string;
}> = [
  {
    value: 'light',
    label: 'Light',
    iconName: 'light_mode',
    description: 'Warm ivory editorial',
  },
  {
    value: 'dark',
    label: 'Dark',
    iconName: 'dark_mode',
    description: 'Deep forest night',
  },
  {
    value: 'system',
    label: 'System',
    iconName: 'desktop_windows',
    description: 'Match device setting',
  },
];

function ThemeModeSvgIcon({
  mode,
  className = '',
}: {
  mode: ThemeMode;
  className?: string;
}) {
  if (mode === 'light') {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
      </svg>
    );
  }
  if (mode === 'dark') {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>
    );
  }
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="20" height="14" x="2" y="3" rx="2" />
      <path d="M8 21h8" />
      <path d="M12 17v4" />
    </svg>
  );
}

export function ThemeSwitcher({
  variant = 'dropdown',
}: {
  variant?: 'dropdown' | 'segmented' | 'compact';
}) {
  const { themeMode, resolvedTheme, setThemeMode } = useTheme();

  if (variant === 'compact') {
    return (
      <div
        role="radiogroup"
        aria-label="Appearance theme"
        className="w-full max-w-full grid grid-cols-1 min-[360px]:grid-cols-3 md:grid-cols-1 xl:grid-cols-3 gap-1 p-1 rounded-xl bg-muted/90 dark:bg-canvas/80 border border-hairline shadow-xs"
      >
        {MODE_OPTIONS.map((opt) => {
          const active = opt.value === themeMode;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setThemeMode(opt.value)}
              className={`min-w-0 min-h-[34px] px-2 py-1.5 rounded-[9px] inline-flex items-center justify-center md:justify-start xl:justify-center gap-1.5 font-label text-[12px] leading-none transition-all duration-200 ease-state-change active:scale-[0.98] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-subtle ${
                active
                  ? 'bg-surface dark:bg-subtle text-ink border border-hairline dark:border-border-strong shadow-xs font-medium'
                  : 'text-ink-secondary hover:text-ink border border-transparent hover:bg-surface/45 dark:hover:bg-subtle/40'
              }`}
            >
              <ThemeModeSvgIcon
                mode={opt.value}
                className={active ? 'text-accent' : 'text-ink-muted'}
              />
              <span className="truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === 'segmented') {
    return (
      <SegmentedControl
        ariaLabel="Appearance theme"
        value={themeMode}
        onChange={setThemeMode}
        fullWidth
        size="sm"
        options={MODE_OPTIONS.map((opt) => ({
          value: opt.value,
          label: opt.label,
          icon: (
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              {opt.iconName}
            </span>
          ),
        }))}
      />
    );
  }

  const triggerIcon =
    themeMode === 'system'
      ? resolvedTheme === 'dark'
        ? 'dark_mode'
        : 'light_mode'
      : themeMode === 'dark'
        ? 'dark_mode'
        : 'light_mode';

  const activeLabel =
    themeMode === 'system'
      ? `Theme: System (${resolvedTheme === 'dark' ? 'Dark' : 'Light'})`
      : `Theme: ${themeMode === 'dark' ? 'Dark' : 'Light'}`;

  return (
    <Dropdown
      align="right"
      menuLabel="Appearance mode"
      widthClass="w-56"
      trigger={({ isOpen, toggle, triggerProps }) => (
        <button
          type="button"
          onClick={toggle}
          aria-label={activeLabel}
          title={activeLabel}
          className={`inline-flex items-center gap-1.5 h-9 px-2.5 rounded-full border shrink-0 transition-all duration-state-change ease-state-change cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${
            isOpen
              ? 'bg-subtle border-border-strong text-ink'
              : 'bg-surface/80 border-hairline text-ink-secondary hover:text-ink hover:bg-subtle hover:border-border-strong'
          }`}
          {...triggerProps}
        >
          <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
            {triggerIcon}
          </span>
          <span className="hidden xl:inline font-label text-label-md capitalize whitespace-nowrap">
            {themeMode}
          </span>
          <span
            className={`material-symbols-outlined text-[15px] text-ink-muted transition-transform duration-state-change ${
              isOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          >
            expand_more
          </span>
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="px-3 py-1.5 border-b border-hairline mb-1">
            <span className="font-label text-label-sm uppercase tracking-wider text-ink-muted">
              Appearance
            </span>
          </div>
          {MODE_OPTIONS.map((opt) => (
            <DropdownItem
              key={opt.value}
              active={themeMode === opt.value}
              label={opt.label}
              description={
                opt.value === 'system'
                  ? `Currently ${resolvedTheme === 'dark' ? 'Dark' : 'Light'}`
                  : opt.description
              }
              icon={
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {opt.iconName}
                </span>
              }
              onClick={() => {
                setThemeMode(opt.value);
                close();
              }}
            />
          ))}
        </>
      )}
    </Dropdown>
  );
}
