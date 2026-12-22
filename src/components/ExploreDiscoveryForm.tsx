import { useState } from 'react';
import type {
  ExploreDurationOption,
  ExploreGroupType,
  ExploreInterest,
  ExplorePreference,
  ExploreSearchRequest,
  ExploreTransportMode,
} from '../types/explore';
import type { SelectedLocation } from '../types/tripora';
import { LocationAutocompleteInput } from './LocationAutocompleteInput';
import { AlertBanner, Button, FieldLabel, IconButton } from './ui';

export interface ExploreFormDraft {
  origin: string;
  originLocation: SelectedLocation | null;
  durationOption: ExploreDurationOption;
  customDays: number;
  travelDate: string;
  adults: number;
  children: number;
  groupType: ExploreGroupType;
  transport: ExploreTransportMode;
  budgetInr: number;
  budgetFlexible: boolean;
  flexibleRangePct: number;
  interests: ExploreInterest[];
  preferences: ExplorePreference[];
}

interface ExploreDiscoveryFormProps {
  draft: ExploreFormDraft;
  isDiscovering: boolean;
  progressMessage: string;
  errorMessage: string | null;
  isMapsReady: boolean;
  onChangeDraft: (updater: (prev: ExploreFormDraft) => ExploreFormDraft) => void;
  onSubmit: (validated: ExploreSearchRequest) => void;
}

const DURATION_OPTIONS: Array<{ value: ExploreDurationOption; label: string; sub: string }> = [
  { value: '1', label: 'One day', sub: 'Same-day return' },
  { value: '2', label: 'Two days', sub: '1 night getaway' },
  { value: '3', label: 'Three days', sub: '2 nights escape' },
  { value: '4+', label: '4+ days', sub: 'Extended road trip' },
];

const GROUP_OPTIONS: Array<{ value: ExploreGroupType; icon: string }> = [
  { value: 'Family', icon: 'family_restroom' },
  { value: 'Friends', icon: 'groups' },
  { value: 'Couple', icon: 'favorite' },
  { value: 'Solo', icon: 'person' },
  { value: 'Senior citizens', icon: 'elderly' },
  { value: 'Mixed group', icon: 'diversity_3' },
];

const TRANSPORT_OPTIONS: Array<{ value: ExploreTransportMode; icon: string }> = [
  { value: 'Own car', icon: 'directions_car' },
  { value: 'Rental car', icon: 'car_rental' },
  { value: 'Bike', icon: 'two_wheeler' },
  { value: 'Public transport', icon: 'train' },
  { value: 'Bus', icon: 'directions_bus' },
];

const INTEREST_OPTIONS: ExploreInterest[] = [
  'Waterfalls',
  'Mountains',
  'Beaches',
  'Nature',
  'Wildlife',
  'Adventure',
  'Temples',
  'Historical places',
  'Food and restaurants',
  'Photography',
  'Shopping',
  'Relaxation',
  'Family-friendly attractions',
];

const PREFERENCE_OPTIONS: ExplorePreference[] = [
  'Relaxed journey',
  'Balanced sightseeing',
  'Maximum sightseeing',
  'Scenic road trip',
  'Less driving',
  'Family-friendly travel',
];

