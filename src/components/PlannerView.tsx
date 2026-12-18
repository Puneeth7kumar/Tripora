import { useEffect, useRef, useState } from 'react';
import { QUICK_PICK_DESTINATIONS, resolveDestinationImage } from '../data/triporaData';
import type { PlannerDraft, SelectedLocation, TravelStyle, TripItinerary } from '../types/tripora';
import {
  generateItineraryStream,
  RequestCancelledError,
  type StreamDayPreview,
} from '../utils/itineraryClient';
import { LocationAutocompleteInput } from './LocationAutocompleteInput';
import { SafeImage } from './SafeImage';

interface PlannerViewProps {
  draft: PlannerDraft;
  onUpdateDraft: (updater: (prev: PlannerDraft) => PlannerDraft) => void;
  onItineraryGenerated: (itinerary: TripItinerary) => void;
  onViewGeneratedItinerary: () => void;
}

const TRAVEL_STYLES: Array<{ name: TravelStyle; desc: string }> = [
  { name: 'Budget', desc: 'Smart stays, public transit, and local eateries.' },
  { name: 'Comfort', desc: 'Boutique stays, private transfers, unhurried pace.' },
  { name: 'Premium', desc: 'Heritage estates, curated dining, private guides.' },
  { name: 'Luxury', desc: 'Iconic sanctuaries, bespoke access, chauffeur service.' },
];

const INTEREST_OPTIONS = [
  'Nature',
  'Food',
  'Relaxation',
  'Adventure',
  'Beaches',
  'Culture',
  'Shopping',
];

function parseDateMs(dateStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d);
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return utc;
}

function formatDurationSummary(departDate: string, returnDate: string): string {
  const startMs = parseDateMs(departDate);
  const endMs = parseDateMs(returnDate);
  if (startMs === null || endMs === null || endMs < startMs) {
    return 'Select valid dates';
  }
  const diff = Math.round((endMs - startMs) / (1000 * 60 * 60 * 24));
  const days = diff === 0 ? 1 : diff;
  const start = new Date(startMs);
  const end = new Date(endMs);
  const startDay = start.getUTCDate();
  const endDay = end.getUTCDate();
  const startMonth = start.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
  const endMonth = end.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
  const datePart =
    startMonth === endMonth
      ? `${startDay}–${endDay} ${startMonth}`
      : `${startDay} ${startMonth}–${endDay} ${endMonth}`;
  return `${datePart} · ${days} ${days === 1 ? 'day' : 'days'}`;
}

function areLocationsEqual(a: SelectedLocation, b: SelectedLocation): boolean {
  if (a.placeId && b.placeId && a.placeId === b.placeId) {
    return true;
  }
  const normA = a.displayName.trim().toLowerCase();
  const normB = b.displayName.trim().toLowerCase();
  return Boolean(normA && normB && normA === normB);
}

