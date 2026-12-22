import { useMemo, useState } from 'react';
import exploreHighwayImg from '../assets/images/explore_scenic_coastal_highway_1797826620674.jpg';
import type {
  ExploreBudgetCategoryKey,
  ExploreBudgetOverride,
  ExploreFuelConfig,
  ExplorePlaceStop,
  ExploreSearchRequest,
  ExploreTripDetailsState,
  FuelType,
} from '../types/explore';
import {
  calculateExploreBudget,
  DEFAULT_FUEL_PRESETS,
  formatInr,
  getDefaultFuelConfig,
} from '../utils/exploreBudget';
import { ExploreBudgetPanel } from './ExploreBudgetPanel';
import { ExploreRouteMap } from './ExploreRouteMap';
import { SafeImage } from './SafeImage';
import { AlertBanner, Button, IconButton } from './ui';

interface ExploreTripDetailsProps {
  request: ExploreSearchRequest;
  details: ExploreTripDetailsState;
  isSaved: boolean;
  isRecalculating: boolean;
  routeError: string | null;
  onBackToResults: () => void;
  onToggleSave: () => void;
  onAddAlternativeStop: (stop: ExplorePlaceStop) => void;
  onRemoveStop: (stopId: string) => void;
  onMoveStop: (stopId: string, direction: 'up' | 'down') => void;
  onRecalculateRoute: () => void;
}