export function ExploreDiscoveryForm({
  draft,
  isDiscovering,
  progressMessage,
  errorMessage,
  isMapsReady,
  onChangeDraft,
  onSubmit,
}: ExploreDiscoveryFormProps) {
  const [originError, setOriginError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [interestsError, setInterestsError] = useState<string | null>(null);

  const durationDays =
    draft.durationOption === '4+'
      ? Math.min(7, Math.max(4, draft.customDays))
      : Number(draft.durationOption);

  const totalTravellers = draft.adults + draft.children;

  const sliderClampedBudget = Math.min(100000, Math.max(2000, draft.budgetInr));
  const budgetSliderPct = ((sliderClampedBudget - 2000) / (100000 - 2000)) * 100;

  const toggleInterest = (item: ExploreInterest) => {
    if (isDiscovering) return;
    onChangeDraft((prev) => {
      const exists = prev.interests.includes(item);
      const next = exists
        ? prev.interests.filter((x) => x !== item)
        : [...prev.interests, item];
      if (next.length > 0) setInterestsError(null);
      return { ...prev, interests: next };
    });
  };

  const togglePreference = (item: ExplorePreference) => {
    if (isDiscovering) return;
    onChangeDraft((prev) => {
      const exists = prev.preferences.includes(item);
      const next = exists
        ? prev.preferences.filter((x) => x !== item)
        : [...prev.preferences, item];
      return { ...prev, preferences: next };
    });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isDiscovering) return;

    let valid = true;
    if (
      !draft.originLocation ||
      typeof draft.originLocation.lat !== 'number' ||
      typeof draft.originLocation.lng !== 'number'
    ) {
      setOriginError('Select a starting city or town from the Google Places dropdown.');
      valid = false;
    } else {
      setOriginError(null);
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.travelDate)) {
      setDateError('Choose a valid travel date.');
      valid = false;
    } else {
      setDateError(null);
    }

    if (!Number.isFinite(draft.budgetInr) || draft.budgetInr < 1000) {
      setBudgetError('Enter a total budget of at least ₹1,000.');
      valid = false;
    } else {
      setBudgetError(null);
    }

    if (draft.interests.length === 0) {
      setInterestsError('Choose at least one travel interest to tailor nearby destinations.');
      valid = false;
    } else {
      setInterestsError(null);
    }

    if (!valid || !draft.originLocation) return;

    onSubmit({
      originLocation: draft.originLocation,
      origin: draft.originLocation.displayName,
      durationOption: draft.durationOption,
      durationDays,
      travelDate: draft.travelDate,
      adults: draft.adults,
      children: draft.children,
      totalTravellers,
      groupType: draft.groupType,
      transport: draft.transport,
      budgetInr: Math.round(draft.budgetInr),
      budgetFlexible: draft.budgetFlexible,
      flexibleRangePct: draft.flexibleRangePct,
      interests: draft.interests,
      preferences: draft.preferences,
    });
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      noValidate
      className="bg-surface border border-hairline rounded-2xl p-6 sm:p-8 lg:p-10 shadow-sm flex flex-col gap-8"
    >
      {/* Section 01: Origin, Duration, Date */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-mono-md text-accent tabular-nums">01</span>
            <h2 className="font-display text-[22px] leading-[28px] text-ink">
              Starting point &amp; trip window
            </h2>
          </div>
          <span className="font-body text-body-sm text-ink-muted">
            Road reachability &amp; opening hours are calculated from your origin
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 min-w-0">
            <LocationAutocompleteInput
              id="explore-origin-input"
              label="Starting location"
              icon="trip_origin"
              iconClassName="text-accent"
              placeholder="Search city or town (e.g. Mangalore, Bengaluru)"
              value={draft.origin}
              selectedLocation={draft.originLocation}
              error={originError}
              disabled={isDiscovering}
              onInputChange={(val) => {
                onChangeDraft((prev) => ({ ...prev, origin: val, originLocation: null }));
                setOriginError(null);
              }}
              onSelectLocation={(loc) => {
                onChangeDraft((prev) => ({ ...prev, origin: loc.displayName, originLocation: loc }));
                setOriginError(null);
              }}
              onClear={() => {
                onChangeDraft((prev) => ({ ...prev, origin: '', originLocation: null }));
                setOriginError(null);
              }}
            />
          </div>

          <div className="lg:col-span-4 flex flex-col gap-1.5">
            <FieldLabel>Trip duration</FieldLabel>
            <div className="grid grid-cols-2 gap-2">
              {DURATION_OPTIONS.map((opt) => {
                const active = draft.durationOption === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={isDiscovering}
                    aria-pressed={active}
                    onClick={() =>
                      onChangeDraft((prev) => ({ ...prev, durationOption: opt.value }))
                    }
                    className={`px-3 py-2.5 rounded-DEFAULT border text-left transition-all duration-state-change ease-state-change cursor-pointer disabled:opacity-55 ${
                      active
                        ? 'border-accent bg-accent-soft text-accent-soft-ink shadow-xs'
                        : 'border-hairline bg-subtle/50 text-ink hover:bg-subtle hover:border-border-strong'
                    }`}
                  >
                    <span className="font-label text-label-md font-semibold block whitespace-nowrap">
                      {opt.label}
                    </span>
                    <span
                      className={`font-body text-[11px] block ${
                        active ? 'text-accent-soft-ink/80' : 'text-ink-muted'
                      }`}
                    >
                      {opt.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            {draft.durationOption === '4+' && (
              <div className="animate-tripora-pop-in flex items-center justify-between pt-2">
                <span className="font-body text-body-sm text-ink-secondary">
                  Select exact days (4–7):
                </span>
                <div className="inline-flex items-center gap-1.5 rounded-DEFAULT border border-hairline bg-surface px-1.5 py-1">
                  <IconButton
                    variant="ghost"
                    size="sm"
                    label="Decrease days"
                    disabled={isDiscovering || draft.customDays <= 4}
                    onClick={() =>
                      onChangeDraft((prev) => ({
                        ...prev,
                        customDays: Math.max(4, prev.customDays - 1),
                      }))
                    }
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      remove
                    </span>
                  </IconButton>
                  <span className="font-mono text-mono-md text-ink tabular-nums px-1.5">
                    {draft.customDays}d
                  </span>
                  <IconButton
                    variant="ghost"
                    size="sm"
                    label="Increase days"
                    disabled={isDiscovering || draft.customDays >= 7}
                    onClick={() =>
                      onChangeDraft((prev) => ({
                        ...prev,
                        customDays: Math.min(7, prev.customDays + 1),
                      }))
                    }
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      add
                    </span>
                  </IconButton>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-3 flex flex-col gap-1.5">
            <FieldLabel htmlFor="explore-date">Travel date</FieldLabel>
            <input
              id="explore-date"
              type="date"
              disabled={isDiscovering}
              value={draft.travelDate}
              onChange={(e) => {
                onChangeDraft((prev) => ({ ...prev, travelDate: e.target.value }));
                setDateError(null);
              }}
              className="w-full min-h-[42px] rounded-DEFAULT border border-hairline hover:border-border-strong bg-surface px-3.5 py-2 font-mono text-mono-md text-ink focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none transition-all duration-state-change"
            />
            {dateError ? (
              <p className="font-body text-body-sm text-status-danger flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  error
                </span>
                <span>{dateError}</span>
              </p>
            ) : (
              <p className="font-body text-[12px] text-ink-muted">
                Checks attraction opening days &amp; weekend pacing
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Section 02: Travellers, Travel Group & Transportation */}
      <div className="pt-7 border-t border-hairline flex flex-col gap-6">
        <div className="flex items-baseline gap-2.5">
          <span className="font-mono text-mono-md text-accent tabular-nums">02</span>
          <h2 className="font-display text-[22px] leading-[28px] text-ink">
            Travellers &amp; vehicle mode
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Travellers */}
          <div className="lg:col-span-4 flex flex-col gap-2">
            <FieldLabel hint={`${totalTravellers} total`}>Number of travellers</FieldLabel>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex items-center justify-between rounded-DEFAULT border border-hairline bg-subtle/50 px-3 py-2">
                <div className="flex flex-col">
                  <span className="font-label text-label-md text-ink">Adults</span>
                  <span className="font-body text-[11px] text-ink-muted">13+ yrs</span>
                </div>
                <div className="flex items-center gap-0.5">
                  <IconButton
                    variant="ghost"
                    size="sm"
                    disabled={isDiscovering || draft.adults <= 1}
                    label="Decrease adults"
                    onClick={() =>
                      onChangeDraft((prev) => ({ ...prev, adults: Math.max(1, prev.adults - 1) }))
                    }
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      remove
                    </span>
                  </IconButton>
                  <span className="font-mono text-mono-md text-ink tabular-nums w-5 text-center">
                    {draft.adults}
                  </span>
                  <IconButton
                    variant="ghost"
                    size="sm"
                    disabled={isDiscovering || draft.adults >= 12}
                    label="Increase adults"
                    onClick={() =>
                      onChangeDraft((prev) => ({ ...prev, adults: Math.min(12, prev.adults + 1) }))
                    }
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      add
                    </span>
                  </IconButton>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-DEFAULT border border-hairline bg-subtle/50 px-3 py-2">
                <div className="flex flex-col">
                  <span className="font-label text-label-md text-ink">Children</span>
                  <span className="font-body text-[11px] text-ink-muted">0–12 yrs</span>
                </div>
                <div className="flex items-center gap-0.5">
                  <IconButton
                    variant="ghost"
                    size="sm"
                    disabled={isDiscovering || draft.children <= 0}
                    label="Decrease children"
                    onClick={() =>
                      onChangeDraft((prev) => ({
                        ...prev,
                        children: Math.max(0, prev.children - 1),
                      }))
                    }
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      remove
                    </span>
                  </IconButton>
                  <span className="font-mono text-mono-md text-ink tabular-nums w-5 text-center">
                    {draft.children}
                  </span>
                  <IconButton
                    variant="ghost"
                    size="sm"
                    disabled={isDiscovering || draft.children >= 8}
                    label="Increase children"
                    onClick={() =>
                      onChangeDraft((prev) => ({
                        ...prev,
                        children: Math.min(8, prev.children + 1),
                      }))
                    }
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      add
                    </span>
                  </IconButton>
                </div>
              </div>
            </div>
          </div>

          {/* Travel Group */}
          <div className="lg:col-span-4 flex flex-col gap-2">
            <FieldLabel>Travel group</FieldLabel>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Travel group">
              {GROUP_OPTIONS.map((grp) => {
                const active = draft.groupType === grp.value;
                return (
                  <button
                    key={grp.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={isDiscovering}
                    onClick={() =>
                      onChangeDraft((prev) => ({ ...prev, groupType: grp.value }))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 border font-label text-label-md transition-all duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 ${
                      active
                        ? 'border-accent bg-accent text-accent-ink shadow-xs'
                        : 'border-hairline bg-surface text-ink hover:bg-subtle hover:border-border-strong'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {grp.icon}
                    </span>
                    <span>{grp.value}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Transportation */}
          <div className="lg:col-span-4 flex flex-col gap-2">
            <FieldLabel>Transportation</FieldLabel>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Transportation mode">
              {TRANSPORT_OPTIONS.map((tr) => {
                const active = draft.transport === tr.value;
                return (
                  <button
                    key={tr.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={isDiscovering}
                    onClick={() =>
                      onChangeDraft((prev) => ({ ...prev, transport: tr.value }))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 border font-label text-label-md transition-all duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 ${
                      active
                        ? 'border-accent bg-accent text-accent-ink shadow-xs'
                        : 'border-hairline bg-surface text-ink hover:bg-subtle hover:border-border-strong'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {tr.icon}
                    </span>
                    <span>{tr.value}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Section 03: Budget & Interests */}
      <div className="pt-7 border-t border-hairline flex flex-col gap-6">
        <div className="flex items-baseline gap-2.5">
          <span className="font-mono text-mono-md text-accent tabular-nums">03</span>
          <h2 className="font-display text-[22px] leading-[28px] text-ink">
            Budget ceiling, interests &amp; road pace
          </h2>
        </div>

        {/* Budget + Flexibility */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-4 p-5 sm:p-6 rounded-xl bg-subtle/60 border border-hairline">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <label
                  htmlFor="explore-budget-input"
                  className="font-label text-label-md text-ink block"
                >
                  Total trip budget (INR)
                </label>
                <span className="font-body text-[12px] text-ink-secondary">
                  Covers all {totalTravellers} travellers · Fuel, meals, stays &amp; activities (est.)
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-body-md text-ink-secondary">₹</span>
                <input
                  id="explore-budget-input"
                  type="number"
                  min={1000}
                  max={500000}
                  step={500}
                  disabled={isDiscovering}
                  value={draft.budgetInr}
                  onChange={(e) => {
                    onChangeDraft((prev) => ({
                      ...prev,
                      budgetInr: Math.max(0, Number(e.target.value) || 0),
                    }));
                    setBudgetError(null);
                  }}
                  className="w-28 rounded-DEFAULT border border-hairline hover:border-border-strong bg-surface px-3 py-1.5 font-mono text-mono-md font-semibold text-accent tabular-nums text-right focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <input
                type="range"
                aria-label="Total trip budget slider"
                min={2000}
                max={100000}
                step={500}
                disabled={isDiscovering}
                value={sliderClampedBudget}
                onChange={(e) => {
                  onChangeDraft((prev) => ({ ...prev, budgetInr: Number(e.target.value) }));
                  setBudgetError(null);
                }}
                style={{
                  background: `linear-gradient(to right, var(--tripora-accent-primary) ${budgetSliderPct}%, var(--tripora-border-hairline) ${budgetSliderPct}%)`,
                }}
                className="w-full h-1.5 rounded-full appearance-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-subtle [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-surface [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-accent [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-surface"
              />
              <div className="flex items-center justify-between font-mono text-[11px] text-ink-muted tabular-nums">
                <span>₹2,000</span>
                <span>₹50,000</span>
                <span>₹1,00,000+</span>
              </div>
            </div>

            {budgetError && (
              <p className="font-body text-body-sm text-status-danger">{budgetError}</p>
            )}
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-4 p-5 sm:p-6 rounded-xl bg-subtle/60 border border-hairline">
            <label className="inline-flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.budgetFlexible}
                disabled={isDiscovering}
                onChange={(e) =>
                  onChangeDraft((prev) => ({ ...prev, budgetFlexible: e.target.checked }))
                }
                className="w-4 h-4 accent-accent rounded cursor-pointer"
              />
              <div className="flex flex-col">
                <span className="font-label text-label-md text-ink">
                  Allow flexible budget range
                </span>
                <span className="font-body text-[12px] text-ink-muted">
                  Include slightly higher-value scenic stays nearby
                </span>
              </div>
            </label>

            {draft.budgetFlexible ? (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-hairline">
                <div className="flex flex-col">
                  <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted">
                    Upper ceiling
                  </span>
                  <span className="font-mono text-title-md font-semibold text-accent tabular-nums">
                    ₹
                    {Math.round(
                      draft.budgetInr * (1 + draft.flexibleRangePct / 100)
                    ).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[15, 20, 30].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      disabled={isDiscovering}
                      onClick={() =>
                        onChangeDraft((prev) => ({ ...prev, flexibleRangePct: pct }))
                      }
                      className={`rounded-full px-3 py-1.5 font-mono text-label-sm border transition-colors cursor-pointer ${
                        draft.flexibleRangePct === pct
                          ? 'border-accent bg-accent text-accent-ink'
                          : 'border-hairline bg-surface text-ink-secondary hover:text-ink'
                      }`}
                    >
                      +{pct}%
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="font-body text-body-sm text-ink-secondary pt-3 border-t border-hairline">
                Prioritizing options close to{' '}
                <span className="font-mono text-ink tabular-nums">
                  ₹{draft.budgetInr.toLocaleString('en-IN')}
                </span>
                .
              </p>
            )}
          </div>
        </div>

        {/* Interests & Preferences */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
          <div className="lg:col-span-7 flex flex-col gap-2.5">
            <FieldLabel hint="Select all that apply">Travel interests</FieldLabel>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Travel interests">
              {INTEREST_OPTIONS.map((interest) => {
                const active = draft.interests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    aria-pressed={active}
                    disabled={isDiscovering}
                    onClick={() => toggleInterest(interest)}
                    className={`rounded-full px-3.5 py-2 border font-label text-label-md transition-all duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 ${
                      active
                        ? 'border-accent bg-accent-soft text-accent-soft-ink font-semibold'
                        : 'border-hairline bg-surface text-ink hover:bg-subtle hover:border-border-strong'
                    }`}
                  >
                    {interest}
                  </button>
                );
              })}
            </div>
            {interestsError && (
              <p className="font-body text-body-sm text-status-danger">{interestsError}</p>
            )}
          </div>

          <div className="lg:col-span-5 flex flex-col gap-2.5">
            <FieldLabel hint="Pacing style">Travel preferences</FieldLabel>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Travel preferences">
              {PREFERENCE_OPTIONS.map((pref) => {
                const active = draft.preferences.includes(pref);
                return (
                  <button
                    key={pref}
                    type="button"
                    aria-pressed={active}
                    disabled={isDiscovering}
                    onClick={() => togglePreference(pref)}
                    className={`rounded-full px-3.5 py-2 border font-label text-label-md transition-all duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 ${
                      active
                        ? 'border-accent bg-accent-soft text-accent-soft-ink font-semibold'
                        : 'border-hairline bg-surface text-ink hover:bg-subtle hover:border-border-strong'
                    }`}
                  >
                    {pref}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Feedback & Submit */}
      {errorMessage && (
        <AlertBanner tone="danger" className="rounded-xl justify-start">
          {errorMessage}
        </AlertBanner>
      )}

      {isDiscovering && (
        <div
          role="status"
          aria-live="polite"
          className="animate-tripora-pop-in p-5 rounded-xl bg-subtle/75 border border-hairline flex items-center gap-3.5"
        >
          <span
            className="material-symbols-outlined text-[20px] text-accent animate-spin shrink-0"
            aria-hidden="true"
          >
            progress_activity
          </span>
          <div className="flex flex-col">
            <span className="font-title text-title-md font-semibold text-ink">
              {progressMessage}
            </span>
            <span className="font-body text-body-sm text-ink-secondary">
              Verifying real destinations, road distances, and attractions via Google Maps.
            </span>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-hairline">
        <p className="font-body text-body-sm text-ink-muted">
          Distances &amp; places verified via Google Maps; budgets are illustrative planning estimates.
        </p>

        <Button
          id="discover-my-trips-btn"
          type="submit"
          variant="primary"
          size="lg"
          loading={isDiscovering}
          disabled={isDiscovering || !isMapsReady}
          className="px-7"
          leftIcon={
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              explore
            </span>
          }
        >
          {isDiscovering
            ? 'Discovering Nearby Trips...'
            : !isMapsReady
              ? 'Loading Google Maps...'
              : 'Discover My Trips'}
        </Button>
      </div>
    </form>
  );
}
