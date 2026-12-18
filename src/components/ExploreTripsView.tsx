import { useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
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
    <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-10 md:py-16 flex flex-col gap-gutter-xl">
      {/* Editorial Hero Header */}
      <div className="flex flex-col gap-gutter-xs max-w-3xl pb-8 border-b border-light-outline-variant">
        <span className="font-label text-label-md uppercase tracking-widest text-light-primary">
          Tripora Explore
        </span>
        <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
          Your next adventure is closer than you think.
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
          Discover incredible places, plan memorable journeys and make every travel day count.
        </p>
      </div>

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
            <div
              role="alert"
              className="p-gutter-md rounded-lg bg-light-error/10 border border-light-error text-light-error font-body text-body-sm"
            >
              {detailsError}
            </div>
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
          </div>
        </>
      )}
    </section>
  );
}
