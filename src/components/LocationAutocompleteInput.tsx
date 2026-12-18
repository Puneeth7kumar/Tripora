import { useEffect, useId, useRef, useState } from 'react';
import { usePlaceAutocomplete } from '../hooks/usePlaceAutocomplete';
import type { SelectedLocation } from '../types/tripora';

interface LocationAutocompleteInputProps {
  id: string;
  label: string;
  icon: 'trip_origin' | 'location_on';
  iconClassName?: string;
  placeholder: string;
  value: string;
  selectedLocation: SelectedLocation | null;
  error?: string | null;
  disabled?: boolean;
  autoTriggerToken?: number;
  onInputChange: (nextValue: string) => void;
  onSelectLocation: (location: SelectedLocation) => void;
  onClear: () => void;
}

function HighlightedText({
  text,
  matches,
  fallbackQuery,
}: {
  text: string;
  matches?: google.maps.places.StringRange[];
  fallbackQuery: string;
}) {
  const chars = Array.from(text);
  const ranges: Array<{ start: number; end: number }> = [];

  if (matches && matches.length > 0) {
    for (const range of matches) {
      const start = Math.max(0, Math.min(chars.length, range.startOffset));
      const end = Math.max(start, Math.min(chars.length, range.endOffset));
      if (end > start) {
        ranges.push({ start, end });
      }
    }
  } else {
    const q = fallbackQuery.trim().toLowerCase();
    if (q.length >= 2) {
      const lower = text.toLowerCase();
      const idx = lower.indexOf(q);
      if (idx !== -1) {
        const prefixCount = Array.from(text.slice(0, idx)).length;
        const matchCount = Array.from(text.slice(idx, idx + q.length)).length;
        ranges.push({ start: prefixCount, end: prefixCount + matchCount });
      }
    }
  }

  if (ranges.length === 0) {
    return <span>{text}</span>;
  }

  const segments: Array<{ content: string; matched: boolean }> = [];
  let cursor = 0;

  for (const r of ranges) {
    if (r.start > cursor) {
      segments.push({ content: chars.slice(cursor, r.start).join(''), matched: false });
    }
    if (r.end > cursor) {
      const safeStart = Math.max(cursor, r.start);
      segments.push({ content: chars.slice(safeStart, r.end).join(''), matched: true });
      cursor = r.end;
    }
  }

  if (cursor < chars.length) {
    segments.push({ content: chars.slice(cursor).join(''), matched: false });
  }

  return (
    <>
      {segments.map((seg, idx) =>
        seg.matched ? (
          <mark
            key={idx}
            className="bg-transparent font-semibold text-light-primary"
          >
            {seg.content}
          </mark>
        ) : (
          <span key={idx}>{seg.content}</span>
        )
      )}
    </>
  );
}