export function PlannerView({
  draft,
  onUpdateDraft,
  onItineraryGenerated,
  onViewGeneratedItinerary,
}: PlannerViewProps) {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [originError, setOriginError] = useState<string | null>(null);
  const [destError, setDestError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [interestsError, setInterestsError] = useState<string | null>(null);
  const [destAutoTrigger, setDestAutoTrigger] = useState(0);

  const [isGenerating, setIsGenerating] = useState(false);
  const [progressMessage, setProgressMessage] = useState<string>(
    'Understanding your travel preferences...'
  );
  const [streamedTitle, setStreamedTitle] = useState<string | null>(null);
  const [streamedDays, setStreamedDays] = useState<StreamDayPreview[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);

  const isSubmittingRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const coverPreview = draft.coverImage
    ? { image: draft.coverImage, alt: `Preview of ${draft.destination}` }
    : resolveDestinationImage(draft.destination);

  const validateStep1 = (): boolean => {
    let nextOriginError: string | null = null;
    let nextDestError: string | null = null;
    let nextDateError: string | null = null;

    if (!draft.originLocation) {
      nextOriginError = 'Please select a starting location from the suggestions.';
    }
    if (!draft.destinationLocation) {
      nextDestError = 'Please select a destination from the suggestions.';
    } else if (
      draft.originLocation &&
      areLocationsEqual(draft.originLocation, draft.destinationLocation)
    ) {
      nextDestError = 'Starting location and destination cannot be the same.';
    }

    const startMs = parseDateMs(draft.departDate);
    const endMs = parseDateMs(draft.returnDate);
    if (startMs === null || endMs === null) {
      nextDateError = 'Please select valid departure and return dates.';
    } else if (endMs < startMs) {
      nextDateError = 'Return date must be on or after the departure date.';
    } else {
      const diff = Math.round((endMs - startMs) / (1000 * 60 * 60 * 24));
      if (diff > 7) {
        nextDateError = 'Tripora currently plans trips up to 7 days. Please shorten the date range.';
      }
    }

    setOriginError(nextOriginError);
    setDestError(nextDestError);
    setDateError(nextDateError);
    return !nextOriginError && !nextDestError && !nextDateError;
  };

  const validateStep3 = (): boolean => {
    if (draft.interests.length === 0) {
      setInterestsError('Please select at least one travel interest.');
      return false;
    }
    setInterestsError(null);
    return true;
  };

  const goToStep = (step: 1 | 2 | 3) => {
    if (isSubmittingRef.current || isGenerating) return;
    if (step > 1 && !validateStep1()) return;
    setCurrentStep(step);
  };

  const toggleInterest = (interest: string) => {
    if (isSubmittingRef.current || isGenerating) return;
    onUpdateDraft((prev) => {
      const exists = prev.interests.includes(interest);
      const nextInterests = exists
        ? prev.interests.filter((item) => item !== interest)
        : [...prev.interests, interest];
      if (nextInterests.length > 0) {
        setInterestsError(null);
      }
      return {
        ...prev,
        interests: nextInterests,
      };
    });
  };

  const handleCancelGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const runGeneration = async () => {
    if (isSubmittingRef.current) return;

    if (!validateStep1()) {
      setCurrentStep(1);
      return;
    }
    if (!validateStep3()) {
      setCurrentStep(3);
      return;
    }

    isSubmittingRef.current = true;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsGenerating(true);
    setApiError(null);
    setCancelNotice(null);
    setStreamedTitle(null);
    setStreamedDays([]);
    setProgressMessage('Understanding your travel preferences...');

    const originLabel = draft.originLocation?.displayName || draft.origin.trim();
    const destLabel = draft.destinationLocation?.displayName || draft.destination.trim();

    try {
      const result = await generateItineraryStream(
        {
          origin: originLabel,
          destination: destLabel,
          originLocation: draft.originLocation,
          destinationLocation: draft.destinationLocation,
          departDate: draft.departDate,
          returnDate: draft.returnDate,
          travelers: draft.travelers,
          totalBudget: draft.totalBudget,
          style: draft.style,
          interests: draft.interests,
          transport: draft.transport,
          accommodation: draft.accommodation,
        },
        controller.signal,
        {
          onProgress: (message) => {
            setProgressMessage(message);
          },
          onPartialTitle: (title) => {
            setStreamedTitle(title);
          },
          onPartialDay: (day) => {
            setStreamedDays((prev) =>
              prev.some((d) => d.dayNumber === day.dayNumber) ? prev : [...prev, day]
            );
          },
        }
      );

      const aiData = result.itinerary;
      const daysCount = result.daysCount;
      const resolved = resolveDestinationImage(destLabel);

      const newItinerary: TripItinerary = {
        id: `trip-${Date.now()}`,
        title: aiData.title || `${destLabel} Journey`,
        subtitleRegion: aiData.subtitleRegion || `Curated Journey · ${destLabel}`,
        tripSummary:
          typeof aiData.tripSummary === 'string' && aiData.tripSummary.trim()
            ? aiData.tripSummary.trim()
            : undefined,
        destination: destLabel,
        origin: originLabel,
        originLocation: draft.originLocation || undefined,
        destinationLocation: draft.destinationLocation || undefined,
        departDate: draft.departDate,
        returnDate: draft.returnDate,
        distanceLabel: aiData.distanceLabel || `From ${originLabel}`,
        dateRangeLabel: formatDurationSummary(draft.departDate, draft.returnDate),
        daysCount,
        travelers: draft.travelers,
        totalBudget: draft.totalBudget,
        style: draft.style,
        interests: [...draft.interests],
        transportPreference: draft.transport,
        accommodationPreference: draft.accommodation,
        coverImage: draft.coverImage || resolved.image,
        coverAlt: resolved.alt,
        waypoints:
          Array.isArray(aiData.waypoints) && aiData.waypoints.length >= 2
            ? aiData.waypoints.slice(0, 4)
            : [draft.destination, 'Scenic Ridge', 'Old Town', 'Return'],
        localDistanceLabel: aiData.localDistanceLabel || '~120 km local',
        budget: aiData.budget,
        suggestedStay: aiData.suggestedStay,
        transportation: aiData.transportation,
        days: aiData.days.map((day: any, dIdx: number) => ({
          dayNumber: day.dayNumber || dIdx + 1,
          tabLabel: day.tabLabel || `Day ${dIdx + 1}`,
          dateLabel: day.dateLabel || `Day ${dIdx + 1}`,
          title: day.title || `Day ${dIdx + 1} Exploration`,
          locationLabel: day.locationLabel || draft.destination,
          dailyBudget: day.dailyBudget,
          stops: (day.stops || []).map((stop: any, sIdx: number) => ({
            id: `d${dIdx + 1}-s${sIdx + 1}-${Date.now()}`,
            period: stop.period || 'Morning',
            time: stop.time || '09:30',
            durationOrTransit: stop.durationOrTransit || '2h 00m',
            title: stop.title || 'Local exploration',
            description: stop.description || '',
            costLabel: stop.costLabel || 'Est. variable',
            image: sIdx === 0 && dIdx === 0 ? draft.coverImage || resolved.image : undefined,
            imageAlt: sIdx === 0 && dIdx === 0 ? resolved.alt : undefined,
            visited: false,
          })),
        })),
        saved: false,
        createdAt: new Date().toISOString(),
      };

      onItineraryGenerated(newItinerary);
      onViewGeneratedItinerary();
    } catch (err: unknown) {
      if (err instanceof RequestCancelledError) {
        setCancelNotice('Trip generation cancelled. Adjust your preferences and try again when ready.');
      } else {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to generate itinerary right now. Please check your connection and try again.';
        setApiError(message);
      }
    } finally {
      isSubmittingRef.current = false;
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runGeneration();
  };

  return (
    <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-12 md:py-16">
      {/* Page Heading + Stepper Progress Indicator */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-lg pb-10 border-b border-light-outline-variant mb-10">
        <div className="flex flex-col gap-gutter-xs max-w-xl">
          <span className="font-label text-label-md uppercase tracking-widest text-light-primary">
            AI Trip Planner
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-md text-light-on-surface text-balance">
            Design your next journey
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Share your dates, pace, and interests. Tripora structures a balanced day-by-day route with illustrative budget estimates (not verified live prices).
          </p>
        </div>

        {/* 3-Step Progress Indicator */}
        <nav aria-label="Trip creation steps" className="flex flex-wrap items-center gap-gutter-sm sm:gap-gutter-md">
          {[
            { num: 1 as const, label: 'Route & Dates' },
            { num: 2 as const, label: 'Budget & Style' },
            { num: 3 as const, label: 'Preferences' },
          ].map((step, idx) => {
            const active = currentStep === step.num;
            const completed = currentStep > step.num;
            return (
              <div key={step.num} className="flex items-center gap-gutter-sm sm:gap-gutter-md">
                {idx > 0 && <span className="w-4 h-px bg-light-outline-variant hidden sm:block" aria-hidden="true" />}
                <button
                  type="button"
                  disabled={isGenerating}
                  aria-current={active ? 'step' : undefined}
                  onClick={() => goToStep(step.num)}
                  className={`inline-flex items-center gap-gutter-xs rounded-full px-gutter-md py-2 font-label text-label-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                    active
                      ? 'bg-light-primary text-light-on-primary'
                      : completed
                        ? 'bg-light-primary-container text-light-on-primary-container border border-light-primary'
                        : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  <span className="font-mono text-mono-md">{step.num}</span>
                  <span>{step.label}</span>
                </button>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Split Workspace: 7-col Form + 5-col Live Trip Brief */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left Column: Multi-Step Form */}
        <form
          id="planner-form"
          noValidate
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl shadow-sm flex flex-col gap-gutter-xl"
        >
          {/* STEP 1: Route, Dates & Travellers */}
          {currentStep === 1 && (
            <div className="flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Where and when are you traveling?
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Enter your starting city, destination, travel dates, and party size.
                </p>
              </div>

              {/* Origin & Destination */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <LocationAutocompleteInput
                  id="origin-input"
                  label="Starting location"
                  icon="trip_origin"
                  placeholder="City, town, or airport"
                  value={draft.origin}
                  selectedLocation={draft.originLocation}
                  error={originError}
                  disabled={isGenerating}
                  onInputChange={(val) => {
                    onUpdateDraft((prev) => ({
                      ...prev,
                      origin: val,
                      originLocation: null,
                    }));
                    setOriginError(null);
                  }}
                  onSelectLocation={(loc) => {
                    onUpdateDraft((prev) => ({
                      ...prev,
                      origin: loc.displayName,
                      originLocation: loc,
                    }));
                    setOriginError(null);
                    if (
                      draft.destinationLocation &&
                      areLocationsEqual(loc, draft.destinationLocation)
                    ) {
                      setDestError('Starting location and destination cannot be the same.');
                    } else {
                      setDestError(null);
                    }
                  }}
                  onClear={() => {
                    onUpdateDraft((prev) => ({
                      ...prev,
                      origin: '',
                      originLocation: null,
                    }));
                    setOriginError(null);
                  }}
                />

                <LocationAutocompleteInput
                  id="dest-input"
                  label="Destination"
                  icon="location_on"
                  iconClassName="text-light-primary"
                  placeholder="City, region, country, or airport"
                  value={draft.destination}
                  selectedLocation={draft.destinationLocation}
                  error={destError}
                  disabled={isGenerating}
                  autoTriggerToken={destAutoTrigger}
                  onInputChange={(val) => {
                    onUpdateDraft((prev) => ({
                      ...prev,
                      destination: val,
                      destinationLocation: null,
                      coverImage: undefined,
                    }));
                    setDestError(null);
                  }}
                  onSelectLocation={(loc) => {
                    onUpdateDraft((prev) => ({
                      ...prev,
                      destination: loc.displayName,
                      destinationLocation: loc,
                      coverImage: undefined,
                    }));
                    if (
                      draft.originLocation &&
                      areLocationsEqual(draft.originLocation, loc)
                    ) {
                      setDestError('Starting location and destination cannot be the same.');
                    } else {
                      setDestError(null);
                    }
                  }}
                  onClear={() => {
                    onUpdateDraft((prev) => ({
                      ...prev,
                      destination: '',
                      destinationLocation: null,
                      coverImage: undefined,
                    }));
                    setDestError(null);
                  }}
                />
              </div>

              {/* Quick Destination Suggestions */}
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="font-label text-label-sm text-light-on-surface-variant">Quick pick:</span>
                {QUICK_PICK_DESTINATIONS.map((pick) => {
                  const active = draft.destination.toLowerCase().includes(pick.label.toLowerCase());
                  return (
                    <button
                      key={pick.label}
                      type="button"
                      onClick={() => {
                        setDestError(null);
                        onUpdateDraft((prev) => ({
                          ...prev,
                          destination: pick.fullName,
                          destinationLocation: null,
                          coverImage: pick.image,
                        }));
                        setDestAutoTrigger((t) => t + 1);
                      }}
                      className={`rounded-full px-gutter-md py-1 font-label text-label-md transition-colors cursor-pointer ${
                        active
                          ? 'bg-light-primary-container text-light-on-primary-container border border-light-primary'
                          : 'bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low'
                      }`}
                    >
                      <span>{pick.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Dates & Travelers */}
              <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="depart-date" className="font-label text-label-md text-light-on-surface">
                      Departure date
                    </label>
                    <input
                      id="depart-date"
                      type="date"
                      value={draft.departDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        onUpdateDraft((prev) => ({ ...prev, departDate: val }));
                        setDateError(null);
                      }}
                      className="w-full rounded-DEFAULT border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="return-date" className="font-label text-label-md text-light-on-surface">
                      Return date
                    </label>
                    <input
                      id="return-date"
                      type="date"
                      min={draft.departDate || undefined}
                      value={draft.returnDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        onUpdateDraft((prev) => ({ ...prev, returnDate: val }));
                        setDateError(null);
                      }}
                      className="w-full rounded-DEFAULT border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-light-on-surface">Travelers</span>
                    <div className="flex items-center justify-between rounded-DEFAULT border border-light-outline-variant bg-light-surface px-gutter-sm py-1.5">
                      <button
                        type="button"
                        aria-label="Decrease travelers"
                        onClick={() =>
                          onUpdateDraft((prev) => ({
                            ...prev,
                            travelers: Math.max(1, prev.travelers - 1),
                          }))
                        }
                        className="w-8 h-8 rounded-full hover:bg-light-surface-container-low flex items-center justify-center text-light-on-surface cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          remove
                        </span>
                      </button>
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                        {draft.travelers}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase travelers"
                        onClick={() =>
                          onUpdateDraft((prev) => ({
                            ...prev,
                            travelers: Math.min(12, prev.travelers + 1),
                          }))
                        }
                        className="w-8 h-8 rounded-full hover:bg-light-surface-container-low flex items-center justify-center text-light-on-surface cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          add
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
                {dateError && (
                  <p className="font-body text-body-sm text-light-error">{dateError}</p>
                )}
              </div>

              <div className="flex items-center justify-end pt-gutter-md border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="inline-flex items-center justify-center gap-gutter-xs rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-lg transition-colors duration-state-change hover:bg-light-on-primary-container cursor-pointer"
                >
                  <span>Continue to Budget &amp; Style</span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Budget & Travel Style */}
          {currentStep === 2 && (
            <div className="flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Set your budget and travel style
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Used to calibrate stay recommendations, dining, and daily pacing across your group.
                </p>
              </div>

              {/* Total Budget Range Slider */}
              <div className="flex flex-col gap-gutter-sm p-gutter-lg rounded-lg bg-light-surface border border-light-outline-variant">
                <div className="flex items-baseline justify-between gap-gutter-sm">
                  <div>
                    <label htmlFor="budget-slider" className="font-label text-label-md text-light-on-surface block">
                      Illustrative total budget
                    </label>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      For all {draft.travelers} {draft.travelers === 1 ? 'traveler' : 'travelers'} · Estimated, not live prices
                    </span>
                  </div>
                  <span className="font-mono text-title-lg text-light-primary tabular-nums shrink-0">
                    ₹{draft.totalBudget.toLocaleString('en-IN')}
                  </span>
                </div>
                <input
                  id="budget-slider"
                  type="range"
                  min={15000}
                  max={300000}
                  step={2500}
                  value={draft.totalBudget}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({ ...prev, totalBudget: Number(e.target.value) }))
                  }
                  className="w-full accent-light-primary cursor-pointer"
                />
                <div className="flex items-center justify-between font-mono text-label-sm text-light-on-surface-variant">
                  <span>₹15,000</span>
                  <span>₹1,50,000</span>
                  <span>₹3,00,000</span>
                </div>
              </div>

              {/* Travel Style Cards */}
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-md text-light-on-surface">Travel style</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md" role="radiogroup" aria-label="Travel style">
                  {TRAVEL_STYLES.map((style) => {
                    const active = draft.style === style.name;
                    return (
                      <button
                        key={style.name}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onUpdateDraft((prev) => ({ ...prev, style: style.name }))}
                        className={`text-left p-gutter-md rounded-lg border transition-colors flex flex-col gap-gutter-xs cursor-pointer ${
                          active
                            ? 'border-light-primary bg-light-primary-container'
                            : 'border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low'
                        }`}
                      >
                        <span
                          className={`font-title text-title-md ${
                            active ? 'text-light-on-primary-container' : 'text-light-on-surface'
                          }`}
                        >
                          {style.name}
                        </span>
                        <span
                          className={`font-body text-body-sm ${
                            active ? 'text-light-on-primary-container' : 'text-light-on-surface-variant'
                          }`}
                        >
                          {style.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-gutter-md border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="inline-flex items-center justify-center gap-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface px-gutter-md py-2.5 font-label text-label-lg hover:bg-light-surface-container-low transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_back
                  </span>
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="inline-flex items-center justify-center gap-gutter-xs rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-lg hover:bg-light-on-primary-container transition-colors cursor-pointer"
                >
                  <span>Continue to Preferences</span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Interests, Transport & Accommodation */}
          {currentStep === 3 && (
            <div className="flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Tailor your interests and logistics
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Select what draws you most so Tripora can prioritize the right stops.
                </p>
              </div>

              {/* Interests */}
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-md text-light-on-surface">Interests</span>
                <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Travel interests">
                  {INTEREST_OPTIONS.map((interest) => {
                    const active = draft.interests.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        disabled={isGenerating}
                        aria-pressed={active}
                        onClick={() => toggleInterest(interest)}
                        className={`rounded-full px-gutter-md py-gutter-sm font-label text-label-md transition-colors cursor-pointer disabled:opacity-60 ${
                          active
                            ? 'bg-light-primary-container border border-light-primary text-light-on-primary-container'
                            : 'bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low'
                        }`}
                      >
                        <span>{interest}</span>
                      </button>
                    );
                  })}
                </div>
                {interestsError && (
                  <p className="font-body text-body-sm text-light-error">{interestsError}</p>
                )}
              </div>

              {/* Transport & Accommodation Preferences */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="transport-select" className="font-label text-label-md text-light-on-surface">
                    Transportation preference
                  </label>
                  <select
                    id="transport-select"
                    disabled={isGenerating}
                    value={draft.transport}
                    onChange={(e) => onUpdateDraft((prev) => ({ ...prev, transport: e.target.value }))}
                    className="w-full rounded-DEFAULT border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none disabled:opacity-60"
                  >
                    <option>Private car / SUV</option>
                    <option>Train + local cab</option>
                    <option>Flight + private transfer</option>
                    <option>Self-drive</option>
                  </select>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="stay-select" className="font-label text-label-md text-light-on-surface">
                    Accommodation preference
                  </label>
                  <select
                    id="stay-select"
                    disabled={isGenerating}
                    value={draft.accommodation}
                    onChange={(e) => onUpdateDraft((prev) => ({ ...prev, accommodation: e.target.value }))}
                    className="w-full rounded-DEFAULT border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none disabled:opacity-60"
                  >
                    <option>Heritage estate / Boutique stay</option>
                    <option>Luxury resort</option>
                    <option>Design hotel</option>
                    <option>Cozy homestay</option>
                  </select>
                </div>
              </div>

              {/* Progressive Streaming Status + Cancel */}
              {isGenerating && (
                <div
                  role="status"
                  aria-live="polite"
                  className="p-gutter-lg rounded-lg bg-light-surface border border-light-outline-variant flex flex-col gap-gutter-sm"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm">
                      <span
                        className="material-symbols-outlined text-[20px] text-light-primary animate-spin shrink-0"
                        aria-hidden="true"
                      >
                        progress_activity
                      </span>
                      <span className="font-title text-title-md text-light-on-surface">
                        {progressMessage}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelGeneration}
                      className="inline-flex items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-1.5 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low transition-colors self-start sm:self-auto cursor-pointer"
                    >
                      <span>Cancel</span>
                    </button>
                  </div>

                  {(streamedTitle || streamedDays.length > 0) && (
                    <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-xs">
                      {streamedTitle && (
                        <p className="font-display text-title-lg text-light-primary">
                          {streamedTitle}
                        </p>
                      )}
                      {streamedDays.map((day) => (
                        <div
                          key={day.dayNumber}
                          className="flex items-center justify-between gap-gutter-sm font-body text-body-sm text-light-on-surface-variant"
                        >
                          <span>
                            Day {day.dayNumber} · {day.title}
                          </span>
                          <span className="font-mono text-label-sm tabular-nums shrink-0">
                            {day.locationLabel ? `${day.locationLabel} · ` : ''}
                            {day.stopsCount} {day.stopsCount === 1 ? 'stop' : 'stops'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {cancelNotice && !isGenerating && (
                <div className="p-gutter-md rounded-lg bg-light-surface border border-light-outline-variant text-light-on-surface-variant font-body text-body-sm">
                  {cancelNotice}
                </div>
              )}

              {apiError && !isGenerating && (
                <div
                  role="alert"
                  className="p-gutter-md rounded-lg bg-light-error/10 border border-light-error flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
                >
                  <span className="text-light-error font-body text-body-sm">{apiError}</span>
                  <button
                    type="button"
                    onClick={runGeneration}
                    className="inline-flex items-center justify-center rounded-full border border-light-error px-gutter-md py-1.5 font-label text-label-md text-light-error hover:bg-light-error/10 transition-colors shrink-0 self-start sm:self-auto cursor-pointer"
                  >
                    <span>Retry generation</span>
                  </button>
                </div>
              )}

              {/* Final Generate Action */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => goToStep(2)}
                  className="inline-flex items-center justify-center gap-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface px-gutter-md py-2.5 font-label text-label-lg hover:bg-light-surface-container-low transition-colors self-start sm:self-auto cursor-pointer disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_back
                  </span>
                  <span>Back</span>
                </button>

                <button
                  id="generate-trip-btn"
                  type="submit"
                  disabled={isGenerating}
                  aria-busy={isGenerating}
                  className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-xl py-3.5 font-label text-label-lg transition-colors duration-state-change hover:bg-light-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  <span
                    className={`material-symbols-outlined text-[18px] ${isGenerating ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  >
                    {isGenerating ? 'progress_activity' : 'auto_awesome'}
                  </span>
                  <span>{isGenerating ? 'Generating itinerary...' : 'Generate My Trip'}</span>
                </button>
              </div>
            </div>
          )}
        </form>

        {/* Right Column: Live Trip Brief Summary Card */}
        <aside className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl overflow-hidden shadow-sm lg:sticky lg:top-24">
          <div className="relative aspect-[16/10] bg-light-surface-container overflow-hidden">
            <SafeImage
              src={coverPreview.image}
              alt={coverPreview.alt}
              fallbackLabel={draft.destination || 'Destination'}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-deep-charcoal/85 via-deep-charcoal/30 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-gutter-sm">
              <div>
                <span className="font-label text-label-sm uppercase tracking-widest text-soft-sage block">
                  Trip Brief
                </span>
                <h2 className="font-display text-display-md-mobile text-pure-white">
                  {draft.destinationLocation?.displayName || draft.destination.trim() || 'Destination'}
                </h2>
              </div>
            </div>
          </div>

          <div className="p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
            <div className="grid grid-cols-2 gap-gutter-md pb-gutter-md border-b border-light-outline-variant">
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant block">From</span>
                <span className="font-body text-body-md text-light-on-surface">
                  {draft.originLocation?.displayName || draft.origin.trim() || 'Origin'}
                </span>
              </div>
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant block">Duration</span>
                <span className="font-mono text-mono-md text-light-on-surface">
                  {formatDurationSummary(draft.departDate, draft.returnDate)}
                </span>
              </div>
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant block">Party &amp; Style</span>
                <span className="font-body text-body-md text-light-on-surface">
                  {draft.travelers} {draft.travelers === 1 ? 'traveler' : 'travelers'} · {draft.style}
                </span>
              </div>
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant block">
                  Total Budget (Est.)
                </span>
                <span className="font-mono text-mono-md text-light-primary tabular-nums">
                  ₹{draft.totalBudget.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">Focus &amp; Logistics</span>
              <p className="font-body text-body-sm text-light-on-surface">
                {draft.interests.length > 0 ? draft.interests.join(' · ') : 'Select at least one interest'}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {draft.transport} · {draft.accommodation}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
