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
  { value: '4+', label: 'Four days or more', sub: 'Extended trip' },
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
      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl shadow-sm flex flex-col gap-gutter-xl"
    >
      {/* Row 1: Origin, Duration, Date */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-5">
          <LocationAutocompleteInput
            id="explore-origin-input"
            label="Starting location"
            icon="trip_origin"
            iconClassName="text-light-primary"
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

        <div className="lg:col-span-4 flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface">Trip duration</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-gutter-sm">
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
                  className={`px-3 py-2 rounded-DEFAULT border text-left transition-colors cursor-pointer disabled:opacity-60 ${
                    active
                      ? 'border-light-primary bg-light-primary-container text-light-on-primary-container'
                      : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container-low'
                  }`}
                >
                  <span className="font-label text-label-md block whitespace-nowrap">
                    {opt.label}
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant block">
                    {opt.sub}
                  </span>
                </button>
              );
            })}
          </div>
          {draft.durationOption === '4+' && (
            <div className="flex items-center justify-between pt-1">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Select exact days (4–7):
              </span>
              <div className="inline-flex items-center gap-2 rounded-DEFAULT border border-light-outline-variant bg-light-surface px-2 py-1">
                <button
                  type="button"
                  aria-label="Decrease days"
                  onClick={() =>
                    onChangeDraft((prev) => ({
                      ...prev,
                      customDays: Math.max(4, prev.customDays - 1),
                    }))
                  }
                  className="w-6 h-6 rounded-full hover:bg-light-surface-container-low flex items-center justify-center cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">remove</span>
                </button>
                <span className="font-mono text-mono-md tabular-nums px-1">
                  {draft.customDays}d
                </span>
                <button
                  type="button"
                  aria-label="Increase days"
                  onClick={() =>
                    onChangeDraft((prev) => ({
                      ...prev,
                      customDays: Math.min(7, prev.customDays + 1),
                    }))
                  }
                  className="w-6 h-6 rounded-full hover:bg-light-surface-container-low flex items-center justify-center cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-3 flex flex-col gap-gutter-xs">
          <label htmlFor="explore-date" className="font-label text-label-md text-light-on-surface">
            Travel date
          </label>
          <input
            id="explore-date"
            type="date"
            disabled={isDiscovering}
            value={draft.travelDate}
            onChange={(e) => {
              onChangeDraft((prev) => ({ ...prev, travelDate: e.target.value }));
              setDateError(null);
            }}
            className="w-full rounded-DEFAULT border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
          />
          {dateError ? (
            <p className="font-body text-body-sm text-light-error">{dateError}</p>
          ) : (
            <p className="font-body text-label-sm text-light-on-surface-variant">
              Used to check attraction opening days &amp; weekend pacing
            </p>
          )}
        </div>
      </div>

      {/* Row 2: Travellers, Travel Group, Transportation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg pt-gutter-lg border-t border-light-outline-variant">
        {/* Travellers */}
        <div className="lg:col-span-4 flex flex-col gap-gutter-sm">
          <div className="flex items-baseline justify-between">
            <span className="font-label text-label-md text-light-on-surface">
              Number of travellers
            </span>
            <span className="font-mono text-label-md text-light-primary tabular-nums">
              {totalTravellers} total
            </span>
          </div>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex items-center justify-between rounded-DEFAULT border border-light-outline-variant bg-light-surface px-3 py-2">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-light-on-surface">Adults</span>
                <span className="font-body text-label-sm text-light-on-surface-variant">13+ yrs</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={isDiscovering}
                  aria-label="Decrease adults"
                  onClick={() =>
                    onChangeDraft((prev) => ({ ...prev, adults: Math.max(1, prev.adults - 1) }))
                  }
                  className="w-7 h-7 rounded-full hover:bg-light-surface-container-low flex items-center justify-center cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">remove</span>
                </button>
                <span className="font-mono text-mono-md tabular-nums w-5 text-center">
                  {draft.adults}
                </span>
                <button
                  type="button"
                  disabled={isDiscovering}
                  aria-label="Increase adults"
                  onClick={() =>
                    onChangeDraft((prev) => ({ ...prev, adults: Math.min(12, prev.adults + 1) }))
                  }
                  className="w-7 h-7 rounded-full hover:bg-light-surface-container-low flex items-center justify-center cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-DEFAULT border border-light-outline-variant bg-light-surface px-3 py-2">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-light-on-surface">Children</span>
                <span className="font-body text-label-sm text-light-on-surface-variant">0–12 yrs</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={isDiscovering}
                  aria-label="Decrease children"
                  onClick={() =>
                    onChangeDraft((prev) => ({
                      ...prev,
                      children: Math.max(0, prev.children - 1),
                    }))
                  }
                  className="w-7 h-7 rounded-full hover:bg-light-surface-container-low flex items-center justify-center cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">remove</span>
                </button>
                <span className="font-mono text-mono-md tabular-nums w-5 text-center">
                  {draft.children}
                </span>
                <button
                  type="button"
                  disabled={isDiscovering}
                  aria-label="Increase children"
                  onClick={() =>
                    onChangeDraft((prev) => ({
                      ...prev,
                      children: Math.min(8, prev.children + 1),
                    }))
                  }
                  className="w-7 h-7 rounded-full hover:bg-light-surface-container-low flex items-center justify-center cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Travel Group */}
        <div className="lg:col-span-4 flex flex-col gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface">Travel group</span>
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
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 border font-label text-label-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                    active
                      ? 'border-light-primary bg-light-primary-container text-light-on-primary-container'
                      : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container-low'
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
        <div className="lg:col-span-4 flex flex-col gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface">Transportation</span>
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
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 border font-label text-label-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                    active
                      ? 'border-light-primary bg-light-primary-container text-light-on-primary-container'
                      : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container-low'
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

      {/* Row 3: Budget + Flexibility */}
      <div className="pt-gutter-lg border-t border-light-outline-variant grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
        <div className="lg:col-span-7 flex flex-col gap-gutter-sm p-gutter-md rounded-lg bg-light-surface border border-light-outline-variant">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <label htmlFor="explore-budget-input" className="font-label text-label-md text-light-on-surface">
                Total trip budget (INR)
              </label>
              <span className="font-body text-label-sm text-light-on-surface-variant block">
                Covers all {totalTravellers} travellers · Fuel, meals, stays &amp; activities (est.)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-body-md text-light-on-surface-variant">₹</span>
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
                className="w-28 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-mono text-mono-md text-light-primary tabular-nums text-right focus:border-light-primary focus:outline-none"
              />
            </div>
          </div>
          <input
            type="range"
            aria-label="Total trip budget slider"
            min={2000}
            max={100000}
            step={500}
            disabled={isDiscovering}
            value={Math.min(100000, Math.max(2000, draft.budgetInr))}
            onChange={(e) => {
              onChangeDraft((prev) => ({ ...prev, budgetInr: Number(e.target.value) }));
              setBudgetError(null);
            }}
            className="w-full accent-light-primary cursor-pointer"
          />
          {budgetError && <p className="font-body text-body-sm text-light-error">{budgetError}</p>}
        </div>

        <div className="lg:col-span-5 flex flex-col gap-gutter-sm p-gutter-md rounded-lg bg-light-surface border border-light-outline-variant">
          <label className="inline-flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.budgetFlexible}
              disabled={isDiscovering}
              onChange={(e) =>
                onChangeDraft((prev) => ({ ...prev, budgetFlexible: e.target.checked }))
              }
              className="w-4 h-4 accent-light-primary rounded"
            />
            <span className="font-label text-label-md text-light-on-surface">
              Allow flexible budget range
            </span>
          </label>
          {draft.budgetFlexible ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Ceiling: ₹
                {Math.round(draft.budgetInr * (1 + draft.flexibleRangePct / 100)).toLocaleString(
                  'en-IN'
                )}
              </span>
              <div className="flex items-center gap-1.5">
                {[15, 20, 30].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    disabled={isDiscovering}
                    onClick={() =>
                      onChangeDraft((prev) => ({ ...prev, flexibleRangePct: pct }))
                    }
                    className={`rounded-full px-2.5 py-1 font-mono text-label-sm border cursor-pointer ${
                      draft.flexibleRangePct === pct
                        ? 'border-light-primary bg-light-primary-container text-light-on-primary-container'
                        : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant'
                    }`}
                  >
                    +{pct}%
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Prioritizing options close to ₹{draft.budgetInr.toLocaleString('en-IN')}.
            </p>
          )}
        </div>
      </div>

      {/* Row 4: Interests & Travel Preferences */}
      <div className="pt-gutter-lg border-t border-light-outline-variant grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-7 flex flex-col gap-gutter-sm">
          <div className="flex items-baseline justify-between">
            <span className="font-label text-label-md text-light-on-surface">
              Travel interests
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Select all that apply
            </span>
          </div>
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
                  className={`rounded-full px-3 py-1.5 border font-label text-label-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                    active
                      ? 'border-light-primary bg-light-primary-container text-light-on-primary-container'
                      : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container-low'
                  }`}
                >
                  {interest}
                </button>
              );
            })}
          </div>
          {interestsError && (
            <p className="font-body text-body-sm text-light-error">{interestsError}</p>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface">
            Travel preferences
          </span>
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
                  className={`rounded-full px-3 py-1.5 border font-label text-label-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                    active
                      ? 'border-light-primary bg-light-primary-container text-light-on-primary-container'
                      : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container-low'
                  }`}
                >
                  {pref}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Feedback & CTA */}
      {errorMessage && (
        <div
          role="alert"
          className="p-gutter-md rounded-lg bg-light-error/10 border border-light-error text-light-error font-body text-body-sm"
        >
          {errorMessage}
        </div>
      )}

      {isDiscovering && (
        <div
          role="status"
          aria-live="polite"
          className="p-gutter-md rounded-lg bg-light-surface border border-light-outline-variant flex items-center gap-3"
        >
          <span
            className="material-symbols-outlined text-[20px] text-light-primary animate-spin shrink-0"
            aria-hidden="true"
          >
            progress_activity
          </span>
          <div className="flex flex-col">
            <span className="font-title text-title-md text-light-on-surface">
              {progressMessage}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Verifying real destinations, road distances, and attractions via Google Maps.
            </span>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Distances &amp; places verified via Google Maps; budgets are illustrative planning estimates.
        </p>

        <button
          id="discover-my-trips-btn"
          type="submit"
          disabled={isDiscovering || !isMapsReady}
          className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-xl py-3.5 font-label text-label-lg transition-colors duration-state-change hover:bg-light-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <span
            className={`material-symbols-outlined text-[18px] ${isDiscovering ? 'animate-spin' : ''}`}
            aria-hidden="true"
          >
            {isDiscovering ? 'progress_activity' : 'explore'}
          </span>
          <span>
            {isDiscovering
              ? 'Discovering Nearby Trips...'
              : !isMapsReady
                ? 'Loading Google Maps...'
                : 'Discover My Trips'}
          </span>
        </button>
      </div>
    </form>
  );
}