function formatMins(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function ExploreTripDetails({
  request,
  details,
  isSaved,
  isRecalculating,
  routeError,
  onBackToResults,
  onToggleSave,
  onAddAlternativeStop,
  onRemoveStop,
  onMoveStop,
  onRecalculateRoute,
}: ExploreTripDetailsProps) {
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [fuelConfig, setFuelConfig] = useState<ExploreFuelConfig>(() =>
    getDefaultFuelConfig(request.transport)
  );
  const [budgetOverrides, setBudgetOverrides] = useState<
    Partial<Record<ExploreBudgetCategoryKey, ExploreBudgetOverride>>
  >({});

  const activePlaceIds = useMemo(
    () => new Set(details.stops.map((s) => s.placeId)),
    [details.stops]
  );

  const availableAlternatives = useMemo(
    () => details.alternativeStops.filter((a) => !activePlaceIds.has(a.placeId)),
    [details.alternativeStops, activePlaceIds]
  );

  const budget = useMemo(
    () =>
      calculateExploreBudget({
        request,
        totalDistanceKm: details.route.totalDistanceKm,
        stops: details.stops,
        tollAmountInr: details.route.tollAmountInr,
        hasUnknownToll: details.route.hasUnknownToll,
        fuelConfig,
        overrides: budgetOverrides,
      }),
    [request, details.route, details.stops, fuelConfig, budgetOverrides]
  );

  const currentDaySchedule =
    details.schedule.find((d) => d.dayNumber === selectedDay) || details.schedule[0];

  const firstDayReturn = details.schedule[details.schedule.length - 1]?.returnLeg;
  const activeMovableStops = details.stops.filter((s) => s.kind !== 'stay');

  const handleFuelTypeChange = (nextFuel: FuelType) => {
    const preset = DEFAULT_FUEL_PRESETS[nextFuel];
    setFuelConfig({
      fuelType: nextFuel,
      mileageKmPerUnit: request.transport === 'Bike' && nextFuel === 'Petrol' ? 38 : preset.mileage,
      fuelPriceInrPerUnit: preset.price,
    });
  };

  const handleOverrideAmount = (key: ExploreBudgetCategoryKey, rawVal: string) => {
    if (rawVal.trim() === '') {
      setBudgetOverrides((prev) => ({
        ...prev,
        [key]: { ...prev[key], amountInr: undefined },
      }));
      return;
    }
    const parsed = Number(rawVal);
    if (Number.isFinite(parsed) && parsed >= 0) {
      setBudgetOverrides((prev) => ({
        ...prev,
        [key]: { ...prev[key], amountInr: Math.round(parsed) },
      }));
    }
  };

  const handleToggleConfirmed = (key: ExploreBudgetCategoryKey, currentConfirmed: boolean) => {
    setBudgetOverrides((prev) => ({
      ...prev,
      [key]: { ...prev[key], confirmed: !currentConfirmed },
    }));
  };

  const handleResetCategory = (key: ExploreBudgetCategoryKey) => {
    setBudgetOverrides((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const showFuelControls =
    request.transport === 'Own car' ||
    request.transport === 'Rental car' ||
    request.transport === 'Bike';

  return (
    <div className="animate-tripora-fade-up flex flex-col gap-8 md:gap-10">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={onBackToResults}
          leftIcon={
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
          }
        >
          Back to Recommendations
        </Button>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="md"
            loading={isRecalculating}
            disabled={isRecalculating}
            onClick={onRecalculateRoute}
            leftIcon={
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                refresh
              </span>
            }
          >
            Recalculate Route
          </Button>
          <Button
            type="button"
            variant={isSaved ? 'primary' : 'outline'}
            size="md"
            aria-pressed={isSaved}
            onClick={onToggleSave}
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
            {isSaved ? 'Saved' : 'Save Destination'}
          </Button>
        </div>
      </div>

      {/* A. Trip Overview Header */}
      <section className="bg-surface border border-hairline rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex flex-col gap-2 max-w-2xl">
            <div className="flex items-center gap-2 font-label text-label-sm uppercase tracking-[0.16em] text-accent">
              <span>{details.destination.recommendationLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="text-ink-muted">{details.destination.category}</span>
            </div>
            <h2 className="font-display text-[28px] leading-[34px] md:text-[38px] md:leading-[44px] tracking-[-0.02em] text-ink">
              {request.originLocation.mainText} → {details.destination.name}
            </h2>
            <p className="font-body text-body-md text-ink-secondary text-pretty">
              {details.destination.whyRecommended}
            </p>
          </div>

          <div className="rounded-xl bg-subtle/70 border border-hairline px-5 py-4 flex flex-col gap-1 shrink-0 min-w-[220px]">
            <span className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted">
              Estimated Total Budget
            </span>
            <span className="font-display text-[30px] leading-[34px] text-accent tabular-nums">
              {formatInr(budget.totalInr)}
            </span>
            <span className="font-mono text-[12px] text-ink-secondary tabular-nums">
              {formatInr(budget.perPersonInr)} / person · {request.totalTravellers} travellers
            </span>
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById('explore-budget-breakdown')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }
              className="mt-1 inline-flex items-center gap-1 font-label text-label-sm text-accent hover:underline self-start cursor-pointer"
            >
              <span>View cost breakdown</span>
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                south
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5 pt-6 border-t border-hairline">
          <div>
            <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted block mb-0.5">
              Travel Date
            </span>
            <span className="font-mono text-mono-md text-ink tabular-nums">
              {request.travelDate}
            </span>
          </div>
          <div>
            <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted block mb-0.5">
              Duration
            </span>
            <span className="font-mono text-mono-md text-ink tabular-nums">
              {request.durationDays} {request.durationDays === 1 ? 'Day' : 'Days'}
            </span>
          </div>
          <div>
            <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted block mb-0.5">
              Travellers
            </span>
            <span className="font-body text-body-md font-medium text-ink">
              {request.adults}A{request.children > 0 ? ` + ${request.children}C` : ''} (
              {request.groupType})
            </span>
          </div>
          <div>
            <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted block mb-0.5">
              Total Distance
            </span>
            <span className="font-mono text-mono-md text-ink tabular-nums">
              {details.route.totalDistanceKm} km round trip
            </span>
          </div>
          <div>
            <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted block mb-0.5">
              Est. Driving Time
            </span>
            <span className="font-mono text-mono-md text-ink tabular-nums">
              {formatMins(details.route.totalDriveMinutes)}
            </span>
          </div>
          <div>
            <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted block mb-0.5">
              Expected Return
            </span>
            <span className="font-mono text-mono-md font-semibold text-accent tabular-nums">
              {firstDayReturn?.arrivalHomeTime || 'Evening'}
            </span>
          </div>
        </div>
      </section>

      {/* Interactive Google Map */}
      <ExploreRouteMap
        origin={request.originLocation}
        destination={details.destination}
        stops={details.stops}
        alternativeStops={details.alternativeStops}
        route={details.route}
        isRecalculating={isRecalculating}
        routeError={routeError}
        onRetryRoute={onRecalculateRoute}
        onAddAlternativeStop={onAddAlternativeStop}
      />

      {/* Main Split: Timeline + Smart Alternative Stops & Budget */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 8 Cols: Realistic Travel Timeline */}
        <div className="lg:col-span-8 flex flex-col gap-8">
          <div className="bg-surface border border-hairline rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-hairline pb-5">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase tracking-[0.16em] text-accent">
                  Day-by-Day Travel Timeline
                </span>
                <h3 className="font-display text-[24px] leading-[30px] text-ink">
                  {currentDaySchedule?.headline}
                </h3>
              </div>

              {details.schedule.length > 1 && (
                <div
                  className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-subtle border border-hairline self-start sm:self-auto"
                  role="tablist"
                  aria-label="Trip days"
                >
                  {details.schedule.map((d) => {
                    const active = selectedDay === d.dayNumber;
                    return (
                      <button
                        key={d.dayNumber}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedDay(d.dayNumber)}
                        className={`rounded-lg px-3.5 py-1.5 font-label text-label-md transition-all duration-state-change whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-surface text-ink shadow-xs border border-hairline font-semibold'
                            : 'text-ink-secondary hover:text-ink border border-transparent'
                        }`}
                      >
                        Day {d.dayNumber}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {currentDaySchedule && (
              <div key={currentDaySchedule.dayNumber} className="animate-tripora-fade-up flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm text-ink-secondary font-mono tabular-nums">
                  <span>{currentDaySchedule.dateLabel}</span>
                  <span>
                    Day drive: {formatMins(currentDaySchedule.totalDayDriveMin)} ·{' '}
                    {currentDaySchedule.totalDayDistanceKm} km
                  </span>
                </div>

                {currentDaySchedule.checkOutNote && (
                  <div className="p-3.5 rounded-xl bg-subtle/60 border border-hairline font-body text-body-sm text-ink">
                    <span className="font-semibold">Morning check-out: </span>
                    {currentDaySchedule.checkOutNote}
                  </div>
                )}

                {currentDaySchedule.feasibilityWarnings.length > 0 && (
                  <AlertBanner tone="warning" className="rounded-xl justify-start">
                    <div className="flex flex-col gap-1">
                      {currentDaySchedule.feasibilityWarnings.map((w, i) => (
                        <p key={i} className="font-body text-body-sm">
                          {w}
                        </p>
                      ))}
                    </div>
                  </AlertBanner>
                )}

                {currentDaySchedule.dayNumber === 1 && (
                  <div className="flex items-center gap-3 p-3.5 rounded-xl bg-subtle/60 border border-hairline">
                    <span
                      className="material-symbols-outlined text-[20px] text-accent shrink-0"
                      aria-hidden="true"
                    >
                      departure_board
                    </span>
                    <div className="font-body text-body-sm">
                      <span className="font-medium text-ink">Recommended departure: </span>
                      <span className="font-mono font-semibold text-accent">
                        {details.tips.recommendedStartWindow}
                      </span>
                    </div>
                  </div>
                )}

                {/* Timeline Stop Rows */}
                <div className="flex flex-col divide-y divide-hairline">
                  {currentDaySchedule.items.map((item) => {
                    const stop = item.stop;
                    const movableIdx = activeMovableStops.findIndex((s) => s.id === stop.id);
                    const canMoveUp = movableIdx > 0;
                    const canMoveDown =
                      movableIdx !== -1 && movableIdx < activeMovableStops.length - 1;

                    return (
                      <div
                        key={stop.id}
                        className="py-6 first:pt-2 last:pb-2 flex flex-col sm:flex-row gap-5"
                      >
                        {stop.photo && (
                          <div className="w-full sm:w-40 aspect-[4/3] sm:aspect-square rounded-xl overflow-hidden bg-muted shrink-0 relative">
                            <SafeImage
                              src={stop.photo.url}
                              alt={stop.name}
                              fallbackLabel={stop.name}
                              fallbackSrc={exploreHighwayImg}
                              className="w-full h-full object-cover object-center"
                            />
                            {stop.photo.attributions[0] && (
                              <span className="absolute bottom-1.5 right-1.5 bg-[#080D0B]/70 text-pure-white text-[9px] px-1.5 py-0.5 rounded">
                                {stop.photo.attributions[0].displayName}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex-1 flex flex-col gap-2.5 min-w-0">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <span className="font-label text-[11px] uppercase tracking-[0.14em] text-accent block">
                                {stop.kind === 'meal'
                                  ? `${stop.mealSlot || 'Meal Break'} · ${stop.categoryLabel}`
                                  : stop.categoryLabel}{' '}
                                · Drive {item.driveFromPrevMin} min ({item.driveFromPrevKm} km)
                              </span>
                              <h4 className="font-display text-[20px] leading-[26px] text-ink mt-0.5">
                                {stop.name}
                              </h4>
                            </div>

                            {/* Interactive Reorder & Remove */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <IconButton
                                variant="outline"
                                size="sm"
                                disabled={!canMoveUp || isRecalculating}
                                label={`Move ${stop.name} earlier`}
                                onClick={() => onMoveStop(stop.id, 'up')}
                              >
                                <span
                                  className="material-symbols-outlined text-[16px]"
                                  aria-hidden="true"
                                >
                                  arrow_upward
                                </span>
                              </IconButton>
                              <IconButton
                                variant="outline"
                                size="sm"
                                disabled={!canMoveDown || isRecalculating}
                                label={`Move ${stop.name} later`}
                                onClick={() => onMoveStop(stop.id, 'down')}
                              >
                                <span
                                  className="material-symbols-outlined text-[16px]"
                                  aria-hidden="true"
                                >
                                  arrow_downward
                                </span>
                              </IconButton>
                              {activeMovableStops.length > 1 && (
                                <IconButton
                                  variant="outline"
                                  size="sm"
                                  disabled={isRecalculating}
                                  label={`Remove ${stop.name}`}
                                  onClick={() => onRemoveStop(stop.id)}
                                  className="text-status-danger hover:bg-status-danger-soft hover:border-status-danger/40"
                                >
                                  <span
                                    className="material-symbols-outlined text-[16px]"
                                    aria-hidden="true"
                                  >
                                    close
                                  </span>
                                </IconButton>
                              )}
                            </div>
                          </div>

                          {/* Arrival / Visit / Departure Times */}
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-mono-md text-ink tabular-nums">
                            <span>Arrive {item.arrivalTime}</span>
                            <span className="text-ink-muted" aria-hidden="true">
                              ·
                            </span>
                            <span>Stay {stop.recommendedDurationMin} min</span>
                            <span className="text-ink-muted" aria-hidden="true">
                              ·
                            </span>
                            <span>Depart {item.departureTime}</span>
                          </div>

                          <p className="font-body text-body-sm text-ink-secondary leading-relaxed">
                            {stop.whyRecommended}
                          </p>

                          {/* Verified Google Place Metadata */}
                          <div className="pt-2.5 border-t border-hairline/70 flex flex-col gap-1 text-[12px] font-body text-ink-secondary">
                            <span>
                              <strong className="text-ink font-medium">Address:</strong>{' '}
                              {stop.address || 'Verified coordinates'}
                            </span>
                            <div className="flex flex-wrap gap-x-4 gap-y-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
                              <span>Place ID: {stop.placeId}</span>
                              <span>
                                Coords: {stop.lat.toFixed(4)}, {stop.lng.toFixed(4)}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                              <span
                                className={
                                  item.openingStatus === 'open'
                                    ? 'text-status-success font-medium'
                                    : item.openingStatus === 'closed'
                                      ? 'text-status-danger font-medium'
                                      : 'text-ink-secondary'
                                }
                              >
                                {item.openingNote}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{stop.entryFeeNote}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {currentDaySchedule.checkInNote && (
                  <div className="p-4 rounded-xl bg-accent-soft/60 border border-accent/25 flex flex-col gap-1">
                    <span className="font-label text-label-md font-semibold text-accent-soft-ink">
                      Overnight Stay Area Recommendation
                    </span>
                    <p className="font-body text-body-sm text-ink">
                      {currentDaySchedule.checkInNote}
                    </p>
                    {details.stayAreaNotes.length > 0 && (
                      <p className="font-body text-body-sm text-ink-secondary">
                        Verified nearby stays: {details.stayAreaNotes.join(' · ')}
                      </p>
                    )}
                  </div>
                )}

                {currentDaySchedule.returnLeg && (
                  <div className="p-4 rounded-xl bg-subtle border border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="material-symbols-outlined text-[20px] text-accent shrink-0"
                        aria-hidden="true"
                      >
                        home
                      </span>
                      <div className="font-body text-body-sm">
                        <span className="font-semibold text-ink block">
                          Return journey to {request.originLocation.mainText}
                        </span>
                        <span className="text-ink-secondary">
                          Depart {currentDaySchedule.returnLeg.departureTime} ·{' '}
                          {formatMins(currentDaySchedule.returnLeg.driveMinutes)} (
                          {currentDaySchedule.returnLeg.distanceKm} km)
                        </span>
                      </div>
                    </div>
                    <div className="font-mono text-mono-md text-accent font-semibold tabular-nums shrink-0">
                      Home ~{currentDaySchedule.returnLeg.arrivalHomeTime}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* F. Best Time to Travel & Practical Travel Tips */}
          <section className="bg-surface border border-hairline rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase tracking-[0.16em] text-accent">
                Timing &amp; Practical Notes
              </span>
              <h3 className="font-display text-[24px] leading-[30px] text-ink">
                Best time to travel &amp; route tips
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-body text-body-sm">
              <div className="p-4 rounded-xl bg-subtle/60 border border-hairline">
                <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted block mb-1.5">
                  Travel date &amp; crowds
                </span>
                <p className="text-ink leading-relaxed">{details.tips.dateSummary}</p>
              </div>
              <div className="p-4 rounded-xl bg-subtle/60 border border-hairline">
                <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted block mb-1.5">
                  Daylight &amp; return pacing
                </span>
                <p className="text-ink leading-relaxed">{details.tips.daylightNote}</p>
              </div>
              <div className="p-4 rounded-xl bg-subtle/60 border border-hairline">
                <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted block mb-1.5">
                  Attraction hours verification
                </span>
                <p className="text-ink leading-relaxed">{details.tips.hoursVerificationNote}</p>
              </div>
              <div className="p-4 rounded-xl bg-subtle/60 border border-hairline">
                <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted block mb-1.5">
                  Seasonal &amp; road guidance
                </span>
                <p className="text-ink leading-relaxed">{details.tips.seasonalNote}</p>
              </div>
            </div>

            <p className="font-body text-[12px] text-ink-muted">
              {details.tips.liveDataDisclaimer}
            </p>
          </section>
        </div>

        {/* Right 4 Cols: Sticky Smart Alternative Stops */}
        <div className="lg:col-span-4 lg:sticky lg:top-24 flex flex-col gap-8">
          {/* Smart Alternative Stops */}
          <section className="bg-surface border border-hairline rounded-2xl p-6 shadow-sm flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase tracking-[0.16em] text-accent">
                Along-Route Discovery
              </span>
              <h3 className="font-display text-[22px] leading-[28px] text-ink">
                Smart alternative stops
              </h3>
              <p className="font-body text-body-sm text-ink-secondary">
                Viewpoints, waterfalls, temples, and food spots near your driving corridor.
              </p>
            </div>

            {availableAlternatives.length === 0 ? (
              <p className="font-body text-body-sm text-ink-muted py-2">
                All discovered en-route stops are currently included in your itinerary.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-hairline">
                {availableAlternatives.map((alt) => (
                  <div key={alt.id} className="py-4 first:pt-1 last:pb-1 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-label text-[11px] uppercase tracking-wider text-accent block">
                          {alt.categoryLabel}
                        </span>
                        <h4 className="font-title text-title-md font-semibold text-ink">
                          {alt.name}
                        </h4>
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isRecalculating}
                        onClick={() => onAddAlternativeStop(alt)}
                        leftIcon={
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            add
                          </span>
                        }
                      >
                        Add stop
                      </Button>
                    </div>

                    <div className="font-mono text-[12px] text-ink-secondary flex flex-wrap gap-x-2 tabular-nums">
                      <span>+{alt.detourDistanceKm ?? 2} km detour</span>
                      <span aria-hidden="true">·</span>
                      <span>+{alt.detourExtraMinutes ?? 10} min drive</span>
                      <span aria-hidden="true">·</span>
                      <span>{alt.recommendedDurationMin} min visit</span>
                    </div>

                    <p className="font-body text-body-sm text-ink-secondary">
                      {alt.whyRecommended}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Full-Width Interactive Budget & Cost Breakdown */}
      <ExploreBudgetPanel
        request={request}
        budget={budget}
        fuelConfig={fuelConfig}
        showFuelControls={showFuelControls}
        onFuelTypeChange={handleFuelTypeChange}
        onFuelConfigChange={setFuelConfig}
        onOverrideAmount={handleOverrideAmount}
        onToggleConfirmed={handleToggleConfirmed}
        onResetCategory={handleResetCategory}
        onResetAllOverrides={() => setBudgetOverrides({})}
      />
    </div>
  );
}
