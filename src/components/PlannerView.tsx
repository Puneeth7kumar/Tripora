import { useEffect, useRef, useState } from 'react';
import heroFjordImg from '../assets/images/hero_alpine_fjord_sunrise_1797826620598.jpg';
import { QUICK_PICK_DESTINATIONS, resolveDestinationImage } from '../data/triporaData';
import type { PlannerDraft, SelectedLocation, TravelStyle, TripItinerary } from '../types/tripora';
import {
  generateItineraryStream,
  RequestCancelledError,
  type StreamDayPreview,
} from '../utils/itineraryClient';
import { LocationAutocompleteInput } from './LocationAutocompleteInput';
import { SafeImage } from './SafeImage';
import { AlertBanner, Button, FieldLabel, IconButton, SelectField } from './ui';

interface PlannerViewProps {
  draft: PlannerDraft;
  onUpdateDraft: (updater: (prev: PlannerDraft) => PlannerDraft) => void;
  onItineraryGenerated: (itinerary: TripItinerary) => void;
  onViewGeneratedItinerary: () => void;
}

const TRAVEL_STYLES: Array<{
  name: TravelStyle;
  icon: string;
  desc: string;
  cue: string;
}> = [
  {
    name: 'Budget',
    icon: 'backpack',
    desc: 'Smart stays, scenic rail or public transit, and local eateries.',
    cue: 'Value-first',
  },
  {
    name: 'Comfort',
    icon: 'weekend',
    desc: 'Boutique stays, private transfers, and an unhurried daily pace.',
    cue: 'Balanced rhythm',
  },
  {
    name: 'Premium',
    icon: 'villa',
    desc: 'Heritage estates, curated regional dining, and private guides.',
    cue: 'Elevated craft',
  },
  {
    name: 'Luxury',
    icon: 'hotel_class',
    desc: 'Iconic sanctuaries, bespoke access, and seamless chauffeur travel.',
    cue: 'Flagship stays',
  },
];

const INTEREST_OPTIONS: Array<{ label: string; icon: string }> = [
  { label: 'Nature', icon: 'forest' },
  { label: 'Food', icon: 'restaurant' },
  { label: 'Relaxation', icon: 'spa' },
  { label: 'Adventure', icon: 'hiking' },
  { label: 'Beaches', icon: 'beach_access' },
  { label: 'Culture', icon: 'museum' },
  { label: 'Shopping', icon: 'shopping_bag' },
];

