import { useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import exploreHighwayImg from '../assets/images/explore_scenic_coastal_highway_1797826620674.jpg';
import heroFjordImg from '../assets/images/hero_alpine_fjord_sunrise_1797826620598.jpg';
import {
  discoverExploreDestinations,
  loadDestinationTripDetails,
  recalculateTripRouteAndSchedule,
} from '../services/exploreMapsService';
import type {
  ExploreDestinationCandidate,
  ExplorePlaceStop,
  ExploreSearchRequest,
  ExploreTripDetailsState,
} from '../types/explore';
import { ExploreDiscoveryForm, type ExploreFormDraft } from './ExploreDiscoveryForm';
import { ExploreResultsGrid } from './ExploreResultsGrid';
import { ExploreTripDetails } from './ExploreTripDetails';
import { SafeImage } from './SafeImage';
import { AlertBanner } from './ui';

interface ExploreTripsViewProps {
  savedPlaceIds: string[];
  onToggleSavePlaceId: (placeId: string) => void;
}

function getUpcomingSaturdayIso(): string {
  const now = new Date();
  const day = now.getDay();
  const daysUntilSat = (6 - day + 7) % 7 || 7;
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilSat);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ExploreTripsView({
  savedPlaceIds,
  onToggleSavePlaceId,
}: ExploreTripsViewProps) {
  const placesLib = useMapsLibrary('places');
  const routesLib = useMapsLibrary('routes');
  const isMapsReady = Boolean(placesLib && routesLib);

  const [draft, setDraft] = useState<ExploreFormDraft>(() => ({
    origin: '',
    originLocation: null,
    durationOption: '1',
    customDays: 4,
    travelDate: getUpcomingSaturdayIso(),
    adults: 2,
    children: 0,
    groupType: 'Family',
    transport: 'Own car',
    budgetInr: 7000,
    budgetFlexible: true,
    flexibleRangePct: 20,
    interests: ['Waterfalls', 'Nature'],
    preferences: ['Balanced sightseeing', 'Scenic road trip'],
  }));

  const [activeRequest, setActiveRequest] = useState<ExploreSearchRequest | null>(null);
  const [results, setResults] = useState<ExploreDestinationCandidate[]>([]);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [progressMessage, setProgressMessage] = useState(
    'Finding nearby destinations suited to your trip...'
  );
  const [discoverError, setDiscoverError] = useState<string | null>(null);

  const [loadingDestinationId, setLoadingDestinationId] = useState<string | null>(null);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [selectedDetails, setSelectedDetails] = useState<ExploreTripDetailsState | null>(null);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  const resultsRef = useRef<HTMLDivElement | null>(null);

  const handleDiscoverSubmit = async (validated: ExploreSearchRequest) => {
    if (!placesLib || !routesLib || isDiscovering) return;

    setIsDiscovering(true);
    setDiscoverError(null);
    setDetailsError(null);
    setSelectedDetails(null);
    setActiveRequest(validated);
    setProgressMessage('Finding candidate destinations suited to your group and timeframe...');

    try {
      const discovered = await discoverExploreDestinations({
        request: validated,
        placesLib,
        routesLib,
        onProgress: (msg) => setProgressMessage(msg),
      });
      setResults(discovered);
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to discover nearby trips right now. Please try again.';
      setDiscoverError(message);
    } finally {
      setIsDiscovering(false);
    }
  };

  const handleOpenDetails = async (candidate: ExploreDestinationCandidate) => {
    if (!placesLib || !routesLib || !activeRequest || loadingDestinationId) return;

    setLoadingDestinationId(candidate.placeId);
    setDetailsError(null);
    setRouteError(null);

    try {
      const details = await loadDestinationTripDetails({
        request: activeRequest,
        destination: candidate,
        placesLib,
        routesLib,
      });
      setSelectedDetails(details);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to load full trip details right now. Please try again.';
      setDetailsError(msg);
    } finally {
      setLoadingDestinationId(null);
    }
  };

  const runRouteRecalculation = async (nextStops: ExplorePlaceStop[]) => {
    if (!routesLib || !activeRequest || !selectedDetails) return;

    setIsRecalculating(true);
    setRouteError(null);

    try {
      const updated = await recalculateTripRouteAndSchedule({
        request: activeRequest,
        destination: selectedDetails.destination,
        stops: nextStops,
        alternativeStops: selectedDetails.alternativeStops,
        stayAreaNotes: selectedDetails.stayAreaNotes,
        routesLib,
      });
      setSelectedDetails(updated);
    } catch (err: unknown) {
      setRouteError(
        err instanceof Error ? err.message : 'Unable to recalculate route right now.'
      );
    } finally {
      setIsRecalculating(false);
    }
  };

  const handleAddAlternativeStop = (altStop: ExplorePlaceStop) => {
    if (!selectedDetails || isRecalculating) return;
    if (selectedDetails.stops.some((s) => s.placeId === altStop.placeId)) return;

    const addedStop: ExplorePlaceStop = {
      ...altStop,
      kind: 'attraction',
      id: `added-${altStop.placeId}`,
    };

    const stayIdx = selectedDetails.stops.findIndex((s) => s.kind === 'stay');
    const nextStops = [...selectedDetails.stops];
    if (stayIdx !== -1) {
      nextStops.splice(stayIdx, 0, addedStop);
    } else {
      nextStops.push(addedStop);
    }

    setSelectedDetails((prev) => (prev ? { ...prev, stops: nextStops } : prev));
    void runRouteRecalculation(nextStops);
  };

  const handleRemoveStop = (stopId: string) => {
    if (!selectedDetails || isRecalculating) return;
    const movableCount = selectedDetails.stops.filter((s) => s.kind !== 'stay').length;
    if (movableCount <= 1) return;

    const nextStops = selectedDetails.stops.filter((s) => s.id !== stopId);
    setSelectedDetails((prev) => (prev ? { ...prev, stops: nextStops } : prev));
    void runRouteRecalculation(nextStops);
  };

  const handleMoveStop = (stopId: string, direction: 'up' | 'down') => {
    if (!selectedDetails || isRecalculating) return;

    const movable = selectedDetails.stops.filter((s) => s.kind !== 'stay');
    const stays = selectedDetails.stops.filter((s) => s.kind === 'stay');
    const idx = movable.findIndex((s) => s.id === stopId);
    if (idx === -1) return;

    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= movable.length) return;

    const reordered = [...movable];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, moved);

    const nextStops = [...reordered, ...stays];
    setSelectedDetails((prev) => (prev ? { ...prev, stops: nextStops } : prev));
    void runRouteRecalculation(nextStops);
  };

  return (
    <section className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 pt-8 md:pt-12 pb-16 md:pb-24 flex flex-col gap-10 md:gap-12">
      {/* Editorial Hero Header */}
      {!selectedDetails ? (
        <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pb-8 md:pb-10 border-b border-hairline">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="inline-flex items-center gap-3">
              <span className="w-6 h-px bg-accent" aria-hidden="true" />
              <span className="font-label text-label-sm uppercase tracking-[0.18em] text-accent">
                Tripora Explore
              </span>
            </div>
            <h1 className="font-display text-[34px] leading-[40px] sm:text-[46px] sm:leading-[52px] tracking-[-0.025em] text-ink text-balance">
              Your next adventure is closer than you think.
            </h1>
            <p className="font-body text-body-lg text-ink-secondary text-pretty max-w-2xl">
              Discover verified one-day and weekend road trips from your doorstep—built with real road drive times, Google Places opening-hour checks, and an editable fuel &amp; toll calculator.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 font-label text-label-sm text-ink-muted">
              <span>Google Routes matrices</span>
              <span aria-hidden="true">·</span>
              <span>Live Places opening hours</span>
              <span aria-hidden="true">·</span>
              <span>Fuel, toll &amp; stay cost planner</span>
            </div>
          </div>

          <div className="lg:col-span-5 relative rounded-2xl overflow-hidden bg-muted shadow-md aspect-[16/9] lg:aspect-[16/10]">
            <SafeImage
              src={exploreHighwayImg}
              alt="Scenic coastal mountain highway overlooking turquoise sea at golden hour"
              fallbackLabel="Scenic Road Trips"
              fallbackSrc={heroFjordImg}
              loading="eager"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/75 via-[#080D0B]/15 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-3">
              <div>
                <span className="font-label text-[11px] uppercase tracking-[0.14em] text-soft-sage block">
                  Road-Trip Intelligence
                </span>
                <span className="font-display text-[20px] leading-[26px] text-pure-white">
                  Same-day to 7-day escapes
                </span>
              </div>
              <span className="font-mono text-[12px] text-pure-white/85 shrink-0">
                Door-to-door
              </span>
            </div>
          </div>
        </header>
      ) : (
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-hairline">
          <div className="flex flex-col gap-1.5">
            <div className="inline-flex items-center gap-2.5 font-label text-label-sm uppercase tracking-[0.16em] text-accent">
              <span>Tripora Explore</span>
              <span aria-hidden="true">·</span>
              <span>Route Dossier</span>
            </div>
            <h1 className="font-display text-[28px] leading-[34px] sm:text-[34px] sm:leading-[40px] tracking-[-0.02em] text-ink">
              Interactive Route &amp; Cost Blueprint
            </h1>
          </div>
          <p className="font-body text-body-sm text-ink-secondary">
            Reorder stops, add en-route detours, or adjust fuel &amp; stay costs in real time.
          </p>
        </header>
      )}

      {/* Switch between Trip Details view and Discovery + Results view */}
      {selectedDetails && activeRequest ? (
        <ExploreTripDetails
          request={activeRequest}
          details={selectedDetails}
          isSaved={savedPlaceIds.includes(selectedDetails.destination.placeId)}
          isRecalculating={isRecalculating}
          routeError={routeError}
          onBackToResults={() => setSelectedDetails(null)}
          onToggleSave={() => onToggleSavePlaceId(selectedDetails.destination.placeId)}
          onAddAlternativeStop={handleAddAlternativeStop}
          onRemoveStop={handleRemoveStop}
          onMoveStop={handleMoveStop}
          onRecalculateRoute={() => void runRouteRecalculation(selectedDetails.stops)}
        />
      ) : (
        <>
          <ExploreDiscoveryForm
            draft={draft}
            isDiscovering={isDiscovering}
            progressMessage={progressMessage}
            errorMessage={discoverError}
            isMapsReady={isMapsReady}
            onChangeDraft={setDraft}
            onSubmit={handleDiscoverSubmit}
          />

          {detailsError && (
            <AlertBanner tone="danger" className="rounded-xl justify-start">
              {detailsError}
            </AlertBanner>
          )}

          <div ref={resultsRef}>
            {activeRequest && results.length > 0 && (
              <ExploreResultsGrid
                request={activeRequest}
                results={results}
                savedPlaceIds={savedPlaceIds}
                loadingDestinationId={loadingDestinationId}
                onToggleSave={(cand) => onToggleSavePlaceId(cand.placeId)}
                onOpenDetails={(cand) => void handleOpenDetails(cand)}
              />
            )}

            {activeRequest && results.length === 0 && !isDiscovering && !discoverError && (
              <div className="bg-surface border border-hairline rounded-2xl p-8 text-center flex flex-col items-center gap-3 shadow-xs">
                <span
                  className="material-symbols-outlined text-[28px] text-accent"
                  aria-hidden="true"
                >
                  travel_explore
                </span>
                <h2 className="font-display text-[24px] leading-[30px] text-ink">
                  No matching road trips found
                </h2>
                <p className="font-body text-body-md text-ink-secondary max-w-md">
                  Try widening your trip duration, enabling flexible budget range, or adding a few more interests above.
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