export function LocationAutocompleteInput({
  id,
  label,
  icon,
  iconClassName = 'text-light-on-surface-variant',
  placeholder,
  value,
  selectedLocation,
  error,
  disabled = false,
  autoTriggerToken = 0,
  onInputChange,
  onSelectLocation,
  onClear,
}: LocationAutocompleteInputProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listboxId = useId();

  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [hasBlurred, setHasBlurred] = useState(false);

  const shouldSearch = !disabled && !selectedLocation && isOpen;
  const {
    suggestions,
    isLoading,
    isResolving,
    hasSearched,
    error: apiError,
    isApiReady,
    isApiConfigured,
    isApiUnavailable,
    retry,
    resetSession,
    selectSuggestion,
  } = usePlaceAutocomplete(value, shouldSearch);

  useEffect(() => {
    if (autoTriggerToken > 0 && !disabled) {
      setIsOpen(true);
      setActiveIndex(-1);
      setHasBlurred(false);
      inputRef.current?.focus();
    }
  }, [autoTriggerToken, disabled]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [suggestions]);

  useEffect(() => {
    const handlePointerDownOutside = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener('mousedown', handlePointerDownOutside);
    document.addEventListener('touchstart', handlePointerDownOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handlePointerDownOutside);
      document.removeEventListener('touchstart', handlePointerDownOutside);
    };
  }, []);

  const handleChooseSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    if (isResolving) return;
    try {
      const location = await selectSuggestion(suggestion);
      onSelectLocation(location);
      setIsOpen(false);
      setActiveIndex(-1);
      setHasBlurred(false);
    } catch {
      // Error surfaced cleanly via hook state inside dropdown
    }
  };

  const trimmed = value.trim();
  const showDropdown =
    isOpen &&
    !disabled &&
    !selectedLocation &&
    trimmed.length >= 2 &&
    (isLoading ||
      isResolving ||
      Boolean(apiError) ||
      isApiUnavailable ||
      !isApiReady ||
      suggestions.length > 0 ||
      hasSearched);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      if (isOpen) {
        e.preventDefault();
        setIsOpen(false);
        setActiveIndex(-1);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      if (!isOpen && trimmed.length >= 2 && !selectedLocation) {
        setIsOpen(true);
      }
      if (suggestions.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      if (suggestions.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
      }
      return;
    }

    if (e.key === 'Enter' && showDropdown) {
      if (activeIndex >= 0 && activeIndex < suggestions.length) {
        e.preventDefault();
        void handleChooseSuggestion(suggestions[activeIndex]);
      } else if (suggestions.length > 0) {
        e.preventDefault();
        void handleChooseSuggestion(suggestions[0]);
      }
    }
  };

  const needsConfirmationHint =
    !error &&
    hasBlurred &&
    !isOpen &&
    trimmed.length > 0 &&
    !selectedLocation;

  const busy = isLoading || isResolving;

  return (
    <div ref={containerRef} className="flex flex-col gap-gutter-xs relative">
      <label htmlFor={id} className="font-label text-label-md text-light-on-surface">
        {label}
      </label>

      <div className="relative flex items-center">
        <span
          className={`material-symbols-outlined text-[18px] ${iconClassName} absolute left-3.5 pointer-events-none`}
          aria-hidden="true"
        >
          {icon}
        </span>

        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={showDropdown ? listboxId : undefined}
          aria-activedescendant={
            showDropdown && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
          }
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          maxLength={120}
          value={value}
          onFocus={() => {
            setHasBlurred(false);
            if (!selectedLocation && trimmed.length >= 2) {
              setIsOpen(true);
            }
          }}
          onBlur={() => {
            setHasBlurred(true);
          }}
          onChange={(e) => {
            const nextVal = e.target.value;
            onInputChange(nextVal);
            setIsOpen(nextVal.trim().length >= 2);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={`w-full rounded-DEFAULT border bg-light-surface pl-10 pr-10 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/75 focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors disabled:opacity-60 ${
            error ? 'border-light-error' : 'border-light-outline-variant'
          }`}
        />

        {busy ? (
          <span
            className="material-symbols-outlined text-[18px] text-light-primary animate-spin absolute right-3 pointer-events-none"
            aria-hidden="true"
          >
            progress_activity
          </span>
        ) : value.length > 0 && !disabled ? (
          <button
            type="button"
            aria-label={`Clear ${label.toLowerCase()}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              resetSession();
              onClear();
              setIsOpen(false);
              setActiveIndex(-1);
              setHasBlurred(false);
              inputRef.current?.focus();
            }}
            className="absolute right-2 w-7 h-7 rounded-full flex items-center justify-center text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              close
            </span>
          </button>
        ) : null}

        {showDropdown && (
          <div
            id={listboxId}
            role="listbox"
            aria-label={`${label} suggestions`}
            className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-lg overflow-hidden"
          >
            {isApiUnavailable ? (
              <div className="px-gutter-md py-3 font-body text-body-sm text-light-on-surface-variant">
                {!isApiConfigured
                  ? 'Google Places search is not configured yet. Please enable Google Maps in Secrets.'
                  : 'Google Places search is temporarily unavailable.'}
              </div>
            ) : !isApiReady ? (
              <div className="px-gutter-md py-3 flex items-center gap-gutter-sm font-body text-body-sm text-light-on-surface-variant">
                <span
                  className="material-symbols-outlined text-[16px] text-light-primary animate-spin shrink-0"
                  aria-hidden="true"
                >
                  progress_activity
                </span>
                <span>Loading location search...</span>
              </div>
            ) : apiError ? (
              <div className="px-gutter-md py-3 flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-light-error">{apiError}</span>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={retry}
                  className="font-label text-label-md text-light-primary hover:underline shrink-0 cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : isResolving ? (
              <div className="px-gutter-md py-3 flex items-center gap-gutter-sm font-body text-body-sm text-light-on-surface-variant">
                <span
                  className="material-symbols-outlined text-[16px] text-light-primary animate-spin shrink-0"
                  aria-hidden="true"
                >
                  progress_activity
                </span>
                <span>Confirming location details...</span>
              </div>
            ) : isLoading && suggestions.length === 0 ? (
              <div className="px-gutter-md py-3 flex items-center gap-gutter-sm font-body text-body-sm text-light-on-surface-variant">
                <span
                  className="material-symbols-outlined text-[16px] text-light-primary animate-spin shrink-0"
                  aria-hidden="true"
                >
                  progress_activity
                </span>
                <span>Searching worldwide locations...</span>
              </div>
            ) : suggestions.length === 0 && hasSearched ? (
              <div className="px-gutter-md py-3 font-body text-body-sm text-light-on-surface-variant">
                No matching locations found. Try another city, state, country, or airport.
              </div>
            ) : (
              <ul className="max-h-72 overflow-y-auto overscroll-contain divide-y divide-light-outline-variant/50 py-1">
                {suggestions.map((suggestion, idx) => {
                  const pred = suggestion.placePrediction;
                  if (!pred) return null;

                  const mainText = pred.mainText?.text || pred.text.text;
                  const secondaryText = pred.secondaryText?.text || '';
                  const isActive = idx === activeIndex;

                  return (
                    <li
                      key={pred.placeId || `${mainText}-${idx}`}
                      id={`${listboxId}-opt-${idx}`}
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                      }}
                      onClick={() => {
                        void handleChooseSuggestion(suggestion);
                      }}
                      className={`min-h-[48px] px-3.5 py-2.5 flex items-start gap-2.5 cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-light-primary-container/65'
                          : 'hover:bg-light-surface-container-low'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-[18px] mt-0.5 shrink-0 ${
                          isActive ? 'text-light-primary' : 'text-light-on-surface-variant'
                        }`}
                        aria-hidden="true"
                      >
                        location_on
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="font-body text-body-md font-medium text-light-on-surface leading-snug break-words">
                          <HighlightedText
                            text={mainText}
                            matches={pred.mainText?.matches}
                            fallbackQuery={trimmed}
                          />
                        </span>
                        {secondaryText && (
                          <span className="font-body text-body-sm text-light-on-surface-variant leading-snug break-words">
                            {secondaryText}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {error && <p className="font-body text-body-sm text-light-error">{error}</p>}
      {needsConfirmationHint && (
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Choose a matching place from the dropdown to confirm.
        </p>
      )}
    </div>
  );
}
