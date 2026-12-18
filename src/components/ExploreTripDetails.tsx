import { useMemo, useState } from 'react';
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
import { ExploreRouteMap } from './ExploreRouteMap';
import { SafeImage } from './SafeImage';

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
    <div className="flex flex-col gap-gutter-xl">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToResults}
          className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Recommendations</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isRecalculating}
            onClick={onRecalculateRoute}
            className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low cursor-pointer disabled:opacity-60"
          >
            <span
              className={`material-symbols-outlined text-[18px] ${isRecalculating ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              refresh
            </span>
            <span>Recalculate Route</span>
          </button>
          <button
            type="button"
            onClick={onToggleSave}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-label text-label-md border cursor-pointer transition-colors ${
              isSaved
                ? 'bg-light-primary text-light-on-primary border-light-primary'
                : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:bg-light-primary-container'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isSaved ? 'bookmark' : 'bookmark_border'}
            </span>
            <span>{isSaved ? 'Saved' : 'Save Destination'}</span>
          </button>
        </div>
      </div>

      {/* A. Trip Overview Header */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-1.5 max-w-2xl">
            <span className="font-label text-label-md uppercase tracking-widest text-light-primary">
              {details.destination.recommendationLabel} · {details.destination.category}
            </span>
            <h2 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface">
              {request.originLocation.mainText} → {details.destination.name}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {details.destination.whyRecommended}
            </p>
          </div>

          <div className="rounded-lg bg-light-surface border border-light-outline-variant px-4 py-3 flex flex-col gap-0.5 shrink-0">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Estimated Total Budget
            </span>
            <span className="font-mono text-headline-md text-light-primary tabular-nums">
              {formatInr(budget.totalInr)}
            </span>
            <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
              {formatInr(budget.perPersonInr)} / person · {request.totalTravellers} travellers
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
          <div>
            <span className="font-label text-label-sm text-light-on-surface-variant block">
              Travel Date
            </span>
            <span className="font-mono text-mono-md text-light-on-surface">
              {request.travelDate}
            </span>
          </div>
          <div>
            <span className="font-label text-label-sm text-light-on-surface-variant block">
              Duration
            </span>
            <span className="font-mono text-mono-md text-light-on-surface">
              {request.durationDays} {request.durationDays === 1 ? 'Day' : 'Days'}
            </span>
          </div>
          <div>
            <span className="font-label text-label-sm text-light-on-surface-variant block">
              Travellers
            </span>
            <span className="font-body text-body-md text-light-on-surface">
              {request.adults}A{request.children > 0 ? ` + ${request.children}C` : ''} (
              {request.groupType})
            </span>
          </div>
          <div>
            <span className="font-label text-label-sm text-light-on-surface-variant block">
              Total Distance
            </span>
            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
              {details.route.totalDistanceKm} km round trip
            </span>
          </div>
          <div>
            <span className="font-label text-label-sm text-light-on-surface-variant block">
              Est. Driving Time
            </span>
            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
              {formatMins(details.route.totalDriveMinutes)}
            </span>
          </div>
          <div>
            <span className="font-label text-label-sm text-light-on-surface-variant block">
              Expected Return
            </span>
            <span className="font-mono text-mono-md text-light-primary tabular-nums">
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

      {/* Main Split: Timeline + Smart Alternative Stops */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left 8 Cols: Realistic Travel Timeline */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-light-outline-variant pb-4">
              <div>
                <span className="font-label text-label-md uppercase tracking-widest text-light-primary block">
                  Day-by-Day Travel Timeline
                </span>
                <h3 className="font-display text-headline-md text-light-on-surface">
                  {currentDaySchedule?.headline}
                </h3>
              </div>

              {details.schedule.length > 1 && (
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="Trip days">
                  {details.schedule.map((d) => (
                    <button
                      key={d.dayNumber}
                      type="button"
                      role="tab"
                      aria-selected={selectedDay === d.dayNumber}
                      onClick={() => setSelectedDay(d.dayNumber)}
                      className={`rounded-full px-3.5 py-1.5 font-label text-label-md border cursor-pointer transition-colors ${
                        selectedDay === d.dayNumber
                          ? 'bg-light-primary text-light-on-primary border-light-primary'
                          : 'bg-light-surface text-light-on-surface border-light-outline-variant hover:bg-light-surface-container-low'
                      }`}
                    >
                      Day {d.dayNumber}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {currentDaySchedule && (
              <div className="flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm text-light-on-surface-variant font-mono">
                  <span>{currentDaySchedule.dateLabel}</span>
                  <span>
                    Day drive: {formatMins(currentDaySchedule.totalDayDriveMin)} ·{' '}
                    {currentDaySchedule.totalDayDistanceKm} km
                  </span>
                </div>

                {currentDaySchedule.checkOutNote && (
                  <div className="p-3 rounded-lg bg-light-surface border border-light-outline-variant font-body text-body-sm text-light-on-surface">
                    <span className="font-medium">Morning check-out: </span>
                    {currentDaySchedule.checkOutNote}
                  </div>
                )}

                {currentDaySchedule.feasibilityWarnings.length > 0 && (
                  <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 flex flex-col gap-1">
                    {currentDaySchedule.feasibilityWarnings.map((w, i) => (
                      <p key={i} className="font-body text-body-sm text-amber-950">
                        {w}
                      </p>
                    ))}
                  </div>
                )}

                {currentDaySchedule.dayNumber === 1 && (
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-light-surface border border-light-outline-variant">
                    <span className="material-symbols-outlined text-[20px] text-light-primary">
                      departure_board
                    </span>
                    <div className="font-body text-body-sm">
                      <span className="font-medium text-light-on-surface">
                        Recommended departure:{' '}
                      </span>
                      <span className="font-mono text-light-primary">
                        {details.tips.recommendedStartWindow}
                      </span>
                    </div>
                  </div>
                )}

                {/* Stop Cards */}
                <div className="flex flex-col gap-gutter-md">
                  {currentDaySchedule.items.map((item) => {
                    const stop = item.stop;
                    const movableIdx = activeMovableStops.findIndex((s) => s.id === stop.id);
                    const canMoveUp = movableIdx > 0;
                    const canMoveDown =
                      movableIdx !== -1 && movableIdx < activeMovableStops.length - 1;

                    return (
                      <div
                        key={stop.id}
                        className="rounded-xl border border-light-outline-variant bg-light-surface p-gutter-md flex flex-col sm:flex-row gap-gutter-md"
                      >
                        {stop.photo && (
                          <div className="w-full sm:w-36 aspect-[4/3] sm:aspect-square rounded-lg overflow-hidden bg-light-surface-container shrink-0 relative">
                            <SafeImage
                              src={stop.photo.url}
                              alt={stop.name}
                              fallbackLabel={stop.name}
                              className="w-full h-full object-cover"
                            />
                            {stop.photo.attributions[0] && (
                              <span className="absolute bottom-1 right-1 bg-deep-charcoal/70 text-pure-white text-[9px] px-1.5 py-0.5 rounded">
                                {stop.photo.attributions[0].displayName}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex-1 flex flex-col gap-2 min-w-0">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <span className="font-label text-label-sm uppercase tracking-wider text-light-primary block">
                                {stop.kind === 'meal'
                                  ? `${stop.mealSlot || 'Meal Break'} · ${stop.categoryLabel}`
                                  : stop.categoryLabel}{' '}
                                · Drive {item.driveFromPrevMin} min ({item.driveFromPrevKm} km)
                              </span>
                              <h4 className="font-headline text-title-lg text-light-on-surface">
                                {stop.name}
                              </h4>
                            </div>

                            {/* Interactive Reorder & Remove */}
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={!canMoveUp || isRecalculating}
                                aria-label={`Move ${stop.name} earlier`}
                                onClick={() => onMoveStop(stop.id, 'up')}
                                className="w-8 h-8 rounded-full border border-light-outline-variant bg-light-surface-container-lowest flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40 cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[16px]">
                                  arrow_upward
                                </span>
                              </button>
                              <button
                                type="button"
                                disabled={!canMoveDown || isRecalculating}
                                aria-label={`Move ${stop.name} later`}
                                onClick={() => onMoveStop(stop.id, 'down')}
                                className="w-8 h-8 rounded-full border border-light-outline-variant bg-light-surface-container-lowest flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-40 cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[16px]">
                                  arrow_downward
                                </span>
                              </button>
                              {activeMovableStops.length > 1 && (
                                <button
                                  type="button"
                                  disabled={isRecalculating}
                                  aria-label={`Remove ${stop.name}`}
                                  onClick={() => onRemoveStop(stop.id)}
                                  className="w-8 h-8 rounded-full border border-light-outline-variant bg-light-surface-container-lowest flex items-center justify-center text-light-error hover:bg-light-error/10 disabled:opacity-40 cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-[16px]">
                                    close
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Arrival / Visit / Departure Times */}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-mono-md text-light-on-surface">
                            <span>Arrive {item.arrivalTime}</span>
                            <span>· Stay {stop.recommendedDurationMin} min</span>
                            <span>· Depart {item.departureTime}</span>
                          </div>

                          <p className="font-body text-body-sm text-light-on-surface">
                            {stop.whyRecommended}
                          </p>

                          {/* Verified Google Place Metadata */}
                          <div className="pt-2 border-t border-light-outline-variant/70 flex flex-col gap-1 text-[12px] font-body text-light-on-surface-variant">
                            <span>
                              <strong className="text-light-on-surface">Address:</strong>{' '}
                              {stop.address || 'Verified coordinates'}
                            </span>
                            <div className="flex flex-wrap gap-x-4 gap-y-0.5 font-mono text-[11px]">
                              <span>Place ID: {stop.placeId}</span>
                              <span>
                                Coords: {stop.lat.toFixed(4)}, {stop.lng.toFixed(4)}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
                              <span
                                className={
                                  item.openingStatus === 'open'
                                    ? 'text-light-primary font-medium'
                                    : item.openingStatus === 'closed'
                                      ? 'text-light-error font-medium'
                                      : 'text-light-on-surface-variant'
                                }
                              >
                                {item.openingNote}
                              </span>
                              <span>· {stop.entryFeeNote}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {currentDaySchedule.checkInNote && (
                  <div className="p-3.5 rounded-lg bg-light-primary-container/50 border border-light-primary/30 flex flex-col gap-1">
                    <span className="font-label text-label-md text-light-on-primary-container">
                      Overnight Stay Area Recommendation
                    </span>
                    <p className="font-body text-body-sm text-light-on-surface">
                      {currentDaySchedule.checkInNote}
                    </p>
                    {details.stayAreaNotes.length > 0 && (
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Verified nearby stays: {details.stayAreaNotes.join(' · ')}
                      </p>
                    )}
                  </div>
                )}

                {currentDaySchedule.returnLeg && (
                  <div className="p-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-[20px] text-light-primary">
                        home
                      </span>
                      <div className="font-body text-body-sm">
                        <span className="font-medium text-light-on-surface block">
                          Return journey to {request.originLocation.mainText}
                        </span>
                        <span className="text-light-on-surface-variant">
                          Depart {currentDaySchedule.returnLeg.departureTime} ·{' '}
                          {formatMins(currentDaySchedule.returnLeg.driveMinutes)} (
                          {currentDaySchedule.returnLeg.distanceKm} km)
                        </span>
                      </div>
                    </div>
                    <div className="font-mono text-mono-md text-light-primary font-medium tabular-nums">
                      Home ~{currentDaySchedule.returnLeg.arrivalHomeTime}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* F. Best Time to Travel & Practical Travel Tips */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
            <div>
              <span className="font-label text-label-md uppercase tracking-widest text-light-primary block">
                Timing &amp; Practical Notes
              </span>
              <h3 className="font-display text-headline-md text-light-on-surface">
                Best time to travel &amp; route tips
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md font-body text-body-sm">
              <div className="p-3.5 rounded-lg bg-light-surface border border-light-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface-variant block mb-1">
                  Travel date &amp; crowds
                </span>
                <p className="text-light-on-surface">{details.tips.dateSummary}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-light-surface border border-light-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface-variant block mb-1">
                  Daylight &amp; return pacing
                </span>
                <p className="text-light-on-surface">{details.tips.daylightNote}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-light-surface border border-light-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface-variant block mb-1">
                  Attraction hours verification
                </span>
                <p className="text-light-on-surface">{details.tips.hoursVerificationNote}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-light-surface border border-light-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface-variant block mb-1">
                  Seasonal &amp; road guidance
                </span>
                <p className="text-light-on-surface">{details.tips.seasonalNote}</p>
              </div>
            </div>

            <p className="font-body text-label-sm text-light-on-surface-variant">
              {details.tips.liveDataDisclaimer}
            </p>
          </section>
        </div>

        {/* Right 4 Cols: Smart Alternative Stops & Smart Budget Calculator */}
        <div className="lg:col-span-4 flex flex-col gap-gutter-lg">
          {/* Smart Alternative Stops */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div>
              <span className="font-label text-label-md uppercase tracking-widest text-light-primary block">
                Along-Route Discovery
              </span>
              <h3 className="font-display text-headline-sm text-light-on-surface">
                Smart alternative stops
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Real viewpoints, waterfalls, temples, and food spots near your driving corridor.
              </p>
            </div>

            {availableAlternatives.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant py-2">
                All discovered en-route stops are currently included in your itinerary.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {availableAlternatives.map((alt) => (
                  <div
                    key={alt.id}
                    className="p-3.5 rounded-lg bg-light-surface border border-light-outline-variant flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-label text-label-sm text-light-primary block">
                          {alt.categoryLabel}
                        </span>
                        <h4 className="font-headline text-title-md text-light-on-surface">
                          {alt.name}
                        </h4>
                      </div>
                      <button
                        type="button"
                        disabled={isRecalculating}
                        onClick={() => onAddAlternativeStop(alt)}
                        className="inline-flex items-center gap-1 rounded-full bg-light-primary text-light-on-primary px-3 py-1 font-label text-label-sm hover:bg-light-on-primary-container cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        <span className="material-symbols-outlined text-[14px]">add</span>
                        <span>Add stop</span>
                      </button>
                    </div>

                    <div className="font-mono text-[12px] text-light-on-surface-variant flex flex-wrap gap-x-3">
                      <span>+{alt.detourDistanceKm ?? 2} km detour</span>
                      <span>· +{alt.detourExtraMinutes ?? 10} min drive</span>
                      <span>· {alt.recommendedDurationMin} min visit</span>
                    </div>

                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {alt.whyRecommended}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Smart Trip Budget Calculator */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div>
              <span className="font-label text-label-md uppercase tracking-widest text-light-primary block">
                Interactive Cost Planner
              </span>
              <h3 className="font-display text-headline-sm text-light-on-surface">
                Smart trip budget calculator
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Edit any amount or mark expenses as Confirmed vs. Estimated.
              </p>
            </div>

            {/* Fuel Configuration for Own Car / Rental / Bike */}
            {showFuelControls && (
              <div className="p-3.5 rounded-lg bg-light-surface border border-light-outline-variant flex flex-col gap-2.5">
                <span className="font-label text-label-sm text-light-on-surface">
                  Vehicle fuel assumptions ({request.transport})
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label
                      htmlFor="fuel-type-select"
                      className="font-label text-[11px] text-light-on-surface-variant block mb-1"
                    >
                      Fuel
                    </label>
                    <select
                      id="fuel-type-select"
                      value={fuelConfig.fuelType}
                      onChange={(e) => handleFuelTypeChange(e.target.value as FuelType)}
                      className="w-full rounded-sm border border-light-outline-variant bg-light-surface-container-lowest px-2 py-1.5 font-body text-body-sm"
                    >
                      <option value="Petrol">Petrol</option>
                      <option value="Diesel">Diesel</option>
                      <option value="CNG">CNG</option>
                      <option value="EV">EV</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="fuel-mileage-input"
                      className="font-label text-[11px] text-light-on-surface-variant block mb-1"
                    >
                      Mileage ({fuelConfig.fuelType === 'EV' ? 'km/kWh' : 'km/L'})
                    </label>
                    <input
                      id="fuel-mileage-input"
                      type="number"
                      min={1}
                      max={150}
                      value={fuelConfig.mileageKmPerUnit}
                      onChange={(e) =>
                        setFuelConfig((prev) => ({
                          ...prev,
                          mileageKmPerUnit: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      className="w-full rounded-sm border border-light-outline-variant bg-light-surface-container-lowest px-2 py-1.5 font-mono text-body-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="fuel-price-input"
                      className="font-label text-[11px] text-light-on-surface-variant block mb-1"
                    >
                      Price (₹)
                    </label>
                    <input
                      id="fuel-price-input"
                      type="number"
                      min={1}
                      max={500}
                      value={fuelConfig.fuelPriceInrPerUnit}
                      onChange={(e) =>
                        setFuelConfig((prev) => ({
                          ...prev,
                          fuelPriceInrPerUnit: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      className="w-full rounded-sm border border-light-outline-variant bg-light-surface-container-lowest px-2 py-1.5 font-mono text-body-sm tabular-nums"
                    />
                  </div>
                </div>
                <p className="font-body text-[11px] text-light-on-surface-variant">
                  {budget.fuelSummaryNote}
                </p>
              </div>
            )}

            {/* 10 Editable Budget Rows */}
            <div className="divide-y divide-light-outline-variant/60">
              {budget.categories.map((cat) => (
                <div key={cat.key} className="py-2.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-body text-body-sm font-medium text-light-on-surface">
                      {cat.label}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleConfirmed(cat.key, cat.confirmed)}
                        className={`rounded-full px-2 py-0.5 font-label text-[10px] border cursor-pointer ${
                          cat.confirmed
                            ? 'border-light-primary bg-light-primary-container text-light-on-primary-container'
                            : 'border-light-outline-variant bg-light-surface text-light-on-surface-variant'
                        }`}
                      >
                        {cat.confirmed ? 'Confirmed' : 'Estimated'}
                      </button>

                      <div className="relative flex items-center">
                        <span className="font-mono text-[12px] text-light-on-surface-variant mr-1">
                          ₹
                        </span>
                        <input
                          type="number"
                          aria-label={`${cat.label} cost in INR`}
                          min={0}
                          value={cat.amountInr}
                          onChange={(e) => handleOverrideAmount(cat.key, e.target.value)}
                          className="w-20 rounded-sm border border-light-outline-variant bg-light-surface px-2 py-1 font-mono text-[13px] text-right tabular-nums focus:border-light-primary focus:outline-none"
                        />
                      </div>

                      {cat.isEdited && (
                        <button
                          type="button"
                          title="Reset to calculated estimate"
                          onClick={() => handleResetCategory(cat.key)}
                          className="text-[11px] font-label text-light-primary hover:underline cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                  <span className="font-body text-[11px] text-light-on-surface-variant">
                    {cat.note}
                  </span>
                </div>
              ))}
            </div>

            {/* Totals & Comparison */}
            <div className="p-3.5 rounded-lg bg-light-surface border border-light-outline-variant flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between">
                <span className="font-label text-label-md text-light-on-surface">
                  Total estimated trip
                </span>
                <span className="font-mono text-title-lg text-light-primary tabular-nums">
                  {formatInr(budget.totalInr)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-body-sm text-light-on-surface-variant font-mono">
                <span>Cost per person</span>
                <span className="tabular-nums">{formatInr(budget.perPersonInr)}</span>
              </div>
              <div className="flex items-baseline justify-between text-[12px] text-light-on-surface-variant font-mono">
                <span>Confirmed vs Estimated</span>
                <span className="tabular-nums">
                  {formatInr(budget.confirmedTotalInr)} / {formatInr(budget.estimatedTotalInr)}
                </span>
              </div>
              <div
                className={`mt-1 pt-2 border-t border-light-outline-variant text-body-sm font-medium ${
                  budget.status === 'over' ? 'text-warning' : 'text-light-primary'
                }`}
              >
                {budget.statusLabel}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
