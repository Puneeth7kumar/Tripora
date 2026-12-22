import { useEffect, useRef, useState } from 'react';
import heroFjordImg from '../assets/images/hero_alpine_fjord_sunrise_1797826620598.jpg';
import type { TripItinerary } from '../types/tripora';
import {
  generateItineraryStream,
  RequestCancelledError,
} from '../utils/itineraryClient';
import { ItineraryBudgetBreakdown } from './ItineraryBudgetBreakdown';
import { MyTripsShelf } from './MyTripsShelf';
import { SafeImage } from './SafeImage';
import { AlertBanner, Button, SegmentedControl } from './ui';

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
  const [workspaceTab, setWorkspaceTab] = useState<'timeline' | 'budget'>('timeline');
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
    const transport =
      itinerary.transportPreference || itinerary.transportation.title || 'Private car / SUV';
    const accommodation =
      itinerary.accommodationPreference ||
      itinerary.suggestedStay.name ||
      'Heritage estate / Boutique stay';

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

  const waypoints =
    itinerary.waypoints.length >= 4
      ? itinerary.waypoints.slice(0, 4)
      : [
          itinerary.waypoints[0] || itinerary.destination,
          itinerary.waypoints[1] || 'Viewpoint',
          itinerary.waypoints[2] || 'Craft Quarter',
          itinerary.waypoints[3] || 'Return',
        ];

  const compactWaypoint = (label: string) =>
    label.length > 15 ? `${label.slice(0, 14).trimEnd()}…` : label;

  const visibleDays =
    selectedDay === 'all'
      ? itinerary.days
      : itinerary.days.filter((d) => d.dayNumber === selectedDay);

  const totalStops = itinerary.days.reduce((sum, day) => sum + day.stops.length, 0);
  const visitedStops = itinerary.days.reduce(
    (sum, day) => sum + day.stops.filter((s) => s.visited).length,
    0
  );

  return (
    <div className="animate-tripora-fade-up max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 pt-6 md:pt-10 pb-16 md:pb-24">
      {/* My Trips Library Shelf */}
      <MyTripsShelf
        savedTrips={savedTrips}
        activeItinerary={itinerary}
        onSelectTrip={(trip) => {
          const sameTrip = trip.id === itinerary.id;
          setSelectedDay('all');
          setWorkspaceTab('timeline');
          onSelectTrip(trip);
          if (sameTrip) {
            document
              .getElementById('active-itinerary-dossier')
              ?.scrollIntoView({ behavior: 'smooth' });
          }
        }}
        onToggleSaveTrip={onToggleSaveTrip}
        onDeleteSavedTrip={onDeleteSavedTrip}
        onPlanNewTrip={onBackToPlanner}
        onOpenTripBudget={(trip) => {
          onSelectTrip(trip);
          setWorkspaceTab('budget');
          setTimeout(() => {
            document
              .getElementById('itinerary-workspace-tabs')
              ?.scrollIntoView({ behavior: 'smooth' });
          }, 40);
        }}
      />

      {/* Editorial Destination Hero Dossier */}
      <section id="active-itinerary-dossier" className="pb-10">
        <div className="relative rounded-2xl overflow-hidden border border-hairline bg-[#0B1210] min-h-[380px] md:min-h-[450px] flex flex-col justify-between p-6 sm:p-8 lg:p-12 shadow-lg">
          <SafeImage
            src={itinerary.coverImage}
            alt={itinerary.coverAlt}
            fallbackLabel={itinerary.title}
            fallbackSrc={heroFjordImg}
            loading="eager"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/95 via-[#080D0B]/60 to-[#080D0B]/35"
          />

          {/* Top Navigation & Trip Telemetry */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBackToPlanner}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#080D0B]/55 backdrop-blur-md border border-pure-white/25 px-3.5 py-1.5 font-label text-label-md text-pure-white hover:bg-[#080D0B]/75 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                arrow_back
              </span>
              <span>Back to Planner</span>
            </button>

            <span className="font-mono text-label-md text-pure-white/90 tabular-nums hidden sm:inline">
              {itinerary.daysCount} Days · {itinerary.travelers}{' '}
              {itinerary.travelers === 1 ? 'Traveler' : 'Travelers'} · {itinerary.style}
            </span>
          </div>

          {/* Bottom Title, Narrative & Primary Controls */}
          <div className="relative z-10 flex flex-col xl:flex-row xl:items-end justify-between gap-8 pt-12">
            <div className="flex flex-col gap-3 max-w-2xl">
              <span className="font-label text-label-sm uppercase tracking-[0.14em] text-[#A8DFC6]">
                {itinerary.subtitleRegion}
              </span>

              {isEditing ? (
                <input
                  type="text"
                  value={itinerary.title}
                  aria-label="Edit itinerary title"
                  onChange={(e) => onUpdateItinerary({ ...itinerary, title: e.target.value })}
                  className="font-display text-display-lg-mobile md:text-[46px] md:leading-[52px] text-pure-white bg-[#080D0B]/65 backdrop-blur-md border border-pure-white/40 rounded-lg px-3.5 py-1.5 focus:outline-none focus:border-[#A8DFC6]"
                />
              ) : (
                <h2 className="font-display text-display-lg-mobile md:text-[48px] md:leading-[54px] tracking-[-0.025em] text-pure-white text-balance">
                  {itinerary.title}
                </h2>
              )}

              {itinerary.tripSummary && (
                <p className="font-body text-body-md text-pure-white/90 text-pretty max-w-xl">
                  {itinerary.tripSummary}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-pure-white/95 font-body text-body-md">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="material-symbols-outlined text-[17px] text-[#A8DFC6]"
                    aria-hidden="true"
                  >
                    calendar_today
                  </span>
                  <span>{itinerary.dateRangeLabel}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="material-symbols-outlined text-[17px] text-[#A8DFC6]"
                    aria-hidden="true"
                  >
                    directions_car
                  </span>
                  <span>{itinerary.distanceLabel}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="material-symbols-outlined text-[17px] text-[#A8DFC6]"
                    aria-hidden="true"
                  >
                    payments
                  </span>
                  <span className="font-mono text-mono-md tabular-nums">
                    Illustrative est. {itinerary.budget.totalLabel}
                  </span>
                </span>
              </div>
            </div>

            {/* Action Toolbar */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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
                className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-2.5 font-label text-label-lg transition-all duration-state-change whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                  isEditing
                    ? 'bg-soft-sage border-soft-sage text-[#0F3426] shadow-sm'
                    : 'bg-[#080D0B]/60 backdrop-blur-md border-pure-white/30 text-pure-white hover:bg-[#080D0B]/80'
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
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#080D0B]/60 backdrop-blur-md border border-pure-white/30 text-pure-white px-4 py-2.5 font-label text-label-lg hover:bg-[#080D0B]/80 transition-all duration-state-change whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <span
                  className={`material-symbols-outlined text-[18px] ${
                    isRegenerating ? 'animate-spin' : ''
                  }`}
                  aria-hidden="true"
                >
                  {isRegenerating ? 'progress_activity' : 'refresh'}
                </span>
                <span>{isRegenerating ? 'Refreshing...' : 'Regenerate'}</span>
              </button>

              <Button
                type="button"
                variant={isSaved ? 'primary' : 'inverted'}
                size="md"
                disabled={isRegenerating}
                onClick={handleSaveToggle}
                leftIcon={
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                    style={{ fontVariationSettings: isSaved ? "'FILL' 1" : "'FILL' 0" }}
                  >
                    bookmark
                  </span>
                }
              >
                {isSaved ? 'Saved to My Trips' : 'Save trip'}
              </Button>
            </div>
          </div>
        </div>

        {/* Live Regeneration Progress */}
        {isRegenerating && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 rounded-xl bg-surface border border-hairline px-5 py-3.5 shadow-xs flex items-center justify-between gap-4 animate-tripora-pop-in"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="material-symbols-outlined text-[18px] text-accent animate-spin shrink-0"
                aria-hidden="true"
              >
                progress_activity
              </span>
              <span className="font-body text-body-md text-ink truncate">{regenProgress}</span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleCancelRegenerate}>
              Cancel
            </Button>
          </div>
        )}

        {/* Status / Error Notices */}
        {statusNotice && !isRegenerating && (
          <AlertBanner
            tone="success"
            className="mt-4 rounded-xl justify-between animate-tripora-pop-in"
            action={
              <button
                type="button"
                aria-label="Dismiss notice"
                onClick={() => setStatusNotice(null)}
                className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            }
          >
            <span>{statusNotice}</span>
          </AlertBanner>
        )}

        {errorNotice && !isRegenerating && (
          <AlertBanner
            tone="danger"
            className="mt-4 rounded-xl justify-between animate-tripora-pop-in"
            action={
              <div className="flex items-center gap-2">
                <Button type="button" variant="danger" size="sm" onClick={handleRegenerate}>
                  Retry
                </Button>
                <button
                  type="button"
                  aria-label="Dismiss error"
                  onClick={() => setErrorNotice(null)}
                  className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
            }
          >
            <span>{errorNotice}</span>
          </AlertBanner>
        )}
      </section>

      {/* Workspace Mode Switcher */}
      <div
        id="itinerary-workspace-tabs"
        className="mb-8 flex flex-wrap items-center justify-between gap-4 scroll-mt-24"
      >
        <SegmentedControl
          value={workspaceTab}
          options={[
            {
              value: 'timeline',
              label: 'Day Timeline',
              icon: (
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  view_agenda
                </span>
              ),
            },
            {
              value: 'budget',
              label: 'Budget & Cost Breakdown',
              icon: (
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  payments
                </span>
              ),
            },
          ]}
          onChange={setWorkspaceTab}
          ariaLabel="Itinerary workspace view"
        />

        <span className="font-mono text-label-md text-ink-muted tabular-nums">
          {itinerary.daysCount} days · Est. {itinerary.budget.totalLabel}
        </span>
      </div>

      {workspaceTab === 'budget' ? (
        <ItineraryBudgetBreakdown
          itinerary={itinerary}
          onBackToTimeline={() => setWorkspaceTab('timeline')}
          onJumpToDay={(dayNumber) => {
            setSelectedDay(dayNumber);
            setWorkspaceTab('timeline');
          }}
        />
      ) : (
        /* Main Split Workspace: 7-col Day-by-Day Timeline + 5-col Sticky Route & Budget */
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Column: Day Filter Tabs & Editorial Timeline */}
        <div className="lg:col-span-7 flex flex-col gap-8">
          {/* Day Filter Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-hairline">
            <div
              className="flex flex-wrap items-center gap-2"
              role="tablist"
              aria-label="Filter itinerary by day"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedDay === 'all'}
                onClick={() => setSelectedDay('all')}
                className={`rounded-full px-3.5 py-1.5 font-label text-label-md transition-all duration-state-change whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedDay === 'all'
                    ? 'bg-accent text-accent-ink border border-transparent shadow-xs'
                    : 'bg-surface border border-hairline text-ink-secondary hover:text-ink hover:bg-subtle hover:border-border-strong'
                }`}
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
                    className={`rounded-full px-3.5 py-1.5 font-label text-label-md transition-all duration-state-change whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-accent text-accent-ink border border-transparent shadow-xs'
                        : 'bg-surface border border-hairline text-ink-secondary hover:text-ink hover:bg-subtle hover:border-border-strong'
                    }`}
                  >
                    <span>{day.tabLabel}</span>
                  </button>
                );
              })}
            </div>

            {totalStops > 0 && (
              <span className="font-mono text-label-md text-ink-muted tabular-nums whitespace-nowrap shrink-0">
                {visitedStops}/{totalStops} stops visited
              </span>
            )}
          </div>

          {/* Day Chapters */}
          {visibleDays.map((day, idx) => (
            <section
              key={day.dayNumber}
              className={`flex flex-col gap-5 ${
                idx > 0 ? 'pt-8 border-t border-hairline' : ''
              }`}
            >
              {/* Chapter Heading */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm uppercase tracking-[0.12em] text-accent">
                    {day.dateLabel}
                  </span>
                  <h2 className="font-display text-display-md-mobile md:text-[32px] md:leading-[38px] tracking-[-0.018em] text-ink text-balance">
                    {day.title}
                  </h2>
                </div>
                <span className="font-mono text-mono-md text-ink-muted shrink-0">
                  {day.locationLabel}
                </span>
              </div>

              {/* Architectural Vertical Timeline Track */}
              <div className="relative sm:pl-7 flex flex-col gap-4">
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute left-[9px] top-6 bottom-6 w-px bg-hairline"
                />

                {day.stops.map((stop) => {
                  const hasImage = Boolean(stop.image);

                  const stopHeader = (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {isEditing ? (
                        <input
                          type="text"
                          value={stop.time}
                          aria-label="Edit stop time"
                          onChange={(e) =>
                            updateStopField(day.dayNumber, stop.id, 'time', e.target.value)
                          }
                          className="w-28 rounded-DEFAULT border border-border-strong bg-subtle px-2.5 py-1 font-mono text-label-md text-accent focus:outline-none focus:border-accent"
                        />
                      ) : (
                        <span className="font-label text-label-sm uppercase tracking-[0.08em] text-accent">
                          {stop.period} · {stop.time}
                        </span>
                      )}
                      <span className="font-mono text-label-md text-ink-muted tabular-nums">
                        {stop.durationOrTransit}
                      </span>
                    </div>
                  );

                  const stopBody = isEditing ? (
                    <div className="flex flex-col gap-2">
                      <input
                        type="text"
                        value={stop.title}
                        aria-label="Edit stop title"
                        onChange={(e) =>
                          updateStopField(day.dayNumber, stop.id, 'title', e.target.value)
                        }
                        className="w-full rounded-DEFAULT border border-border-strong bg-subtle px-3 py-1.5 font-title text-title-md text-ink focus:outline-none focus:border-accent"
                      />
                      <textarea
                        rows={2}
                        value={stop.description}
                        aria-label="Edit stop description"
                        onChange={(e) =>
                          updateStopField(day.dayNumber, stop.id, 'description', e.target.value)
                        }
                        className="w-full rounded-DEFAULT border border-border-strong bg-subtle px-3 py-1.5 font-body text-body-sm text-ink-secondary focus:outline-none focus:border-accent"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      <h3 className="font-display text-[20px] leading-[26px] tracking-[-0.01em] text-ink">
                        {stop.title}
                      </h3>
                      <p className="font-body text-body-sm text-ink-secondary text-pretty">
                        {stop.description}
                      </p>
                    </div>
                  );

                  const stopFooter = (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-hairline">
                      <span className="font-mono text-mono-md text-ink-secondary tabular-nums">
                        {stop.costLabel}
                      </span>
                      <button
                        type="button"
                        aria-pressed={Boolean(stop.visited)}
                        onClick={() => toggleStopVisited(day.dayNumber, stop.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-label text-label-md transition-colors cursor-pointer ${
                          stop.visited
                            ? 'bg-accent-soft text-accent-soft-ink'
                            : 'text-accent hover:bg-subtle'
                        }`}
                      >
                        <span
                          className="material-symbols-outlined text-[16px]"
                          aria-hidden="true"
                          style={{
                            fontVariationSettings: stop.visited ? "'FILL' 1" : "'FILL' 0",
                          }}
                        >
                          {stop.visited ? 'check_circle' : 'radio_button_unchecked'}
                        </span>
                        <span>{stop.visited ? 'Visited' : 'Mark visited'}</span>
                      </button>
                    </div>
                  );

                  return (
                    <div key={stop.id} className="relative">
                      {/* Timeline Node */}
                      <span
                        aria-hidden="true"
                        className={`hidden sm:flex absolute -left-7 top-6 w-[18px] h-[18px] rounded-full items-center justify-center transition-colors ${
                          stop.visited
                            ? 'bg-accent border border-accent text-accent-ink'
                            : 'bg-surface border-2 border-accent'
                        }`}
                      >
                        {stop.visited && (
                          <span className="material-symbols-outlined text-[12px]">check</span>
                        )}
                      </span>

                      {hasImage ? (
                        <article
                          className={`bg-surface border rounded-xl overflow-hidden shadow-xs transition-all duration-state-change hover:shadow-sm ${
                            stop.visited
                              ? 'border-accent/35'
                              : 'border-hairline hover:border-border-strong'
                          }`}
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
                            <div className="relative sm:col-span-4 min-h-[180px] bg-subtle overflow-hidden">
                              <SafeImage
                                src={stop.image!}
                                alt={stop.imageAlt || stop.title}
                                fallbackLabel={stop.title}
                                fallbackSrc={heroFjordImg}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="sm:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
                              <div className="flex flex-col gap-2.5">
                                {stopHeader}
                                {stopBody}
                              </div>
                              {stopFooter}
                            </div>
                          </div>
                        </article>
                      ) : (
                        <article
                          className={`bg-surface border rounded-xl p-5 sm:p-6 shadow-xs flex flex-col gap-4 transition-all duration-state-change hover:shadow-sm ${
                            stop.visited
                              ? 'border-accent/35'
                              : 'border-hairline hover:border-border-strong'
                          }`}
                        >
                          <div className="flex flex-col gap-2.5">
                            {stopHeader}
                            {stopBody}
                          </div>
                          {stopFooter}
                        </article>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Daily Budget Breakdown Ledger */}
              {day.dailyBudget && (
                <div className="sm:ml-7 bg-subtle border border-hairline rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-label text-label-sm uppercase tracking-[0.08em] text-ink-secondary">
                      Day {day.dayNumber} budget (est.)
                    </span>
                    <span className="font-mono text-mono-md text-accent tabular-nums">
                      {day.dailyBudget.totalLabel}
                    </span>
                  </div>
                  <span className="font-mono text-label-sm text-ink-muted tabular-nums">
                    Stays {day.dailyBudget.staysLabel} · Transit {day.dailyBudget.transitLabel} ·
                    Dining {day.dailyBudget.diningLabel} · Activities{' '}
                    {day.dailyBudget.activitiesLabel}
                  </span>
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Right Column: Sticky Route Schematic, Budget Breakdown & Logistics */}
        <aside className="lg:col-span-5 flex flex-col gap-6 lg:sticky lg:top-24">
          {/* Architectural Route Overview Schematic */}
          <div className="bg-surface border border-hairline rounded-2xl overflow-hidden shadow-sm">
            <div className="p-5 sm:p-6 border-b border-hairline flex items-start justify-between gap-4">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-display text-title-lg text-ink">Route Overview</h2>
                <p className="font-body text-body-sm text-ink-secondary">
                  Illustrative schematic · {waypoints.length} stops across{' '}
                  {itinerary.destination.split(',')[0]}
                </p>
              </div>
              <span className="font-mono text-mono-md text-accent tabular-nums shrink-0">
                {itinerary.localDistanceLabel}
              </span>
            </div>

            <div className="bg-subtle p-5 sm:p-6">
              <svg
                viewBox="0 0 400 210"
                className="w-full h-auto"
                role="img"
                aria-label={`Illustrative route map connecting ${waypoints.join(', ')}`}
              >
                {/* Topographic contour lines */}
                <path
                  d="M10 165 Q 110 115, 210 150 T 390 125"
                  fill="none"
                  stroke="var(--tripora-border-strong)"
                  strokeOpacity="0.45"
                  strokeWidth="1.25"
                />
                <path
                  d="M20 85 Q 140 45, 240 80 T 385 55"
                  fill="none"
                  stroke="var(--tripora-border-strong)"
                  strokeOpacity="0.45"
                  strokeWidth="1.25"
                />
                <path
                  d="M15 35 Q 150 18, 270 35 T 390 22"
                  fill="none"
                  stroke="var(--tripora-border-hairline)"
                  strokeWidth="1"
                />

                {/* Dashed itinerary path */}
                <path
                  d="M72 145 C 102 105, 122 64, 162 64 C 212 64, 232 122, 272 126 C 308 130, 328 100, 344 88"
                  fill="none"
                  stroke="var(--tripora-accent-primary)"
                  strokeWidth="2.5"
                  strokeDasharray="5 4"
                  strokeLinecap="round"
                />

                {/* Waypoint 1 */}
                <circle
                  cx="72"
                  cy="145"
                  r="11"
                  fill="var(--tripora-accent-soft)"
                  stroke="var(--tripora-accent-primary)"
                  strokeWidth="1.5"
                />
                <text
                  x="72"
                  y="149"
                  textAnchor="middle"
                  fill="var(--tripora-accent-soft-ink)"
                  fontSize="10"
                  fontFamily="Spline Sans Mono, monospace"
                  fontWeight="600"
                >
                  1
                </text>
                <text
                  x="72"
                  y="174"
                  textAnchor="middle"
                  fill="var(--tripora-text-primary)"
                  fontSize="11.5"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="600"
                >
                  {compactWaypoint(waypoints[0])}
                </text>

                {/* Waypoint 2 */}
                <circle
                  cx="162"
                  cy="64"
                  r="11"
                  fill="var(--tripora-accent-soft)"
                  stroke="var(--tripora-accent-primary)"
                  strokeWidth="1.5"
                />
                <text
                  x="162"
                  y="68"
                  textAnchor="middle"
                  fill="var(--tripora-accent-soft-ink)"
                  fontSize="10"
                  fontFamily="Spline Sans Mono, monospace"
                  fontWeight="600"
                >
                  2
                </text>
                <text
                  x="162"
                  y="44"
                  textAnchor="middle"
                  fill="var(--tripora-text-primary)"
                  fontSize="11.5"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="500"
                >
                  {compactWaypoint(waypoints[1])}
                </text>

                {/* Waypoint 3 */}
                <circle
                  cx="272"
                  cy="126"
                  r="11"
                  fill="var(--tripora-accent-soft)"
                  stroke="var(--tripora-accent-primary)"
                  strokeWidth="1.5"
                />
                <text
                  x="272"
                  y="130"
                  textAnchor="middle"
                  fill="var(--tripora-accent-soft-ink)"
                  fontSize="10"
                  fontFamily="Spline Sans Mono, monospace"
                  fontWeight="600"
                >
                  3
                </text>
                <text
                  x="272"
                  y="155"
                  textAnchor="middle"
                  fill="var(--tripora-text-primary)"
                  fontSize="11.5"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="500"
                >
                  {compactWaypoint(waypoints[2])}
                </text>

                {/* Waypoint 4 */}
                <circle
                  cx="344"
                  cy="88"
                  r="11"
                  fill="var(--tripora-accent-primary)"
                />
                <text
                  x="344"
                  y="92"
                  textAnchor="middle"
                  fill="var(--tripora-accent-ink)"
                  fontSize="10"
                  fontFamily="Spline Sans Mono, monospace"
                  fontWeight="600"
                >
                  4
                </text>
                <text
                  x="344"
                  y="68"
                  textAnchor="middle"
                  fill="var(--tripora-text-primary)"
                  fontSize="11.5"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="500"
                >
                  {compactWaypoint(waypoints[3])}
                </text>
              </svg>
            </div>

            <div className="px-5 sm:px-6 py-3.5 border-t border-hairline flex flex-wrap items-center gap-x-2.5 gap-y-1 text-body-sm text-ink-secondary">
              {waypoints.map((wp, idx) => (
                <span key={`${wp}-${idx}`} className="inline-flex items-center gap-2">
                  <span className="font-mono text-label-sm text-accent tabular-nums">
                    0{idx + 1}
                  </span>
                  <span className="font-body text-body-sm text-ink">{wp}</span>
                  {idx < waypoints.length - 1 && (
                    <span className="text-ink-muted" aria-hidden="true">
                      →
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>

          {/* Budget Summary Card */}
          <div className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-5">
            <div className="flex items-baseline justify-between gap-4">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-display text-title-lg text-ink">Budget Summary</h2>
                <p className="font-body text-body-sm text-ink-secondary">
                  Illustrative estimate for {itinerary.travelers}{' '}
                  {itinerary.travelers === 1 ? 'traveler' : 'travelers'} · Not verified live prices
                </p>
              </div>
              <span className="font-mono text-headline-sm text-accent tabular-nums shrink-0">
                {itinerary.budget.totalLabel}
              </span>
            </div>

            <div
              className="w-full h-2 rounded-full bg-subtle overflow-hidden flex gap-0.5"
              aria-hidden="true"
            >
              <div
                className="h-full bg-accent"
                style={{ width: `${itinerary.budget.staysPct}%` }}
              />
              <div
                className="h-full bg-brass"
                style={{ width: `${itinerary.budget.transitPct}%` }}
              />
              <div
                className="h-full bg-accent/50"
                style={{ width: `${itinerary.budget.diningPct}%` }}
              />
              <div
                className="h-full bg-border-strong"
                style={{ width: `${itinerary.budget.activitiesPct}%` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 pt-4 border-t border-hairline">
              <div className="flex items-center justify-between gap-2 py-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-xs bg-accent shrink-0" aria-hidden="true" />
                  <span className="font-body text-body-sm text-ink-secondary truncate">Stays</span>
                </div>
                <span className="font-mono text-mono-md text-ink tabular-nums shrink-0">
                  {itinerary.budget.staysLabel}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 py-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-xs bg-brass shrink-0" aria-hidden="true" />
                  <span className="font-body text-body-sm text-ink-secondary truncate">
                    Transit
                  </span>
                </div>
                <span className="font-mono text-mono-md text-ink tabular-nums shrink-0">
                  {itinerary.budget.transitLabel}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 py-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-xs bg-accent/50 shrink-0" aria-hidden="true" />
                  <span className="font-body text-body-sm text-ink-secondary truncate">Dining</span>
                </div>
                <span className="font-mono text-mono-md text-ink tabular-nums shrink-0">
                  {itinerary.budget.diningLabel}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 py-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-xs bg-border-strong shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-body text-body-sm text-ink-secondary truncate">
                    Activities
                  </span>
                </div>
                <span className="font-mono text-mono-md text-ink tabular-nums shrink-0">
                  {itinerary.budget.activitiesLabel}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-hairline flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  setWorkspaceTab('budget');
                  window.scrollTo({ top: 380, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 font-label text-label-md text-accent hover:text-accent-hover transition-colors cursor-pointer"
              >
                <span>Open full cost breakdown</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </div>
          </div>

          {/* Stay & Transit Logistics Card */}
          <div className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-5">
            <div className="flex flex-col gap-0.5">
              <h2 className="font-display text-title-lg text-ink">Stay &amp; Transit Notes</h2>
              <p className="font-body text-body-sm text-ink-secondary">
                Illustrative planning suggestions — not verified live prices or availability.
              </p>
            </div>

            <div className="flex flex-col gap-1.5 pt-4 border-t border-hairline">
              <div className="flex items-center gap-1.5 text-accent">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  hotel
                </span>
                <span className="font-label text-label-sm uppercase tracking-[0.08em]">
                  Suggested Stay
                </span>
              </div>
              <p className="font-title text-title-md text-ink">
                {itinerary.suggestedStay.name}
              </p>
              <p className="font-body text-body-sm text-ink-secondary text-pretty">
                {itinerary.suggestedStay.details}
              </p>
            </div>

            <div className="flex flex-col gap-1.5 pt-4 border-t border-hairline">
              <div className="flex items-center gap-1.5 text-accent">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  directions_car
                </span>
                <span className="font-label text-label-sm uppercase tracking-[0.08em]">
                  Transportation
                </span>
              </div>
              <p className="font-title text-title-md text-ink">
                {itinerary.transportation.title}
              </p>
              <p className="font-body text-body-sm text-ink-secondary text-pretty">
                {itinerary.transportation.details}
              </p>
            </div>
          </div>
        </aside>
        </section>
      )}
    </div>
  );
}
