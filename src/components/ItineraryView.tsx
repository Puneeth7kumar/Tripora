import { useEffect, useRef, useState } from 'react';
import type { TripItinerary } from '../types/tripora';
import {
  generateItineraryStream,
  RequestCancelledError,
} from '../utils/itineraryClient';
import { SafeImage } from './SafeImage';

interface ItineraryViewProps {
  itinerary: TripItinerary;
  savedTrips: TripItinerary[];
  onSelectTrip: (trip: TripItinerary) => void;
  onUpdateItinerary: (updated: TripItinerary) => void;
  onToggleSaveTrip: (trip: TripItinerary) => void;
  onDeleteSavedTrip: (id: string) => void;
  onBackToPlanner: () => void;
}

export function ItineraryView({
  itinerary,
  savedTrips,
  onSelectTrip,
  onUpdateItinerary,
  onToggleSaveTrip,
  onDeleteSavedTrip,
  onBackToPlanner,
}: ItineraryViewProps) {
  const [selectedDay, setSelectedDay] = useState<'all' | number>('all');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenProgress, setRegenProgress] = useState<string>('Refreshing your itinerary...');

  const isRegeneratingRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const isSaved = savedTrips.some((t) => t.id === itinerary.id);

  const toggleStopVisited = (dayNumber: number, stopId: string) => {
    const updated: TripItinerary = {
      ...itinerary,
      days: itinerary.days.map((day) => {
        if (day.dayNumber !== dayNumber) return day;
        return {
          ...day,
          stops: day.stops.map((stop) =>
            stop.id === stopId ? { ...stop, visited: !stop.visited } : stop
          ),
        };
      }),
    };
    onUpdateItinerary(updated);
  };

  const updateStopField = (
    dayNumber: number,
    stopId: string,
    field: 'title' | 'description' | 'time',
    value: string
  ) => {
    const updated: TripItinerary = {
      ...itinerary,
      days: itinerary.days.map((day) => {
        if (day.dayNumber !== dayNumber) return day;
        return {
          ...day,
          stops: day.stops.map((stop) =>
            stop.id === stopId ? { ...stop, [field]: value } : stop
          ),
        };
      }),
    };
    onUpdateItinerary(updated);
  };

  const handleSaveToggle = () => {
    onToggleSaveTrip(itinerary);
    setErrorNotice(null);
    setStatusNotice(
      isSaved
        ? `Removed “${itinerary.title}” from My Trips.`
        : `Saved “${itinerary.title}” to My Trips.`
    );
  };

  const handleCancelRegenerate = () => {
    abortControllerRef.current?.abort();
  };

  const handleRegenerate = async () => {
    if (isRegeneratingRef.current) return;
    isRegeneratingRef.current = true;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsRegenerating(true);
    setStatusNotice(null);
    setErrorNotice(null);
    setRegenProgress('Understanding your travel preferences...');

    const departDate = itinerary.departDate || '2027-01-14';
    const returnDate = itinerary.returnDate || '2027-01-17';
    const totalBudget = itinerary.totalBudget || 35000;
    const interests =
      itinerary.interests && itinerary.interests.length > 0
        ? itinerary.interests
        : ['Nature', 'Food', 'Relaxation'];
    const transport = itinerary.transportPreference || itinerary.transportation.title || 'Private car / SUV';
    const accommodation =
      itinerary.accommodationPreference || itinerary.suggestedStay.name || 'Heritage estate / Boutique stay';

    try {
      const result = await generateItineraryStream(
        {
          origin: itinerary.origin,
          destination: itinerary.destination,
          originLocation: itinerary.originLocation,
          destinationLocation: itinerary.destinationLocation,
          departDate,
          returnDate,
          travelers: itinerary.travelers,
          totalBudget,
          style: itinerary.style,
          interests,
          transport,
          accommodation,
          variationHint:
            'Provide a fresh alternative pacing with different local hidden gems, cafes, and scenic overlooks while keeping drive times realistic.',
        },
        controller.signal,
        {
          onProgress: (message) => {
            setRegenProgress(message);
          },
        }
      );

      const aiData = result.itinerary;
      const refreshed: TripItinerary = {
        ...itinerary,
        id: itinerary.id,
        departDate,
        returnDate,
        totalBudget,
        interests,
        transportPreference: transport,
        accommodationPreference: accommodation,
        title: aiData.title || itinerary.title,
        subtitleRegion: aiData.subtitleRegion || itinerary.subtitleRegion,
        tripSummary:
          typeof aiData.tripSummary === 'string' && aiData.tripSummary.trim()
            ? aiData.tripSummary.trim()
            : itinerary.tripSummary,
        distanceLabel: aiData.distanceLabel || itinerary.distanceLabel,
        localDistanceLabel: aiData.localDistanceLabel || itinerary.localDistanceLabel,
        waypoints:
          Array.isArray(aiData.waypoints) && aiData.waypoints.length >= 2
            ? aiData.waypoints.slice(0, 4)
            : itinerary.waypoints,
        budget: aiData.budget || itinerary.budget,
        suggestedStay: aiData.suggestedStay || itinerary.suggestedStay,
        transportation: aiData.transportation || itinerary.transportation,
        days: aiData.days.map((day: any, dIdx: number) => ({
          dayNumber: day.dayNumber || dIdx + 1,
          tabLabel: day.tabLabel || `Day ${dIdx + 1}`,
          dateLabel: day.dateLabel || `Day ${dIdx + 1}`,
          title: day.title || `Day ${dIdx + 1}`,
          locationLabel: day.locationLabel || itinerary.destination,
          dailyBudget: day.dailyBudget,
          stops: (day.stops || []).map((stop: any, sIdx: number) => ({
            id: `regen-d${dIdx + 1}-s${sIdx + 1}-${Date.now()}`,
            period: stop.period || 'Morning',
            time: stop.time || '09:30',
            durationOrTransit: stop.durationOrTransit || '2h 00m',
            title: stop.title || 'Local stop',
            description: stop.description || '',
            costLabel: stop.costLabel || 'Est. variable',
            image: itinerary.days[dIdx]?.stops[sIdx]?.image,
            imageAlt: itinerary.days[dIdx]?.stops[sIdx]?.imageAlt,
            visited: false,
          })),
        })),
      };
      onUpdateItinerary(refreshed);
      setSelectedDay('all');
      setStatusNotice('Itinerary refreshed with new pacing and illustrative budget estimates.');
    } catch (err: unknown) {
      if (err instanceof RequestCancelledError) {
        setStatusNotice('Refresh cancelled. Your existing itinerary remains unchanged.');
      } else {
        const msg = err instanceof Error ? err.message : 'Unable to refresh itinerary.';
        setErrorNotice(msg);
      }
    } finally {
      isRegeneratingRef.current = false;
      abortControllerRef.current = null;
      setIsRegenerating(false);
    }
  };

  const waypoints = itinerary.waypoints.length >= 4
    ? itinerary.waypoints.slice(0, 4)
    : [
        itinerary.waypoints[0] || itinerary.destination,
        itinerary.waypoints[1] || 'Viewpoint',
        itinerary.waypoints[2] || 'Craft Quarter',
        itinerary.waypoints[3] || 'Return',
      ];

  const visibleDays =
    selectedDay === 'all'
      ? itinerary.days
      : itinerary.days.filter((d) => d.dayNumber === selectedDay);

  return (
    <div>
      {/* Saved Trips Bar (shown when multiple saved journeys exist) */}
      {savedTrips.length > 1 && (
        <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin pt-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-md border-b border-light-outline-variant">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant mr-gutter-xs">
                My Trips:
              </span>
              {savedTrips.map((trip) => {
                const active = trip.id === itinerary.id;
                return (
                  <div key={trip.id} className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDay('all');
                        onSelectTrip(trip);
                      }}
                      className={`rounded-full px-gutter-md py-1.5 font-label text-label-md transition-colors cursor-pointer ${
                        active
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low'
                      }`}
                    >
                      <span>{trip.title}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${trip.title} from My Trips`}
                      onClick={() => onDeleteSavedTrip(trip.id)}
                      className="w-7 h-7 rounded-full text-light-on-surface-variant hover:text-light-error hover:bg-light-surface-container-low flex items-center justify-center cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        close
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onBackToPlanner}
              className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
            >
              + Plan another trip
            </button>
          </div>
        </section>
      )}

      {/* Destination Hero Header */}
      <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin pt-gutter-lg pb-10">
        <div className="relative rounded-xl overflow-hidden border border-light-outline-variant bg-light-on-surface min-h-[360px] md:min-h-[420px] flex flex-col justify-between p-gutter-lg md:p-12">
          <SafeImage
            src={itinerary.coverImage}
            alt={itinerary.coverAlt}
            fallbackLabel={itinerary.title}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-deep-charcoal/95 via-deep-charcoal/80 to-deep-charcoal/60" />

          {/* Top Breadcrumb */}
          <div className="relative z-10 flex items-center justify-between gap-gutter-md">
            <button
              type="button"
              onClick={onBackToPlanner}
              className="inline-flex items-center gap-gutter-xs rounded-full bg-deep-charcoal/60 border border-pure-white/25 px-gutter-md py-1.5 font-label text-label-md text-pure-white hover:bg-deep-charcoal/80 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                arrow_back
              </span>
              <span>Back to Planner</span>
            </button>
            <span className="font-mono text-mono-md text-pure-white hidden sm:inline">
              {itinerary.daysCount} Days · {itinerary.travelers}{' '}
              {itinerary.travelers === 1 ? 'Traveler' : 'Travelers'} · {itinerary.style}
            </span>
          </div>

          {/* Bottom Title & Actions */}
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-lg pt-12">
            <div className="flex flex-col gap-gutter-sm max-w-2xl">
              <span className="font-label text-label-md uppercase tracking-widest text-soft-sage">
                {itinerary.subtitleRegion}
              </span>
              {isEditing ? (
                <input
                  type="text"
                  value={itinerary.title}
                  aria-label="Edit itinerary title"
                  onChange={(e) => onUpdateItinerary({ ...itinerary, title: e.target.value })}
                  className="font-display text-display-lg-mobile md:text-display-lg text-pure-white bg-deep-charcoal/60 border border-pure-white/40 rounded-lg px-3 py-1 focus:outline-none focus:border-soft-sage"
                />
              ) : (
                <h1 className="font-display text-display-lg-mobile md:text-display-lg text-pure-white text-balance">
                  {itinerary.title}
                </h1>
              )}
              {itinerary.tripSummary && (
                <p className="font-body text-body-md text-pure-white/90 text-pretty max-w-xl">
                  {itinerary.tripSummary}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-gutter-md text-pure-white font-body text-body-md">
                <span className="inline-flex items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-[18px] text-soft-sage" aria-hidden="true">
                    calendar_today
                  </span>
                  <span>{itinerary.dateRangeLabel}</span>
                </span>
                <span className="inline-flex items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-[18px] text-soft-sage" aria-hidden="true">
                    directions_car
                  </span>
                  <span>{itinerary.distanceLabel}</span>
                </span>
                <span className="inline-flex items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-[18px] text-soft-sage" aria-hidden="true">
                    payments
                  </span>
                  <span className="font-mono text-mono-md tabular-nums">
                    Illustrative est. {itinerary.budget.totalLabel}
                  </span>
                </span>
              </div>
            </div>

            {/* Edit / Regenerate / Save Actions */}
            <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
              <button
                type="button"
                disabled={isRegenerating}
                onClick={() => {
                  const next = !isEditing;
                  setIsEditing(next);
                  setErrorNotice(null);
                  setStatusNotice(
                    next
                      ? 'Edit mode active — customize any stop title, timing, or description below.'
                      : 'Changes updated on your itinerary.'
                  );
                }}
                className={`inline-flex items-center justify-center gap-gutter-xs rounded-full border px-gutter-md py-2.5 font-label text-label-lg transition-colors cursor-pointer disabled:opacity-60 ${
                  isEditing
                    ? 'bg-soft-sage border-soft-sage text-light-on-primary-container'
                    : 'bg-deep-charcoal/65 border-pure-white/30 text-pure-white hover:bg-deep-charcoal/85'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {isEditing ? 'check' : 'edit'}
                </span>
                <span>{isEditing ? 'Done editing' : 'Edit'}</span>
              </button>
              <button
                type="button"
                disabled={isRegenerating}
                aria-busy={isRegenerating}
                onClick={handleRegenerate}
                className="inline-flex items-center justify-center gap-gutter-xs rounded-full bg-deep-charcoal/65 border border-pure-white/30 text-pure-white px-gutter-md py-2.5 font-label text-label-lg hover:bg-deep-charcoal/85 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <span
                  className={`material-symbols-outlined text-[18px] ${isRegenerating ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                >
                  {isRegenerating ? 'progress_activity' : 'refresh'}
                </span>
                <span>{isRegenerating ? 'Refreshing...' : 'Regenerate'}</span>
              </button>
              <button
                type="button"
                disabled={isRegenerating}
                onClick={handleSaveToggle}
                className="inline-flex items-center justify-center gap-gutter-xs rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-lg hover:bg-light-on-primary-container transition-colors cursor-pointer disabled:opacity-60"
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  aria-hidden="true"
                  style={{ fontVariationSettings: isSaved ? "'FILL' 1" : "'FILL' 0" }}
                >
                  bookmark
                </span>
                <span>{isSaved ? 'Saved to My Trips' : 'Save trip'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Regeneration Progress */}
        {isRegenerating && (
          <div
            role="status"
            aria-live="polite"
            className="mt-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md"
          >
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[18px] text-light-primary animate-spin" aria-hidden="true">
                progress_activity
              </span>
              <span className="font-body text-body-md text-light-on-surface">{regenProgress}</span>
            </div>
            <button
              type="button"
              onClick={handleCancelRegenerate}
              className="rounded-full border border-light-outline-variant px-gutter-md py-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
            >
              <span>Cancel</span>
            </button>
          </div>
        )}

        {/* Subtle Status / Error Banners */}
        {statusNotice && !isRegenerating && (
          <div className="mt-gutter-md rounded-lg bg-light-primary-container border border-light-primary px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md">
            <span className="font-body text-body-md text-light-on-primary-container">{statusNotice}</span>
            <button
              type="button"
              aria-label="Dismiss notice"
              onClick={() => setStatusNotice(null)}
              className="text-light-on-primary-container hover:opacity-75 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        )}

        {errorNotice && !isRegenerating && (
          <div
            role="alert"
            className="mt-gutter-md rounded-lg bg-light-error/10 border border-light-error px-gutter-lg py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
          >
            <span className="font-body text-body-md text-light-error">{errorNotice}</span>
            <div className="flex items-center gap-gutter-sm shrink-0">
              <button
                type="button"
                onClick={handleRegenerate}
                className="rounded-full border border-light-error px-gutter-md py-1 font-label text-label-md text-light-error hover:bg-light-error/10 cursor-pointer"
              >
                <span>Retry</span>
              </button>
              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => setErrorNotice(null)}
                className="text-light-error hover:opacity-75 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Main Split Content: 7-col Day-by-Day Itinerary + 5-col Sticky Map & Logistics */}
      <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Left Column: Day-by-Day Activities */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-xl">
            {/* Day Filter Tabs */}
            <div
              className="flex flex-wrap items-center gap-gutter-sm pb-gutter-md border-b border-light-outline-variant"
              role="tablist"
              aria-label="Filter itinerary by day"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedDay === 'all'}
                onClick={() => setSelectedDay('all')}
                className={
                  selectedDay === 'all'
                    ? 'rounded-full bg-light-primary text-light-on-primary px-gutter-md py-gutter-sm font-label text-label-md transition-colors cursor-pointer'
                    : 'rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface px-gutter-md py-gutter-sm font-label text-label-md hover:bg-light-surface-container-low transition-colors cursor-pointer'
                }
              >
                <span>All {itinerary.daysCount} days</span>
              </button>
              {itinerary.days.map((day) => {
                const active = selectedDay === day.dayNumber;
                return (
                  <button
                    key={day.dayNumber}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedDay(day.dayNumber)}
                    className={
                      active
                        ? 'rounded-full bg-light-primary text-light-on-primary px-gutter-md py-gutter-sm font-label text-label-md transition-colors cursor-pointer'
                        : 'rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface px-gutter-md py-gutter-sm font-label text-label-md hover:bg-light-surface-container-low transition-colors cursor-pointer'
                    }
                  >
                    <span>{day.tabLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Day Sections */}
            {visibleDays.map((day, idx) => (
              <section
                key={day.dayNumber}
                className={`flex flex-col gap-gutter-md ${
                  idx > 0 ? 'pt-gutter-lg border-t border-light-outline-variant' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-gutter-md">
                  <div>
                    <span className="font-label text-label-md uppercase tracking-widest text-light-primary">
                      {day.dateLabel}
                    </span>
                    <h2 className="font-display text-display-md-mobile text-light-on-surface">
                      {day.title}
                    </h2>
                  </div>
                  <span className="font-mono text-mono-md text-light-on-surface-variant">
                    {day.locationLabel}
                  </span>
                </div>

                {day.stops.map((stop) => {
                  const hasImage = Boolean(stop.image);
                  if (hasImage) {
                    return (
                      <article
                        key={stop.id}
                        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl overflow-hidden shadow-sm"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-12">
                          <div className="sm:col-span-4 min-h-[160px] bg-light-surface-container">
                            <SafeImage
                              src={stop.image!}
                              alt={stop.imageAlt || stop.title}
                              fallbackLabel={stop.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="sm:col-span-8 p-gutter-lg flex flex-col justify-between gap-gutter-sm">
                            <div className="flex flex-col gap-gutter-xs">
                              <div className="flex items-center justify-between gap-gutter-sm">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={stop.time}
                                    aria-label="Edit stop time"
                                    onChange={(e) =>
                                      updateStopField(day.dayNumber, stop.id, 'time', e.target.value)
                                    }
                                    className="w-24 rounded border border-light-outline-variant bg-light-surface px-2 py-0.5 font-label text-label-sm text-light-primary"
                                  />
                                ) : (
                                  <span className="font-label text-label-sm uppercase tracking-wider text-light-primary">
                                    {stop.period} · {stop.time}
                                  </span>
                                )}
                                <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                                  {stop.durationOrTransit}
                                </span>
                              </div>
                              {isEditing ? (
                                <>
                                  <input
                                    type="text"
                                    value={stop.title}
                                    aria-label="Edit stop title"
                                    onChange={(e) =>
                                      updateStopField(day.dayNumber, stop.id, 'title', e.target.value)
                                    }
                                    className="w-full rounded border border-light-outline-variant bg-light-surface px-2 py-1 font-title text-title-md text-light-on-surface"
                                  />
                                  <textarea
                                    rows={2}
                                    value={stop.description}
                                    aria-label="Edit stop description"
                                    onChange={(e) =>
                                      updateStopField(day.dayNumber, stop.id, 'description', e.target.value)
                                    }
                                    className="w-full rounded border border-light-outline-variant bg-light-surface px-2 py-1 font-body text-body-sm text-light-on-surface-variant"
                                  />
                                </>
                              ) : (
                                <>
                                  <h3 className="font-title text-title-lg text-light-on-surface">
                                    {stop.title}
                                  </h3>
                                  <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                                    {stop.description}
                                  </p>
                                </>
                              )}
                            </div>
                            <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
                              <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                                {stop.costLabel}
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleStopVisited(day.dayNumber, stop.id)}
                                className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
                              >
                                {stop.visited ? 'Visited ✓' : 'Mark visited'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  }

                  return (
                    <article
                      key={stop.id}
                      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-sm"
                    >
                      <div className="flex items-center justify-between gap-gutter-sm">
                        {isEditing ? (
                          <input
                            type="text"
                            value={stop.time}
                            aria-label="Edit stop time"
                            onChange={(e) =>
                              updateStopField(day.dayNumber, stop.id, 'time', e.target.value)
                            }
                            className="w-24 rounded border border-light-outline-variant bg-light-surface px-2 py-0.5 font-label text-label-sm text-light-primary"
                          />
                        ) : (
                          <span className="font-label text-label-sm uppercase tracking-wider text-light-primary">
                            {stop.period} · {stop.time}
                          </span>
                        )}
                        <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                          {stop.durationOrTransit}
                        </span>
                      </div>
                      {isEditing ? (
                        <>
                          <input
                            type="text"
                            value={stop.title}
                            aria-label="Edit stop title"
                            onChange={(e) =>
                              updateStopField(day.dayNumber, stop.id, 'title', e.target.value)
                            }
                            className="w-full rounded border border-light-outline-variant bg-light-surface px-2 py-1 font-title text-title-md text-light-on-surface"
                          />
                          <textarea
                            rows={2}
                            value={stop.description}
                            aria-label="Edit stop description"
                            onChange={(e) =>
                              updateStopField(day.dayNumber, stop.id, 'description', e.target.value)
                            }
                            className="w-full rounded border border-light-outline-variant bg-light-surface px-2 py-1 font-body text-body-sm text-light-on-surface-variant"
                          />
                        </>
                      ) : (
                        <>
                          <h3 className="font-title text-title-lg text-light-on-surface">
                            {stop.title}
                          </h3>
                          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                            {stop.description}
                          </p>
                        </>
                      )}
                      <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
                        <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                          {stop.costLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleStopVisited(day.dayNumber, stop.id)}
                          className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
                        >
                          {stop.visited ? 'Visited ✓' : 'Mark visited'}
                        </button>
                      </div>
                    </article>
                  );
                })}

                {/* Daily Budget Breakdown */}
                {day.dailyBudget && (
                  <div className="bg-light-surface-container-low border border-light-outline-variant rounded-xl px-gutter-lg py-gutter-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs">
                    <div className="flex items-baseline gap-gutter-sm">
                      <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                        Day {day.dayNumber} budget (est.)
                      </span>
                      <span className="font-mono text-mono-md text-light-primary tabular-nums">
                        {day.dailyBudget.totalLabel}
                      </span>
                    </div>
                    <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                      Stays {day.dailyBudget.staysLabel} · Transit {day.dailyBudget.transitLabel} · Dining {day.dailyBudget.diningLabel} · Activities {day.dailyBudget.activitiesLabel}
                    </span>
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* Right Column: Sticky Route Map, Budget Summary & Logistics */}
          <aside className="lg:col-span-5 flex flex-col gap-gutter-lg lg:sticky lg:top-24">
            {/* Architectural Route Map Schematic */}
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl overflow-hidden shadow-sm">
              <div className="p-gutter-md border-b border-light-outline-variant flex items-center justify-between">
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface">Route Overview</h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Illustrative schematic · {waypoints.length} stops across {itinerary.destination.split(',')[0]}
                  </p>
                </div>
                <span className="font-mono text-mono-md text-light-primary">
                  {itinerary.localDistanceLabel}
                </span>
              </div>
              <div className="bg-light-primary-container/50 p-gutter-lg">
                <svg
                  viewBox="0 0 400 220"
                  className="w-full h-auto"
                  role="img"
                  aria-label={`Illustrative route map connecting ${waypoints.join(', ')}`}
                >
                  {/* Subtle topographic lines */}
                  <path
                    d="M10 170 Q 110 120, 210 155 T 390 130"
                    fill="none"
                    stroke="#DCE4DF"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M20 90 Q 140 50, 240 85 T 385 60"
                    fill="none"
                    stroke="#DCE4DF"
                    strokeWidth="1.5"
                  />
                  {/* Route Path */}
                  <path
                    d="M85 150 C 110 110, 125 65, 165 65 C 215 65, 235 125, 275 130 C 310 135, 330 105, 345 95"
                    fill="none"
                    stroke="#315C4C"
                    strokeWidth="2.5"
                    strokeDasharray="5 4"
                    strokeLinecap="round"
                  />
                  {/* Waypoints */}
                  <circle cx="85" cy="150" r="6" fill="#315C4C" />
                  <text x="85" y="175" textAnchor="middle" fill="#171717" fontSize="12" fontFamily="Inter, sans-serif" fontWeight="600">
                    {waypoints[0]}
                  </text>

                  <circle cx="165" cy="65" r="6" fill="#315C4C" />
                  <text x="165" y="48" textAnchor="middle" fill="#171717" fontSize="12" fontFamily="Inter, sans-serif" fontWeight="500">
                    {waypoints[1]}
                  </text>

                  <circle cx="275" cy="130" r="6" fill="#315C4C" />
                  <text x="275" y="155" textAnchor="middle" fill="#171717" fontSize="12" fontFamily="Inter, sans-serif" fontWeight="500">
                    {waypoints[2]}
                  </text>

                  <circle cx="345" cy="95" r="6" fill="#315C4C" />
                  <text x="345" y="78" textAnchor="middle" fill="#171717" fontSize="12" fontFamily="Inter, sans-serif" fontWeight="500">
                    {waypoints[3]}
                  </text>
                </svg>
              </div>
            </div>

            {/* Budget Summary Card */}
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-baseline justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-title text-title-lg text-light-on-surface">Budget Summary</h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Illustrative estimate for {itinerary.travelers}{' '}
                    {itinerary.travelers === 1 ? 'traveler' : 'travelers'} · Not verified live prices
                  </p>
                </div>
                <span className="font-mono text-title-lg text-light-primary tabular-nums shrink-0">
                  {itinerary.budget.totalLabel}
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-light-surface-container-low overflow-hidden flex gap-0.5" aria-hidden="true">
                <div className="h-full bg-light-primary" style={{ width: `${itinerary.budget.staysPct}%` }} />
                <div className="h-full bg-light-secondary" style={{ width: `${itinerary.budget.transitPct}%` }} />
                <div className="h-full bg-light-outline" style={{ width: `${itinerary.budget.diningPct}%` }} />
                <div className="h-full bg-light-outline-variant" style={{ width: `${itinerary.budget.activitiesPct}%` }} />
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
                <div className="flex items-center justify-between p-gutter-sm rounded-md bg-light-surface">
                  <span className="font-body text-body-sm text-light-on-surface-variant">Stays</span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {itinerary.budget.staysLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between p-gutter-sm rounded-md bg-light-surface">
                  <span className="font-body text-body-sm text-light-on-surface-variant">Transit</span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {itinerary.budget.transitLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between p-gutter-sm rounded-md bg-light-surface">
                  <span className="font-body text-body-sm text-light-on-surface-variant">Dining</span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {itinerary.budget.diningLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between p-gutter-sm rounded-md bg-light-surface">
                  <span className="font-body text-body-sm text-light-on-surface-variant">Activities</span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {itinerary.budget.activitiesLabel}
                  </span>
                </div>
              </div>
            </div>

            {/* Stay & Transport Suggestions */}
            <div className="bg-light-surface-container-low border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
              <div>
                <h2 className="font-title text-title-md text-light-on-surface">Stay &amp; Transit Notes</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Illustrative planning suggestions — not verified live prices or availability.
                </p>
              </div>

              <div className="flex flex-col gap-gutter-xs pb-gutter-sm border-b border-light-outline-variant">
                <span className="font-label text-label-sm text-light-primary">Suggested Stay</span>
                <p className="font-title text-title-md text-light-on-surface">
                  {itinerary.suggestedStay.name}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {itinerary.suggestedStay.details}
                </p>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-primary">Transportation</span>
                <p className="font-title text-title-md text-light-on-surface">
                  {itinerary.transportation.title}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {itinerary.transportation.details}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
