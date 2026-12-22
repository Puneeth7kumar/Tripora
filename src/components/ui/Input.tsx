import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

export function FieldLabel({
  htmlFor,
  children,
  hint,
  className = '',
}: {
  htmlFor?: string;
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={`flex items-baseline justify-between gap-2 ${className}`}>
      <label htmlFor={htmlFor} className="font-label text-label-md text-ink">
        {children}
      </label>
      {hint && <span className="font-body text-body-sm text-ink-muted">{hint}</span>}
    </div>
  );
}

export function FieldMessage({
  error,
  hint,
}: {
  error?: string | null;
  hint?: string | null;
}) {
  if (error) {
    return (
      <p className="font-body text-body-sm text-status-danger flex items-center gap-1">
        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
          error
        </span>
        <span>{error}</span>
      </p>
    );
  }
  if (hint) {
    return <p className="font-body text-body-sm text-ink-secondary">{hint}</p>;
  }
  return null;
}

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  labelHint?: string;
  error?: string | null;
  hint?: string | null;
  leadingIcon?: ReactNode;
  trailingSlot?: ReactNode;
  containerClassName?: string;
}

export function TextInput({
  id,
  label,
  labelHint,
  error,
  hint,
  leadingIcon,
  trailingSlot,
  containerClassName = '',
  className = '',
  ...props
}: TextInputProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <FieldLabel htmlFor={id} hint={labelHint}>
          {label}
        </FieldLabel>
      )}
      <div className="relative flex items-center">
        {leadingIcon && (
          <span className="absolute left-3.5 text-ink-muted pointer-events-none flex items-center">
            {leadingIcon}
          </span>
        )}
        <input
          id={id}
          className={`w-full min-h-[42px] rounded-DEFAULT border bg-surface font-body text-body-md text-ink placeholder:text-ink-muted/80 transition-all duration-state-change ease-state-change focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-55 disabled:cursor-not-allowed ${
            leadingIcon ? 'pl-10' : 'px-3.5'
          } ${trailingSlot ? 'pr-10' : 'pr-3.5'} py-2 ${
            error
              ? 'border-status-danger focus:border-status-danger focus:ring-status-danger/20'
              : 'border-hairline hover:border-border-strong focus:border-accent'
          } ${className}`}
          {...props}
        />
        {trailingSlot && (
          <span className="absolute right-2.5 flex items-center">{trailingSlot}</span>
        )}
      </div>
      <FieldMessage error={error} hint={hint} />
    </div>
  );
}

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string | null;
  hint?: string | null;
  containerClassName?: string;
}

export function TextArea({
  id,
  label,
  error,
  hint,
  containerClassName = '',
  className = '',
  ...props
}: TextAreaProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && <FieldLabel htmlFor={id}>{label}</FieldLabel>}
      <textarea
        id={id}
        className={`w-full rounded-DEFAULT border bg-surface px-3.5 py-2.5 font-body text-body-md text-ink placeholder:text-ink-muted/80 transition-all duration-state-change ease-state-change focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-55 ${
          error
            ? 'border-status-danger focus:border-status-danger focus:ring-status-danger/20'
            : 'border-hairline hover:border-border-strong focus:border-accent'
        } ${className}`}
        {...props}
      />
      <FieldMessage error={error} hint={hint} />
    </div>
  );
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string | null;
  hint?: string | null;
  containerClassName?: string;
}

export function SelectField({
  id,
  label,
  error,
  hint,
  containerClassName = '',
  className = '',
  children,
  ...props
}: SelectFieldProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && <FieldLabel htmlFor={id}>{label}</FieldLabel>}
      <div className="relative flex items-center">
        <select
          id={id}
          className={`w-full min-h-[42px] appearance-none rounded-DEFAULT border bg-surface pl-3.5 pr-9 py-2 font-body text-body-md text-ink transition-all duration-state-change ease-state-change focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-55 ${
            error
              ? 'border-status-danger focus:border-status-danger focus:ring-status-danger/20'
              : 'border-hairline hover:border-border-strong focus:border-accent'
          } ${className}`}
          {...props}
        >
          {children}
        </select>
        <span
          className="material-symbols-outlined text-[18px] text-ink-secondary absolute right-3 pointer-events-none"
          aria-hidden="true"
        >
          expand_more
        </span>
      </div>
      <FieldMessage error={error} hint={hint} />
    </div>
  );
}
