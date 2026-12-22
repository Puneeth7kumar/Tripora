import { useMemo, useState } from 'react';
import heroFjordImg from '../assets/images/hero_alpine_fjord_sunrise_1797826620598.jpg';
import type { TravelStyle, TripItinerary } from '../types/tripora';
import { SafeImage } from './SafeImage';
import { AlertBanner, Button } from './ui';

interface MyTripsShelfProps {
  savedTrips: TripItinerary[];
  activeItinerary: TripItinerary;
  onSelectTrip: (trip: TripItinerary) => void;
  onToggleSaveTrip: (trip: TripItinerary) => void;
  onDeleteSavedTrip: (id: string) => void;
  onPlanNewTrip: () => void;
  onOpenTripBudget: (trip: TripItinerary) => void;
}

const STYLE_FILTERS: Array<'all' | TravelStyle> = [
  'all',
  'Budget',
  'Comfort',
  'Premium',
  'Luxury',
];

export function MyTripsShelf({
  savedTrips,
  activeItinerary,
  onSelectTrip,
  onToggleSaveTrip,
  onDeleteSavedTrip,
  onPlanNewTrip,
  onOpenTripBudget,
}: MyTripsShelfProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [styleFilter, setStyleFilter] = useState<'all' | TravelStyle>('all');
  const [isCollapsed, setIsCollapsed] = useState(false);

  const activeIsSaved = savedTrips.some((t) => t.id === activeItinerary.id);
  const totalPlannedDays = useMemo(
    () => savedTrips.reduce((sum, trip) => sum + (trip.daysCount || trip.days.length || 0), 0),
    [savedTrips]
  );

  const filteredTrips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return savedTrips.filter((trip) => {
      const matchStyle = styleFilter === 'all' || trip.style === styleFilter;
      const matchQuery =
        !q ||
        trip.title.toLowerCase().includes(q) ||
        trip.destination.toLowerCase().includes(q) ||
        trip.subtitleRegion.toLowerCase().includes(q);
      return matchStyle && matchQuery;
    });
  }, [savedTrips, searchQuery, styleFilter]);

  return (
    <section
      aria-labelledby="my-trips-heading"
      className="pb-10 mb-10 border-b border-hairline flex flex-col gap-6"
    >
      {/* My Trips Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="flex flex-col gap-2 max-w-2xl">
          <div className="flex items-center gap-2 text-accent">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              luggage
            </span>
            <span className="font-label text-label-sm uppercase tracking-[0.14em]">
              Personal Travel Library
            </span>
          </div>
          <h1
            id="my-trips-heading"
            className="font-display text-display-md-mobile md:text-[40px] md:leading-[46px] tracking-[-0.022em] text-ink text-balance"
          >
            My Trips
          </h1>
          <p className="font-body text-body-md text-ink-secondary text-pretty">
            Revisit saved itineraries, track visited stops, and inspect illustrative trip budgets across{' '}
            <span className="font-mono text-ink tabular-nums">{savedTrips.length}</span>{' '}
            saved {savedTrips.length === 1 ? 'journey' : 'journeys'}
            {totalPlannedDays > 0 && (
              <>
                {' '}
                ·{' '}
                <span className="font-mono text-ink tabular-nums">{totalPlannedDays}</span>{' '}
                total days planned
              </>
            )}
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {savedTrips.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setIsCollapsed((prev) => !prev)}
              leftIcon={
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  {isCollapsed ? 'expand_more' : 'expand_less'}
                </span>
              }
            >
              {isCollapsed ? `Show saved (${savedTrips.length})` : 'Collapse library'}
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={onPlanNewTrip}
            leftIcon={
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
            }
          >
            Plan new trip
          </Button>
        </div>
      </div>

      {/* Unsaved Draft Notice */}
      {!activeIsSaved && (
        <AlertBanner
          tone="info"
          icon="bookmark_add"
          className="rounded-xl justify-between"
          action={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onToggleSaveTrip(activeItinerary)}
            >
              Save to My Trips
            </Button>
          }
        >
          <span>
            Viewing an unsaved itinerary draft (<strong className="font-semibold">{activeItinerary.title}</strong>). Save it to keep it in your My Trips library.
          </span>
        </AlertBanner>
      )}

      {!isCollapsed && (
        <>
          {/* Filter & Search Bar (shown when multiple saved trips exist) */}
          {savedTrips.length > 1 && (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="relative w-full lg:max-w-xs">
                <span
                  className="material-symbols-outlined text-[18px] text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Filter saved trips"
                  placeholder="Filter by destination or title..."
                  className="w-full min-h-[38px] rounded-full border border-hairline bg-surface pl-10 pr-8 py-1.5 font-body text-body-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 [&::-webkit-search-cancel-button]:appearance-none"
                />
                {searchQuery.length > 0 && (
                  <button
                    type="button"
                    aria-label="Clear saved trip filter"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full inline-flex items-center justify-center text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                )}
              </div>

              <div
                role="group"
                aria-label="Filter saved trips by travel style"
                className="flex flex-wrap items-center gap-1.5"
              >
                {STYLE_FILTERS.map((style) => {
                  const active = styleFilter === style;
                  return (
                    <button
                      key={style}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStyleFilter(style)}
                      className={`rounded-full px-3 py-1.5 font-label text-label-md transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-accent text-accent-ink'
                          : 'bg-surface border border-hairline text-ink-secondary hover:text-ink hover:bg-subtle'
                      }`}
                    >
                      {style === 'all' ? 'All styles' : style}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Empty Library State */}
          {savedTrips.length === 0 ? (
            <div className="bg-surface border border-hairline rounded-2xl p-8 sm:p-10 text-center flex flex-col items-center gap-4 shadow-xs">
              <div className="w-12 h-12 rounded-full bg-accent-soft text-accent flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  luggage
                </span>
              </div>
              <div className="flex flex-col gap-1 max-w-md">
                <h2 className="font-display text-[24px] leading-[30px] text-ink">
                  Your saved trips library is empty
                </h2>
                <p className="font-body text-body-sm text-ink-secondary text-pretty">
                  Generate a custom journey with AI Planner or save the active draft below to revisit routes and budgets anytime.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <Button type="button" variant="primary" size="md" onClick={onPlanNewTrip}>
                  Plan your first trip
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => onToggleSaveTrip(activeItinerary)}
                >
                  Save current itinerary
                </Button>
              </div>
            </div>
          ) : filteredTrips.length === 0 ? (
            <div className="bg-surface border border-hairline rounded-2xl p-8 text-center flex flex-col items-center gap-3">
              <p className="font-body text-body-md text-ink-secondary">
                No saved trips match those filters.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setStyleFilter('all');
                }}
              >
                Reset filters
              </Button>
            </div>
          ) : (
            /* Saved Trips Passport Cards Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
              {filteredTrips.map((trip) => {
                const isActive = trip.id === activeItinerary.id;
                const totalStops = trip.days.reduce((sum, d) => sum + d.stops.length, 0);
                const visitedStops = trip.days.reduce(
                  (sum, d) => sum + d.stops.filter((s) => s.visited).length,
                  0
                );
                const progressPct =
                  totalStops > 0 ? Math.round((visitedStops / totalStops) * 100) : 0;

                return (
                  <article
                    key={trip.id}
                    className={`group bg-surface rounded-2xl overflow-hidden flex flex-col h-full transition-all duration-state-change ease-state-change hover:-translate-y-0.5 hover:shadow-md ${
                      isActive
                        ? 'border border-accent ring-1 ring-accent/25 shadow-sm'
                        : 'border border-hairline hover:border-border-strong shadow-xs'
                    }`}
                  >
                    <div
                      onClick={() => onSelectTrip(trip)}
                      className="relative h-40 overflow-hidden bg-subtle cursor-pointer"
                    >
                      <SafeImage
                        src={trip.coverImage}
                        alt={trip.coverAlt}
                        fallbackLabel={trip.title}
                        fallbackSrc={heroFjordImg}
                        loading="eager"
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/85 via-[#080D0B]/25 to-[#080D0B]/15"
                      />

                      <div className="absolute top-3 left-3.5 right-3 flex items-center justify-between gap-2">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 font-label text-label-sm uppercase tracking-[0.08em] text-[#A8DFC6]">
                            <span
                              className="material-symbols-outlined text-[14px]"
                              aria-hidden="true"
                            >
                              check_circle
                            </span>
                            <span>Active route</span>
                          </span>
                        ) : (
                          <span className="font-mono text-[11px] uppercase tracking-wider text-pure-white/85">
                            {trip.style}
                          </span>
                        )}

                        <button
                          type="button"
                          aria-label={`Remove ${trip.title} from My Trips`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSavedTrip(trip.id);
                          }}
                          className="w-8 h-8 rounded-full bg-surface/90 backdrop-blur-md border border-hairline text-ink-secondary hover:text-status-danger hover:border-status-danger/40 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            close
                          </span>
                        </button>
                      </div>

                      <div className="absolute bottom-3 left-3.5 right-3.5 flex items-baseline justify-between gap-2 text-pure-white">
                        <span className="font-label text-label-md text-pure-white/95 truncate">
                          {trip.destination}
                        </span>
                        <span className="font-mono text-[11px] text-pure-white/80 tabular-nums shrink-0">
                          {trip.daysCount}d · {trip.travelers}{' '}
                          {trip.travelers === 1 ? 'traveler' : 'travelers'}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 flex flex-col justify-between gap-4 flex-1">
                      <div
                        onClick={() => onSelectTrip(trip)}
                        className="flex flex-col gap-2 cursor-pointer"
                      >
                        <span className="font-label text-label-sm uppercase tracking-[0.06em] text-ink-muted">
                          {trip.dateRangeLabel} · {trip.style}
                        </span>

                        <div className="flex items-baseline justify-between gap-3">
                          <h2 className="font-display text-[20px] leading-[26px] text-ink group-hover:text-accent transition-colors line-clamp-1">
                            {trip.title}
                          </h2>
                          <span className="font-mono text-mono-md text-accent tabular-nums shrink-0">
                            {trip.budget.totalLabel}
                          </span>
                        </div>

                        {totalStops > 0 && (
                          <div className="pt-1 flex flex-col gap-1.5">
                            <div className="flex items-center justify-between font-mono text-[11px] text-ink-muted tabular-nums">
                              <span>Itinerary progress</span>
                              <span>
                                {visitedStops}/{totalStops} stops
                              </span>
                            </div>
                            <div
                              className="w-full h-1.5 rounded-full bg-subtle overflow-hidden"
                              aria-hidden="true"
                            >
                              <div
                                className="h-full bg-accent transition-all duration-300"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-hairline flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onSelectTrip(trip)}
                          className="inline-flex items-center gap-1 font-label text-label-md text-accent hover:text-accent-hover transition-colors cursor-pointer"
                        >
                          <span>{isActive ? 'Viewing below' : 'Open itinerary'}</span>
                          <span
                            className="material-symbols-outlined text-[15px]"
                            aria-hidden="true"
                          >
                            {isActive ? 'south' : 'arrow_forward'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenTripBudget(trip)}
                          className="font-label text-label-md text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                        >
                          Budget
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