const STEP_META = [
  { num: 1 as const, code: '01', label: 'Route & Dates', shortLabel: 'Route' },
  { num: 2 as const, code: '02', label: 'Budget & Style', shortLabel: 'Budget' },
  { num: 3 as const, code: '03', label: 'Preferences', shortLabel: 'Preferences' },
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

function getDaysCount(departDate: string, returnDate: string): number | null {
  const startMs = parseDateMs(departDate);
  const endMs = parseDateMs(returnDate);
  if (startMs === null || endMs === null || endMs < startMs) {
    return null;
  }
  const diff = Math.round((endMs - startMs) / (1000 * 60 * 60 * 24));
  return diff === 0 ? 1 : diff;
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
    ? { image: draft.coverImage, alt: `Preview of ${draft.destination || 'destination'}` }
    : resolveDestinationImage(draft.destination || 'Coorg, Karnataka');

  const daysCountValue = getDaysCount(draft.departDate, draft.returnDate);
  const perTravelerBudget = Math.round(draft.totalBudget / Math.max(1, draft.travelers));
  const perDayBudget =
    daysCountValue && daysCountValue > 0 ? Math.round(draft.totalBudget / daysCountValue) : null;
  const budgetSliderPct = Math.min(
    100,
    Math.max(0, ((draft.totalBudget - 15000) / (300000 - 15000)) * 100)
  );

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

  const handleSwapLocations = () => {
    if (isGenerating || (!draft.origin && !draft.destination)) return;
    onUpdateDraft((prev) => ({
      ...prev,
      origin: prev.destination,
      originLocation: prev.destinationLocation,
      destination: prev.origin,
      destinationLocation: prev.originLocation,
      coverImage: undefined,
    }));
    setOriginError(null);
    setDestError(null);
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
        setCancelNotice(
          'Trip generation cancelled. Adjust your preferences and try again when ready.'
        );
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

  const routeReady = Boolean(draft.originLocation && draft.destinationLocation);
  const displayOrigin = draft.originLocation?.displayName || draft.origin.trim() || 'Select origin';
  const displayDestination =
    draft.destinationLocation?.displayName || draft.destination.trim() || 'Choose destination';

  return (
    <section className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 pt-8 md:pt-12 pb-16 md:pb-24">
      {/* =====================================================================
          TOP EDITORIAL HEADER & 3-STEP PROGRESSION RAIL
         ===================================================================== */}
      <header className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 pb-8 md:pb-10 border-b border-hairline mb-8 md:mb-10">
        <div className="flex flex-col gap-3 max-w-2xl">
          <div className="inline-flex items-center gap-3">
            <span className="w-6 h-px bg-accent" aria-hidden="true" />
            <span className="font-label text-label-sm uppercase tracking-[0.18em] text-accent">
              AI Trip Atelier
            </span>
          </div>
          <h1 className="font-display text-[34px] leading-[40px] sm:text-[42px] sm:leading-[48px] tracking-[-0.025em] text-ink text-balance">
            Design your next journey
          </h1>
          <p className="font-body text-body-lg text-ink-secondary text-pretty">
            Compose a calm, geographically logical itinerary with day-by-day pacing and illustrative budget estimates—crafted around your dates and travel style.
          </p>
        </div>

        {/* Architectural Segmented Stepper */}
        <nav
          aria-label="Trip creation steps"
          className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 p-1.5 rounded-xl bg-subtle border border-hairline self-start xl:self-auto"
        >
          {STEP_META.map((step) => {
            const active = currentStep === step.num;
            const completed = currentStep > step.num;
            return (
              <button
                key={step.num}
                type="button"
                disabled={isGenerating}
                aria-current={active ? 'step' : undefined}
                onClick={() => goToStep(step.num)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 font-label text-label-md transition-all duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 ${
                  active
                    ? 'bg-surface text-ink shadow-xs border border-hairline font-semibold'
                    : completed
                      ? 'text-accent hover:bg-surface/60 border border-transparent'
                      : 'text-ink-secondary hover:text-ink border border-transparent'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full inline-flex items-center justify-center font-mono text-[11px] tabular-nums transition-colors ${
                    active
                      ? 'bg-accent text-accent-ink'
                      : completed
                        ? 'bg-accent-soft text-accent-soft-ink'
                        : 'bg-muted text-ink-secondary'
                  }`}
                >
                  {completed ? (
                    <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                      check
                    </span>
                  ) : (
                    step.num
                  )}
                </span>
                <span className="hidden sm:inline">{step.label}</span>
                <span className="sm:hidden">{step.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* =====================================================================
          SPLIT STUDIO WORKSPACE: 7-COL FORM + 5-COL LIVE JOURNEY DOSSIER
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-12 items-start">
        {/* Left Column: Multi-Step Editorial Planner Form */}
        <form
          id="planner-form"
          noValidate
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-surface border border-hairline rounded-2xl p-6 sm:p-8 lg:p-10 shadow-sm flex flex-col gap-8"
        >
          {/* -----------------------------------------------------------------
              STEP 1: ROUTE, DATES & TRAVELERS
             ----------------------------------------------------------------- */}
          {currentStep === 1 && (
            <div key="step-1" className="animate-tripora-fade-up flex flex-col gap-8">
              <div className="flex flex-col gap-1.5">
                <span className="font-mono text-mono-md text-accent tabular-nums">
                  01 · Route &amp; Dates
                </span>
                <h2 className="font-display text-[26px] leading-[32px] sm:text-[30px] sm:leading-[36px] tracking-[-0.02em] text-ink">
                  Where and when are you traveling?
                </h2>
                <p className="font-body text-body-md text-ink-secondary">
                  Confirm your departure city and destination from the live suggestions, then set your travel window.
                </p>
              </div>

              {/* Origin & Destination with Swap Control */}
              <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-3 sm:gap-3.5 items-start">
                <div className="min-w-0">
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
                </div>

                <div className="flex justify-center sm:pt-[27px]">
                  <IconButton
                    variant="outline"
                    size="md"
                    label="Swap starting location and destination"
                    disabled={isGenerating || (!draft.origin && !draft.destination)}
                    onClick={handleSwapLocations}
                    className="rotate-90 sm:rotate-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      swap_horiz
                    </span>
                  </IconButton>
                </div>

                <div className="min-w-0">
                  <LocationAutocompleteInput
                    id="dest-input"
                    label="Destination"
                    icon="location_on"
                    iconClassName="text-accent"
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
              </div>

              {/* Visual Quick-Pick Destinations */}
              <div className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-label text-label-md text-ink">
                    Curated quick picks
                  </span>
                  <span className="font-body text-body-sm text-ink-muted">
                    Select a destination to prefill
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {QUICK_PICK_DESTINATIONS.map((pick) => {
                    const active = draft.destination
                      .toLowerCase()
                      .includes(pick.label.toLowerCase());
                    return (
                      <button
                        key={pick.label}
                        type="button"
                        disabled={isGenerating}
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
                        className={`group flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all duration-state-change ease-state-change cursor-pointer disabled:opacity-55 ${
                          active
                            ? 'bg-accent-soft border-accent text-accent-soft-ink shadow-xs'
                            : 'bg-subtle/60 border-hairline text-ink hover:bg-subtle hover:border-border-strong'
                        }`}
                      >
                        <div className="relative w-9 h-9 rounded-lg overflow-hidden bg-muted shrink-0">
                          <SafeImage
                            src={pick.image}
                            alt={pick.fullName}
                            fallbackLabel={pick.label}
                            fallbackSrc={heroFjordImg}
                            loading="eager"
                            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="font-label text-label-md font-semibold block truncate">
                            {pick.label}
                          </span>
                          <span
                            className={`font-body text-[11px] block truncate ${
                              active ? 'text-accent-soft-ink/80' : 'text-ink-muted'
                            }`}
                          >
                            {pick.fullName}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dates & Party Size */}
              <div className="flex flex-col gap-3 pt-6 border-t border-hairline">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-label text-label-md text-ink">
                    Travel window &amp; party
                  </span>
                  <span className="font-mono text-mono-md text-accent tabular-nums">
                    {formatDurationSummary(draft.departDate, draft.returnDate)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <FieldLabel htmlFor="depart-date">Departure date</FieldLabel>
                    <input
                      id="depart-date"
                      type="date"
                      disabled={isGenerating}
                      value={draft.departDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        onUpdateDraft((prev) => ({ ...prev, departDate: val }));
                        setDateError(null);
                      }}
                      className="w-full min-h-[44px] rounded-DEFAULT border border-hairline hover:border-border-strong bg-surface px-3.5 py-2 font-mono text-mono-md text-ink focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none transition-all duration-state-change"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <FieldLabel htmlFor="return-date">Return date</FieldLabel>
                    <input
                      id="return-date"
                      type="date"
                      disabled={isGenerating}
                      min={draft.departDate || undefined}
                      value={draft.returnDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        onUpdateDraft((prev) => ({ ...prev, returnDate: val }));
                        setDateError(null);
                      }}
                      className="w-full min-h-[44px] rounded-DEFAULT border border-hairline hover:border-border-strong bg-surface px-3.5 py-2 font-mono text-mono-md text-ink focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none transition-all duration-state-change"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <FieldLabel>Travelers</FieldLabel>
                    <div className="min-h-[44px] flex items-center justify-between rounded-DEFAULT border border-hairline hover:border-border-strong bg-surface px-2 py-1 transition-colors">
                      <IconButton
                        variant="ghost"
                        size="sm"
                        label="Decrease travelers"
                        disabled={isGenerating || draft.travelers <= 1}
                        onClick={() =>
                          onUpdateDraft((prev) => ({
                            ...prev,
                            travelers: Math.max(1, prev.travelers - 1),
                          }))
                        }
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          remove
                        </span>
                      </IconButton>
                      <span className="font-mono text-mono-md text-ink tabular-nums px-2">
                        {draft.travelers} {draft.travelers === 1 ? 'guest' : 'guests'}
                      </span>
                      <IconButton
                        variant="ghost"
                        size="sm"
                        label="Increase travelers"
                        disabled={isGenerating || draft.travelers >= 12}
                        onClick={() =>
                          onUpdateDraft((prev) => ({
                            ...prev,
                            travelers: Math.min(12, prev.travelers + 1),
                          }))
                        }
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          add
                        </span>
                      </IconButton>
                    </div>
                  </div>
                </div>

                {dateError && (
                  <p className="font-body text-body-sm text-status-danger flex items-center gap-1.5 pt-1">
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      error
                    </span>
                    <span>{dateError}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 pt-6 border-t border-hairline">
                <span className="font-body text-body-sm text-ink-muted hidden sm:inline">
                  Plans up to 7 days per itinerary
                </span>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={() => goToStep(2)}
                  className="ml-auto"
                  rightIcon={
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  }
                >
                  Continue to Budget &amp; Style
                </Button>
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              STEP 2: BUDGET & TRAVEL STYLE
             ----------------------------------------------------------------- */}
          {currentStep === 2 && (
            <div key="step-2" className="animate-tripora-fade-up flex flex-col gap-8">
              <div className="flex flex-col gap-1.5">
                <span className="font-mono text-mono-md text-accent tabular-nums">
                  02 · Budget &amp; Style
                </span>
                <h2 className="font-display text-[26px] leading-[32px] sm:text-[30px] sm:leading-[36px] tracking-[-0.02em] text-ink">
                  Calibrate your budget and pace
                </h2>
                <p className="font-body text-body-md text-ink-secondary">
                  Guides stay tiers, dining selections, and daily transit rhythm across your group.
                </p>
              </div>

              {/* Total Budget Calibrator */}
              <div className="flex flex-col gap-5 p-6 rounded-xl bg-subtle/65 border border-hairline">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="budget-slider"
                      className="font-label text-label-md text-ink"
                    >
                      Illustrative total budget
                    </label>
                    <p className="font-body text-body-sm text-ink-secondary">
                      For {draft.travelers} {draft.travelers === 1 ? 'traveler' : 'travelers'}
                      {daysCountValue ? ` · ₹${perTravelerBudget.toLocaleString('en-IN')} / person` : ''}
                      {perDayBudget ? ` · ₹${perDayBudget.toLocaleString('en-IN')} / day` : ''}
                    </p>
                  </div>
                  <span className="font-display text-[32px] leading-[36px] text-accent tabular-nums shrink-0">
                    ₹{draft.totalBudget.toLocaleString('en-IN')}
                  </span>
                </div>

                <input
                  id="budget-slider"
                  type="range"
                  min={15000}
                  max={300000}
                  step={2500}
                  disabled={isGenerating}
                  value={draft.totalBudget}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({ ...prev, totalBudget: Number(e.target.value) }))
                  }
                  style={{
                    background: `linear-gradient(to right, var(--tripora-accent-primary) ${budgetSliderPct}%, var(--tripora-border-hairline) ${budgetSliderPct}%)`,
                  }}
                  className="w-full h-1.5 rounded-full appearance-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-surface [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-surface [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-accent [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-surface [&::-moz-range-thumb]:shadow-sm"
                />

                <div className="flex items-center justify-between font-mono text-[12px] text-ink-muted tabular-nums">
                  <span>₹15,000</span>
                  <span>₹1,50,000</span>
                  <span>₹3,00,000</span>
                </div>
              </div>

              {/* Travel Style Selector */}
              <div className="flex flex-col gap-3">
                <FieldLabel hint="Choose one rhythm">Travel style</FieldLabel>
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
                  role="radiogroup"
                  aria-label="Travel style"
                >
                  {TRAVEL_STYLES.map((style) => {
                    const active = draft.style === style.name;
                    return (
                      <button
                        key={style.name}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={isGenerating}
                        onClick={() => onUpdateDraft((prev) => ({ ...prev, style: style.name }))}
                        className={`text-left p-5 rounded-xl border transition-all duration-state-change ease-state-change flex flex-col gap-3 cursor-pointer disabled:opacity-55 ${
                          active
                            ? 'border-accent bg-accent-soft/70 shadow-xs'
                            : 'border-hairline bg-surface hover:bg-subtle/60 hover:border-border-strong'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                              active
                                ? 'bg-accent text-accent-ink'
                                : 'bg-subtle text-ink-secondary'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                              {style.icon}
                            </span>
                          </span>
                          <span
                            className={`font-label text-[11px] uppercase tracking-[0.12em] ${
                              active ? 'text-accent-soft-ink font-semibold' : 'text-ink-muted'
                            }`}
                          >
                            {style.cue}
                          </span>
                        </div>
                        <div className="flex flex-col gap-1">
                          <span
                            className={`font-title text-title-lg font-semibold ${
                              active ? 'text-accent-soft-ink' : 'text-ink'
                            }`}
                          >
                            {style.name}
                          </span>
                          <span
                            className={`font-body text-body-sm text-pretty ${
                              active ? 'text-accent-soft-ink/85' : 'text-ink-secondary'
                            }`}
                          >
                            {style.desc}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 pt-6 border-t border-hairline">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => goToStep(1)}
                  leftIcon={
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_back
                    </span>
                  }
                >
                  Back
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={() => goToStep(3)}
                  rightIcon={
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  }
                >
                  Continue to Preferences
                </Button>
              </div>
            </div>
          )}

          {/* -----------------------------------------------------------------
              STEP 3: INTERESTS, LOGISTICS & ITINERARY SYNTHESIS
             ----------------------------------------------------------------- */}
          {currentStep === 3 && (
            <div key="step-3" className="animate-tripora-fade-up flex flex-col gap-8">
              <div className="flex flex-col gap-1.5">
                <span className="font-mono text-mono-md text-accent tabular-nums">
                  03 · Preferences &amp; Synthesis
                </span>
                <h2 className="font-display text-[26px] leading-[32px] sm:text-[30px] sm:leading-[36px] tracking-[-0.02em] text-ink">
                  Tailor your interests and logistics
                </h2>
                <p className="font-body text-body-md text-ink-secondary">
                  Select what draws you most so Tripora prioritizes the right neighborhoods, stops, and pace.
                </p>
              </div>

              {/* Interests Matrix */}
              <div className="flex flex-col gap-3">
                <FieldLabel hint={`${draft.interests.length} selected`}>
                  Interests
                </FieldLabel>
                <div
                  className="flex flex-wrap items-center gap-2.5"
                  role="group"
                  aria-label="Travel interests"
                >
                  {INTEREST_OPTIONS.map((interest) => {
                    const active = draft.interests.includes(interest.label);
                    return (
                      <button
                        key={interest.label}
                        type="button"
                        disabled={isGenerating}
                        aria-pressed={active}
                        onClick={() => toggleInterest(interest.label)}
                        className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 font-label text-label-md border transition-all duration-state-change ease-state-change cursor-pointer disabled:opacity-55 ${
                          active
                            ? 'bg-accent text-accent-ink border-accent shadow-xs'
                            : 'bg-surface border-hairline text-ink hover:bg-subtle hover:border-border-strong'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                          {interest.icon}
                        </span>
                        <span>{interest.label}</span>
                      </button>
                    );
                  })}
                </div>
                {interestsError && (
                  <p className="font-body text-body-sm text-status-danger flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      error
                    </span>
                    <span>{interestsError}</span>
                  </p>
                )}
              </div>

              {/* Transport & Accommodation Preferences */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-hairline">
                <SelectField
                  id="transport-select"
                  label="Transportation preference"
                  disabled={isGenerating}
                  value={draft.transport}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({ ...prev, transport: e.target.value }))
                  }
                >
                  <option className="bg-surface text-ink">Private car / SUV</option>
                  <option className="bg-surface text-ink">Train + local cab</option>
                  <option className="bg-surface text-ink">Flight + private transfer</option>
                  <option className="bg-surface text-ink">Self-drive</option>
                </SelectField>

                <SelectField
                  id="stay-select"
                  label="Accommodation preference"
                  disabled={isGenerating}
                  value={draft.accommodation}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({ ...prev, accommodation: e.target.value }))
                  }
                >
                  <option className="bg-surface text-ink">Heritage estate / Boutique stay</option>
                  <option className="bg-surface text-ink">Luxury resort</option>
                  <option className="bg-surface text-ink">Design hotel</option>
                  <option className="bg-surface text-ink">Cozy homestay</option>
                </SelectField>
              </div>

              {/* Progressive SSE Streaming Synthesis Status */}
              {isGenerating && (
                <div
                  role="status"
                  aria-live="polite"
                  className="animate-tripora-pop-in p-6 rounded-xl bg-subtle/75 border border-hairline flex flex-col gap-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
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
                          Balancing daily geography, dining rhythm, and budget allocations
                        </span>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCancelGeneration}
                      className="self-start sm:self-auto"
                    >
                      Cancel
                    </Button>
                  </div>

                  {(streamedTitle || streamedDays.length > 0) && (
                    <div className="pt-4 border-t border-hairline flex flex-col gap-2.5">
                      {streamedTitle && (
                        <p className="font-display text-[22px] leading-[28px] text-accent animate-tripora-fade-up">
                          {streamedTitle}
                        </p>
                      )}
                      <div className="flex flex-col divide-y divide-hairline/70">
                        {streamedDays.map((day) => (
                          <div
                            key={day.dayNumber}
                            className="py-2 flex items-center justify-between gap-3 animate-tripora-fade-up"
                          >
                            <span className="font-body text-body-sm font-medium text-ink">
                              Day {day.dayNumber} · {day.title}
                            </span>
                            <span className="font-mono text-[12px] text-ink-muted tabular-nums shrink-0">
                              {day.locationLabel ? `${day.locationLabel} · ` : ''}
                              {day.stopsCount} {day.stopsCount === 1 ? 'stop' : 'stops'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {cancelNotice && !isGenerating && (
                <AlertBanner tone="info" className="rounded-xl justify-start">
                  {cancelNotice}
                </AlertBanner>
              )}

              {apiError && !isGenerating && (
                <AlertBanner
                  tone="danger"
                  className="rounded-xl justify-between"
                  action={
                    <Button type="button" variant="danger" size="sm" onClick={runGeneration}>
                      Retry generation
                    </Button>
                  }
                >
                  {apiError}
                </AlertBanner>
              )}

              {/* Final Generate Action */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-6 border-t border-hairline">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={isGenerating}
                  onClick={() => goToStep(2)}
                  className="self-start sm:self-auto"
                  leftIcon={
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_back
                    </span>
                  }
                >
                  Back
                </Button>

                <Button
                  id="generate-trip-btn"
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={isGenerating}
                  aria-busy={isGenerating}
                  className="px-7"
                  leftIcon={
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      auto_awesome
                    </span>
                  }
                >
                  {isGenerating ? 'Generating itinerary...' : 'Generate My Trip'}
                </Button>
              </div>
            </div>
          )}
        </form>

        {/* =====================================================================
            RIGHT COLUMN: LIVE JOURNEY DOSSIER PREVIEW
           ===================================================================== */}
        <aside className="lg:col-span-5 bg-surface border border-hairline rounded-2xl overflow-hidden shadow-md lg:sticky lg:top-24">
          {/* Destination Visual Cover */}
          <div className="relative aspect-[16/10] bg-muted overflow-hidden">
            <SafeImage
              src={coverPreview.image}
              alt={coverPreview.alt}
              fallbackLabel={draft.destination || 'Destination'}
              fallbackSrc={heroFjordImg}
              loading="eager"
              className="w-full h-full object-cover object-center transition-transform duration-700 ease-out"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/92 via-[#080D0B]/35 to-transparent pointer-events-none" />

            <div className="absolute inset-x-0 bottom-0 p-6 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 font-label text-label-sm uppercase tracking-[0.16em] text-soft-sage">
                <span>Journey Dossier</span>
                <span className="font-mono text-[11px] normal-case tracking-normal text-pure-white/80">
                  {routeReady ? 'Route confirmed' : 'Confirm locations'}
                </span>
              </div>
              <h2 className="font-display text-[28px] leading-[34px] text-pure-white truncate">
                {displayDestination}
              </h2>
            </div>
          </div>

          {/* Structured Editorial Summary Ledger */}
          <div className="p-6 sm:p-7 flex flex-col gap-6">
            {/* Origin -> Destination Trajectory */}
            <div className="flex items-center justify-between gap-3 pb-5 border-b border-hairline">
              <div className="min-w-0">
                <span className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted block">
                  From
                </span>
                <span className="font-body text-body-md font-medium text-ink block truncate">
                  {displayOrigin}
                </span>
              </div>
              <span
                className="material-symbols-outlined text-[18px] text-accent shrink-0"
                aria-hidden="true"
              >
                arrow_forward
              </span>
              <div className="min-w-0 text-right">
                <span className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted block">
                  To
                </span>
                <span className="font-body text-body-md font-medium text-ink block truncate">
                  {displayDestination}
                </span>
              </div>
            </div>

            {/* 2x2 Tabular Metrics Grid */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-5 pb-5 border-b border-hairline">
              <div>
                <span className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted block mb-0.5">
                  Window
                </span>
                <span className="font-mono text-mono-md text-ink tabular-nums">
                  {formatDurationSummary(draft.departDate, draft.returnDate)}
                </span>
              </div>
              <div>
                <span className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted block mb-0.5">
                  Party &amp; Style
                </span>
                <span className="font-body text-body-md font-medium text-ink">
                  {draft.travelers} {draft.travelers === 1 ? 'traveler' : 'travelers'} · {draft.style}
                </span>
              </div>
              <div>
                <span className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted block mb-0.5">
                  Total Budget (Est.)
                </span>
                <span className="font-mono text-title-md font-semibold text-accent tabular-nums">
                  ₹{draft.totalBudget.toLocaleString('en-IN')}
                </span>
              </div>
              <div>
                <span className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted block mb-0.5">
                  Per Traveler (Est.)
                </span>
                <span className="font-mono text-mono-md text-ink tabular-nums">
                  ₹{perTravelerBudget.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Focus & Logistics */}
            <div className="flex flex-col gap-3">
              <div>
                <span className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted block mb-1">
                  Interests
                </span>
                <p className="font-body text-body-sm text-ink">
                  {draft.interests.length > 0
                    ? draft.interests.join(' · ')
                    : 'Select at least one interest'}
                </p>
              </div>
              <div>
                <span className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted block mb-1">
                  Transit &amp; Stay
                </span>
                <p className="font-body text-body-sm text-ink-secondary">
                  {draft.transport} · {draft.accommodation}
                </p>
              </div>
            </div>

            {/* Footer Readiness Hint */}
            <div className="pt-4 border-t border-hairline flex items-center justify-between gap-3 text-[12px]">
              <span className="font-body text-ink-muted">
                Illustrative planning estimates · Not live pricing
              </span>
              <span className="font-mono text-accent tabular-nums shrink-0">
                Step {currentStep} / 3
              </span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
