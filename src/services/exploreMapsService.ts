import type {
  ExploreDestinationCandidate,
  ExploreInterest,
  ExplorePlacePhoto,
  ExplorePlaceStop,
  ExploreRouteSummary,
  ExploreSearchRequest,
  ExploreTripDetailsState,
  SerializedOpeningPeriod,
} from '../types/explore';
import { calculateExploreBudget, getDefaultFuelConfig } from '../utils/exploreBudget';
import { buildExploreSchedule } from '../utils/exploreScheduler';

const USAGE_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

interface AiDiscoveryCandidate {
  searchQuery: string;
  displayHint: string;
  category: string;
  attractionKeywords: string[];
  roadTripNote: string;
  highlights: string[];
}

interface AiCurationItem {
  placeId: string;
  recommendationLabel: string;
  bestSuitedFor: string;
  shortDescription: string;
  whyRecommended: string;
  recommendedDepartureTime: string;
}

interface AiEnrichedStop {
  placeId: string;
  whyRecommended: string;
  recommendedDurationMin: number;
  entryFeeNote: string;
  estimatedTicketPerPersonInr: number;
}

const detailsSessionCache = new Map<string, ExploreTripDetailsState>();

let routeMatrixUnsupported = false;

export function isMapsQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();
  return (
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('over_query_limit') ||
    lower.includes('quota')
  );
}

function isMapsPermissionOrUnsupportedError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();
  return (
    lower.includes('403') ||
    lower.includes('permission_denied') ||
    lower.includes('request_denied') ||
    lower.includes('apinotactivated') ||
    lower.includes('not activated') ||
    lower.includes('not authorized') ||
    lower.includes('blocked') ||
    lower.includes('denied') ||
    lower.includes('demo key')
  );
}

function handleMapsError(err: unknown): Error {
  if (isMapsQuotaError(err)) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    return new Error(
      'Google Maps Platform quota reached. Please wait or check your quota settings.'
    );
  }
  const msg = err instanceof Error ? err.message : String(err ?? '');
  if (isMapsPermissionOrUnsupportedError(err)) {
    return new Error(
      'Google Maps Routes permission denied for this API key. Please check Routes API access and key restrictions.'
    );
  }
  return new Error(msg || 'Google Maps request failed. Please try again.');
}

function haversineKm(a: google.maps.LatLngLiteral, b: google.maps.LatLngLiteral): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      sinDLng *
      sinDLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function extractPhoto(place: google.maps.places.Place, maxWidth = 800): ExplorePlacePhoto | undefined {
  const first = place.photos?.[0];
  if (!first) return undefined;
  try {
    const url = first.getURI({ maxWidth });
    if (!url) return undefined;
    const attributions = (first.authorAttributions || []).map((a) => ({
      displayName: a.displayName || 'Google Maps contributor',
      uri: a.uri || null,
    }));
    return { url, attributions };
  } catch {
    return undefined;
  }
}

function serializeOpeningPeriods(
  hours: google.maps.places.OpeningHours | null | undefined
): SerializedOpeningPeriod[] | undefined {
  const periods = hours?.periods;
  if (!periods || periods.length === 0) return undefined;
  return periods.map((p) => ({
    openDay: p.open.day,
    openHour: p.open.hour,
    openMinute: p.open.minute,
    closeDay: p.close ? p.close.day : undefined,
    closeHour: p.close ? p.close.hour : undefined,
    closeMinute: p.close ? p.close.minute : undefined,
  }));
}

function extractTollInr(tollInfo: google.maps.routes.TollInfo | null | undefined): {
  tollInr: number | null;
  hasUnknownToll: boolean;
} {
  if (!tollInfo) return { tollInr: null, hasUnknownToll: false };
  const prices = tollInfo.estimatedPrices || [];
  if (prices.length === 0) {
    return { tollInr: null, hasUnknownToll: true };
  }
  const inrMoney = prices.find((m) => m.currencyCode === 'INR') || prices[0];
  if (!inrMoney) return { tollInr: null, hasUnknownToll: true };
  const units = Number(inrMoney.units || 0);
  const nanos = Number(inrMoney.nanos || 0) / 1e9;
  const total = Math.round(units + nanos);
  if (inrMoney.currencyCode && inrMoney.currencyCode !== 'INR') {
    return { tollInr: null, hasUnknownToll: true };
  }
  return { tollInr: total > 0 ? total : null, hasUnknownToll: total <= 0 };
}

function mapInterestsToPlaceTypes(interests: ExploreInterest[]): string[] {
  const set = new Set<string>();
  for (const interest of interests) {
    switch (interest) {
      case 'Waterfalls':
      case 'Nature':
      case 'Mountains':
        set.add('natural_feature');
        set.add('park');
        set.add('national_park');
        break;
      case 'Beaches':
        set.add('beach');
        break;
      case 'Wildlife':
        set.add('national_park');
        set.add('zoo');
        break;
      case 'Temples':
        set.add('hindu_temple');
        set.add('place_of_worship');
        break;
      case 'Historical places':
        set.add('historical_landmark');
        set.add('museum');
        break;
      case 'Food and restaurants':
        set.add('restaurant');
        set.add('cafe');
        break;
      case 'Shopping':
        set.add('shopping_mall');
        set.add('market');
        break;
      case 'Family-friendly attractions':
      case 'Adventure':
      case 'Photography':
      case 'Relaxation':
      default:
        set.add('tourist_attraction');
        set.add('park');
        break;
    }
  }
  set.add('tourist_attraction');
  return Array.from(set).slice(0, 8);
}

interface TravelModeCandidate {
  travelMode: google.maps.TravelModeString;
  routingPreference?: google.maps.routes.RoutingPreferenceString;
  supportsTolls: boolean;
  label: string;
}

function getTravelModePreferences(
  transport: ExploreSearchRequest['transport']
): TravelModeCandidate[] {
  if (transport === 'Bike') {
    return [
      {
        travelMode: 'TWO_WHEELER',
        routingPreference: 'TRAFFIC_AWARE',
        supportsTolls: false,
        label: 'TWO_WHEELER',
      },
      {
        travelMode: 'DRIVING',
        routingPreference: 'TRAFFIC_AWARE',
        supportsTolls: false,
        label: 'DRIVING (bike corridor fallback)',
      },
    ];
  }
  if (transport === 'Public transport' || transport === 'Bus') {
    return [
      {
        travelMode: 'TRANSIT',
        supportsTolls: false,
        label: 'TRANSIT',
      },
      {
        travelMode: 'DRIVING',
        routingPreference: 'TRAFFIC_AWARE',
        supportsTolls: false,
        label: 'Highway road estimate (live transit route unavailable)',
      },
    ];
  }
  return [
    {
      travelMode: 'DRIVING',
      routingPreference: 'TRAFFIC_AWARE',
      supportsTolls: true,
      label: 'DRIVING',
    },
  ];
}

function getSafeFutureTransitDeparture(travelDate: string): Date | undefined {
  const now = new Date();
  const [y, m, d] = travelDate.split('-').map(Number);
  if (!y || !m || !d) return undefined;
  const target = new Date(Date.UTC(y, m - 1, d, 1, 0, 0)); // ~6:30 AM IST
  const diffDays = (target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays >= 0 && diffDays <= 95) {
    return target;
  }
  return undefined;
}

interface MatrixRouteItem {
  distanceMeters: number;
  durationMillis: number;
  staticDurationMillis: number;
  tollInr: number | null;
  hasUnknownToll: boolean;
  condition: string;
  modeUsed: string;
  trafficAware: boolean;
}

async function computeRouteWithFallbackOptions(
  routesLib: google.maps.RoutesLibrary,
  params: {
    origin: google.maps.LatLngLiteral;
    destination: google.maps.LatLngLiteral;
    intermediates?: google.maps.LatLngLiteral[];
    mode: TravelModeCandidate;
    travelDate: string;
    includeGeometry: boolean;
  }
): Promise<{
  route: google.maps.routes.Route;
  trafficAware: boolean;
}> {
  const { origin, destination, intermediates = [], mode, travelDate, includeGeometry } = params;

  const optionVariants: Array<{ useTolls: boolean; useTraffic: boolean }> = [];
  if (mode.supportsTolls) {
    optionVariants.push({ useTolls: true, useTraffic: Boolean(mode.routingPreference) });
  }
  optionVariants.push({ useTolls: false, useTraffic: Boolean(mode.routingPreference) });
  if (mode.routingPreference) {
    optionVariants.push({ useTolls: false, useTraffic: false });
  }

  let lastErr: unknown = null;

  for (const variant of optionVariants) {
    const baseFields = includeGeometry
      ? [
          'path',
          'distanceMeters',
          'durationMillis',
          'staticDurationMillis',
          'viewport',
          'legs',
          'warnings',
        ]
      : ['distanceMeters', 'durationMillis', 'staticDurationMillis'];

    if (variant.useTolls) {
      baseFields.push('travelAdvisory');
    }
    if (includeGeometry && mode.travelMode === 'TRANSIT') {
      baseFields.push('localizedValues');
    }

    const request: google.maps.routes.ComputeRoutesRequest = {
      origin,
      destination,
      travelMode: mode.travelMode,
      fields: baseFields,
      internalUsageAttributionIds: USAGE_ATTRIBUTION_IDS,
    };

    if (intermediates.length > 0 && mode.travelMode !== 'TRANSIT') {
      request.intermediates = intermediates.slice(0, 20).map((pt) => ({ location: pt }));
    }
    if (variant.useTraffic && mode.routingPreference) {
      request.routingPreference = mode.routingPreference;
    }
    if (variant.useTolls) {
      request.extraComputations = ['TOLLS'];
    }
    if (mode.travelMode === 'TRANSIT') {
      const dep = getSafeFutureTransitDeparture(travelDate);
      if (dep) request.departureTime = dep;
    }

    try {
      const { routes } = await routesLib.Route.computeRoutes(request);
      if (routes && routes.length > 0) {
        return {
          route: routes[0],
          trafficAware: variant.useTraffic && Boolean(mode.routingPreference),
        };
      }
    } catch (err) {
      if (isMapsQuotaError(err)) {
        throw err;
      }
      lastErr = err;
    }
  }

  if (lastErr) {
    throw lastErr;
  }
  throw new Error('NO_ROUTE_FOUND');
}

async function computeMatrixViaIndividualRoutes(
  routesLib: google.maps.RoutesLibrary,
  origin: google.maps.LatLngLiteral,
  destinations: google.maps.LatLngLiteral[],
  mode: TravelModeCandidate,
  travelDate: string
): Promise<{ items: MatrixRouteItem[]; lastError: unknown }> {
  let lastError: unknown = null;

  const items = await Promise.all(
    destinations.map(async (dest): Promise<MatrixRouteItem> => {
      try {
        const { route, trafficAware } = await computeRouteWithFallbackOptions(routesLib, {
          origin,
          destination: dest,
          mode,
          travelDate,
          includeGeometry: false,
        });
        const distanceMeters = route.distanceMeters || 0;
        const durationMillis = route.durationMillis || route.staticDurationMillis || 0;
        const staticDurationMillis = route.staticDurationMillis || route.durationMillis || 0;
        const toll = extractTollInr(route.travelAdvisory?.tollInfo);

        return {
          condition: distanceMeters > 0 ? 'ROUTE_EXISTS' : 'ROUTE_NOT_FOUND',
          distanceMeters,
          durationMillis,
          staticDurationMillis,
          tollInr: toll.tollInr,
          hasUnknownToll: toll.hasUnknownToll,
          modeUsed: mode.label,
          trafficAware,
        };
      } catch (err) {
        if (isMapsQuotaError(err)) {
          throw err;
        }
        lastError = err;
        return {
          condition: 'ROUTE_NOT_FOUND',
          distanceMeters: 0,
          durationMillis: 0,
          staticDurationMillis: 0,
          tollInr: null,
          hasUnknownToll: false,
          modeUsed: mode.label,
          trafficAware: false,
        };
      }
    })
  );

  return { items, lastError };
}

async function computeMatrixSafe(
  routesLib: google.maps.RoutesLibrary,
  origin: google.maps.LatLngLiteral,
  destinations: google.maps.LatLngLiteral[],
  transport: ExploreSearchRequest['transport'],
  travelDate: string
): Promise<{
  items: MatrixRouteItem[];
}> {
  const modeCandidates = getTravelModePreferences(transport);
  let lastError: unknown = null;

  for (const mode of modeCandidates) {
    // 1. Try RouteMatrix first when supported (e.g., billed GCP key); Demo Keys exclude computeRouteMatrix.
    if (!routeMatrixUnsupported && typeof routesLib.RouteMatrix?.computeRouteMatrix === 'function') {
      try {
        const fields = [
          'condition',
          'distanceMeters',
          'durationMillis',
          'staticDurationMillis',
        ];
        if (mode.supportsTolls) {
          fields.push('travelAdvisory.tollInfo');
        }

        const request: google.maps.routes.ComputeRouteMatrixRequest = {
          origins: [origin],
          destinations,
          travelMode: mode.travelMode,
          fields,
          internalUsageAttributionIds: USAGE_ATTRIBUTION_IDS,
        };
        if (mode.routingPreference) {
          request.routingPreference = mode.routingPreference;
        }
        if (mode.supportsTolls) {
          request.extraComputations = ['TOLLS'];
        }
        if (mode.travelMode === 'TRANSIT') {
          const dep = getSafeFutureTransitDeparture(travelDate);
          if (dep) request.departureTime = dep;
        }

        const { matrix } = await routesLib.RouteMatrix.computeRouteMatrix(request);
        const rowItems = matrix.rows?.[0]?.items || [];
        const mapped: MatrixRouteItem[] = rowItems.map((item) => {
          const toll = extractTollInr(item.travelAdvisory?.tollInfo);
          return {
            condition: item.condition || 'ROUTE_NOT_FOUND',
            distanceMeters: item.distanceMeters || 0,
            durationMillis: item.durationMillis || item.staticDurationMillis || 0,
            staticDurationMillis: item.staticDurationMillis || item.durationMillis || 0,
            tollInr: toll.tollInr,
            hasUnknownToll: toll.hasUnknownToll,
            modeUsed: mode.label,
            trafficAware: Boolean(mode.routingPreference),
          };
        });

        if (mapped.some((m) => m.condition === 'ROUTE_EXISTS' && m.distanceMeters > 0)) {
          return { items: mapped };
        }
      } catch (err) {
        if (isMapsQuotaError(err)) {
          throw handleMapsError(err);
        }
        lastError = err;
        // Google Maps Demo Keys support computeRoutes only and exclude computeRouteMatrix.
        if (isMapsPermissionOrUnsupportedError(err)) {
          routeMatrixUnsupported = true;
        }
      }
    }

    // 2. Fallback (and primary path on Demo Keys): compute individual routes via Route.computeRoutes.
    try {
      const { items, lastError: routesErr } = await computeMatrixViaIndividualRoutes(
        routesLib,
        origin,
        destinations,
        mode,
        travelDate
      );
      if (items.some((m) => m.condition === 'ROUTE_EXISTS' && m.distanceMeters > 0)) {
        return { items };
      }
      if (routesErr) {
        lastError = routesErr;
      }
    } catch (err) {
      if (isMapsQuotaError(err)) {
        throw handleMapsError(err);
      }
      lastError = err;
    }
  }

  console.error('[Tripora Explore] Could not compute road routes:', lastError);
  if (lastError && String((lastError as Error)?.message || lastError) !== 'NO_ROUTE_FOUND') {
    throw handleMapsError(lastError);
  }
  throw new Error('Could not compute road routes from your starting location.');
}

async function computeSingleRouteSafe(
  routesLib: google.maps.RoutesLibrary,
  origin: google.maps.LatLngLiteral,
  destination: google.maps.LatLngLiteral,
  intermediates: google.maps.LatLngLiteral[],
  transport: ExploreSearchRequest['transport'],
  travelDate: string
): Promise<{
  route: google.maps.routes.Route;
  modeUsed: string;
  trafficAware: boolean;
}> {
  const modeCandidates = getTravelModePreferences(transport);
  let lastError: unknown = null;

  for (const mode of modeCandidates) {
    try {
      const { route, trafficAware } = await computeRouteWithFallbackOptions(routesLib, {
        origin,
        destination,
        intermediates,
        mode,
        travelDate,
        includeGeometry: true,
      });
      return {
        route,
        modeUsed: mode.label,
        trafficAware,
      };
    } catch (err) {
      if (isMapsQuotaError(err)) {
        throw handleMapsError(err);
      }
      lastError = err;
    }
  }

  console.error('[Tripora Explore] Single route computation failed:', lastError);
  if (lastError && String((lastError as Error)?.message || lastError) !== 'NO_ROUTE_FOUND') {
    throw handleMapsError(lastError);
  }
  throw new Error('Unable to compute route geometry between selected stops.');
}

export async function discoverExploreDestinations(params: {
  request: ExploreSearchRequest;
  placesLib: google.maps.PlacesLibrary;
  routesLib: google.maps.RoutesLibrary;
  onProgress?: (stageMessage: string) => void;
}): Promise<ExploreDestinationCandidate[]> {
  const { request, placesLib, routesLib, onProgress } = params;
  const originLat = request.originLocation.lat;
  const originLng = request.originLocation.lng;

  if (typeof originLat !== 'number' || typeof originLng !== 'number') {
    throw new Error('Please choose a starting location from the autocomplete suggestions.');
  }

  onProgress?.('Finding candidate destinations suited to your group and timeframe...');

  const aiResp = await fetch('/api/explore/discover', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      origin: request.originLocation.displayName,
      originCity: request.originLocation.city,
      originState: request.originLocation.state,
      originCountry: request.originLocation.country,
      originLat,
      originLng,
      durationDays: request.durationDays,
      travelDate: request.travelDate,
      adults: request.adults,
      children: request.children,
      groupType: request.groupType,
      transport: request.transport,
      budgetInr: request.budgetInr,
      budgetFlexible: request.budgetFlexible,
      flexibleRangePct: request.flexibleRangePct,
      interests: request.interests,
      preferences: request.preferences,
    }),
  });

  if (!aiResp.ok) {
    const errPayload = (await aiResp.json().catch(() => ({}))) as { error?: string };
    throw new Error(errPayload.error || 'AI destination discovery failed.');
  }

  const { candidates: aiCandidates } = (await aiResp.json()) as {
    candidates: AiDiscoveryCandidate[];
  };

  onProgress?.('Verifying real places and road distances via Google Maps...');

  // Resolve each candidate via Places Text Search (New)
  const resolvedPlaces: Array<{
    ai: AiDiscoveryCandidate;
    placeId: string;
    name: string;
    shortAddress: string;
    lat: number;
    lng: number;
    photo?: ExplorePlacePhoto;
    googleMapsUri?: string;
    placeTypes: string[];
  }> = [];

  const seenPlaceIds = new Set<string>([request.originLocation.placeId]);

  await Promise.all(
    aiCandidates.slice(0, 5).map(async (cand) => {
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: cand.searchQuery,
          locationBias: {
            center: { lat: originLat, lng: originLng },
            radius: 50000,
          },
          maxResultCount: 1,
          language: 'en',
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'shortFormattedAddress',
            'location',
            'photos',
            'types',
            'googleMapsURI',
          ],
          internalUsageAttributionIds: USAGE_ATTRIBUTION_IDS,
        });

        const place = places?.[0];
        if (!place || !place.id || !place.location) return;
        const lat = place.location.lat();
        const lng = place.location.lng();
        const straightKm = haversineKm({ lat: originLat, lng: originLng }, { lat, lng });
        if (straightKm < 8 || seenPlaceIds.has(place.id)) return;
        seenPlaceIds.add(place.id);

        resolvedPlaces.push({
          ai: cand,
          placeId: place.id,
          name: place.displayName?.trim() || cand.displayHint,
          shortAddress:
            place.shortFormattedAddress?.trim() ||
            place.formattedAddress?.trim() ||
            cand.searchQuery,
          lat,
          lng,
          photo: extractPhoto(place, 900),
          googleMapsUri: place.googleMapsURI || undefined,
          placeTypes: place.types || [],
        });
      } catch (err) {
        if (isMapsQuotaError(err)) {
          throw handleMapsError(err);
        }
      }
    })
  );

  if (resolvedPlaces.length === 0) {
    throw new Error(
      'Could not verify nearby destinations on Google Maps for this query. Try broadening your interests or picking a nearby city.'
    );
  }

  onProgress?.('Calculating verified travel times and road routes...');

  const matrixResult = await computeMatrixSafe(
    routesLib,
    { lat: originLat, lng: originLng },
    resolvedPlaces.map((r) => ({ lat: r.lat, lng: r.lng })),
    request.transport,
    request.travelDate
  );

  const maxDriveMinutes =
    request.durationDays === 1
      ? request.preferences.includes('Less driving')
        ? 185
        : 300
      : request.durationDays === 2
        ? 450
        : 600;

  let withRoutes = resolvedPlaces
    .map((rp, idx) => {
      const item = matrixResult.items[idx];
      if (!item || item.condition !== 'ROUTE_EXISTS' || item.distanceMeters <= 0) return null;
      const distanceKm = Math.max(1, Math.round(item.distanceMeters / 1000));
      const oneWayDurationMin = Math.max(10, Math.round(item.durationMillis / 60000));
      const staticDurationMin = Math.max(10, Math.round(item.staticDurationMillis / 60000));
      return {
        ...rp,
        distanceKm,
        oneWayDurationMin,
        staticDurationMin,
        tollInr: item.tollInr,
        hasUnknownToll: item.hasUnknownToll,
        modeUsed: item.modeUsed,
        trafficAware: item.trafficAware,
      };
    })
    .filter((v): v is NonNullable<typeof v> => Boolean(v));

  const withinRadius = withRoutes.filter((r) => r.oneWayDurationMin <= maxDriveMinutes);
  if (withinRadius.length >= 2) {
    withRoutes = withinRadius;
  }
  withRoutes = withRoutes.slice(0, 5);

  if (withRoutes.length === 0) {
    throw new Error('No drivable routes were found from your starting location.');
  }

  onProgress?.('Checking real nearby attractions and trip budgets...');

  const primaryTypes = mapInterestsToPlaceTypes(request.interests);
  const fuelDefaults = getDefaultFuelConfig(request.transport);

  const preCurated = await Promise.all(
    withRoutes.map(async (dest) => {
      let attractionsCount = 0;
      try {
        const { places } = await placesLib.Place.searchNearby({
          locationRestriction: {
            center: { lat: dest.lat, lng: dest.lng },
            radius: 25000,
          },
          includedPrimaryTypes: primaryTypes,
          maxResultCount: 10,
          language: 'en',
          fields: ['id', 'displayName'],
          internalUsageAttributionIds: USAGE_ATTRIBUTION_IDS,
        });
        attractionsCount = places?.length || 0;
      } catch {
        attractionsCount = 0;
      }

      const estimatedRoundTripKm = dest.distanceKm * 2 + 25 * request.durationDays;
      const budgetCalc = calculateExploreBudget({
        request,
        totalDistanceKm: estimatedRoundTripKm,
        stops: [],
        tollAmountInr: dest.tollInr,
        hasUnknownToll: dest.hasUnknownToll,
        fuelConfig: fuelDefaults,
        overrides: {},
      });

      const stateParts = dest.shortAddress.split(',').map((s) => s.trim());
      const stateOrRegion =
        stateParts.length >= 2 ? stateParts.slice(-2).join(', ') : dest.shortAddress;

      return {
        ...dest,
        attractionsCount,
        estimatedTotalBudgetInr: budgetCalc.totalInr,
        stateOrRegion,
      };
    })
  );

  onProgress?.('Ranking your personalized nearby getaway matches...');

  let curationsMap = new Map<string, AiCurationItem>();
  try {
    const curateResp = await fetch('/api/explore/curate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        request: {
          origin: request.originLocation.displayName,
          originLat,
          originLng,
          durationDays: request.durationDays,
          travelDate: request.travelDate,
          adults: request.adults,
          children: request.children,
          groupType: request.groupType,
          transport: request.transport,
          budgetInr: request.budgetInr,
          budgetFlexible: request.budgetFlexible,
          flexibleRangePct: request.flexibleRangePct,
          interests: request.interests,
          preferences: request.preferences,
        },
        verifiedDestinations: preCurated.map((d) => ({
          placeId: d.placeId,
          name: d.name,
          shortAddress: d.shortAddress,
          category: d.ai.category,
          distanceKm: d.distanceKm,
          oneWayDurationMin: d.oneWayDurationMin,
          attractionsCount: d.attractionsCount,
          estimatedTotalBudgetInr: d.estimatedTotalBudgetInr,
        })),
      }),
    });

    if (curateResp.ok) {
      const { curations } = (await curateResp.json()) as { curations: AiCurationItem[] };
      for (const c of curations || []) {
        if (c.placeId) curationsMap.set(c.placeId, c);
      }
    }
  } catch {
    // Graceful fallback if curation call has transient error — still keep verified Maps data!
  }

  const orderIndexMap = new Map<string, number>();
  Array.from(curationsMap.keys()).forEach((id, idx) => orderIndexMap.set(id, idx));

  const finalResults: ExploreDestinationCandidate[] = preCurated.map((d, idx) => {
    const curation = curationsMap.get(d.placeId);
    const defaultLabel =
      idx === 0
        ? request.durationDays === 1
          ? 'Best One-Day Trip'
          : 'Best Weekend Getaway'
        : d.estimatedTotalBudgetInr <= request.budgetInr
          ? 'Best Budget Fit'
          : 'Scenic Nature Escape';

    return {
      id: d.placeId,
      placeId: d.placeId,
      name: d.name,
      shortAddress: d.shortAddress,
      stateOrRegion: d.stateOrRegion,
      lat: d.lat,
      lng: d.lng,
      photo: d.photo,
      googleMapsUri: d.googleMapsUri,
      category: d.ai.category,
      distanceKm: d.distanceKm,
      oneWayDurationMin: d.oneWayDurationMin,
      staticDurationMin: d.staticDurationMin,
      trafficAware: d.trafficAware,
      tollEstimateInr: d.tollInr,
      hasUnknownToll: d.hasUnknownToll,
      attractionsCount: d.attractionsCount,
      suggestedDurationDays: request.durationDays,
      estimatedTotalBudgetInr: d.estimatedTotalBudgetInr,
      recommendationLabel: curation?.recommendationLabel || defaultLabel,
      bestSuitedFor: curation?.bestSuitedFor || `${request.groupType} travellers`,
      shortDescription: curation?.shortDescription || d.ai.roadTripNote,
      whyRecommended:
        curation?.whyRecommended ||
        `Verified ${d.distanceKm} km road trip (~${Math.round(d.oneWayDurationMin / 60 * 10) / 10} hrs one-way) matching your ${request.interests.slice(0, 2).join(' & ').toLowerCase()} focus.`,
      highlights: d.ai.highlights || [],
      roadTripNote: d.ai.roadTripNote,
      recommendedDepartureTime: curation?.recommendedDepartureTime || '06:30 AM',
      placeTypes: d.placeTypes,
      travelModeUsed: d.modeUsed,
    };
  });

  finalResults.sort((a, b) => {
    const idxA = orderIndexMap.has(a.placeId) ? orderIndexMap.get(a.placeId)! : 99;
    const idxB = orderIndexMap.has(b.placeId) ? orderIndexMap.get(b.placeId)! : 99;
    if (idxA !== idxB) return idxA - idxB;
    return a.oneWayDurationMin - b.oneWayDurationMin;
  });

  return finalResults;
}

function mapPlaceToStop(
  place: google.maps.places.Place,
  kind: ExplorePlaceStop['kind'],
  categoryFallback: string,
  mealSlot?: ExplorePlaceStop['mealSlot']
): ExplorePlaceStop | null {
  if (!place.id || !place.location) return null;
  const lat = place.location.lat();
  const lng = place.location.lng();
  return {
    id: `${kind}-${place.id}`,
    placeId: place.id,
    name: place.displayName?.trim() || 'Local Stop',
    kind,
    mealSlot,
    categoryLabel: place.primaryTypeDisplayName?.trim() || categoryFallback,
    address: place.shortFormattedAddress?.trim() || place.formattedAddress?.trim() || '',
    lat,
    lng,
    photo: extractPhoto(place, 600),
    googleMapsUri: place.googleMapsURI || undefined,
    openingHoursWeekdays: place.regularOpeningHours?.weekdayDescriptions || undefined,
    openingPeriods: serializeOpeningPeriods(place.regularOpeningHours),
    editorialSummary: place.editorialSummary?.trim() || undefined,
    whyRecommended:
      place.editorialSummary?.trim() ||
      `Verified ${place.primaryTypeDisplayName?.trim()?.toLowerCase() || categoryFallback.toLowerCase()} along your itinerary.`,
    recommendedDurationMin: kind === 'meal' ? 50 : kind === 'stay' ? 60 : 75,
    entryFeeNote:
      kind === 'meal'
        ? 'Menu prices vary — pay on site'
        : 'Fee unverified — check on site',
    entryFeeVerified: false,
    estimatedTicketPerPersonInr: 0,
  };
}

function extractRoutePoints(route: google.maps.routes.Route): google.maps.LatLngLiteral[] {
  if (route.path && route.path.length > 0) {
    return route.path.map((pt) => ({ lat: pt.lat, lng: pt.lng }));
  }
  const pts: google.maps.LatLngLiteral[] = [];
  for (const leg of route.legs || []) {
    for (const p of leg.path || []) {
      pts.push({ lat: p.lat, lng: p.lng });
    }
  }
  return pts;
}

export async function recalculateTripRouteAndSchedule(params: {
  request: ExploreSearchRequest;
  destination: ExploreDestinationCandidate;
  stops: ExplorePlaceStop[];
  alternativeStops: ExplorePlaceStop[];
  stayAreaNotes: string[];
  routesLib: google.maps.RoutesLibrary;
}): Promise<ExploreTripDetailsState> {
  const { request, destination, stops, alternativeStops, stayAreaNotes, routesLib } = params;
  const originPt = {
    lat: request.originLocation.lat!,
    lng: request.originLocation.lng!,
  };

  const activeRouteStops = stops.filter((s) => s.kind !== 'stay');
  const waypointCoords = activeRouteStops.map((s) => ({ lat: s.lat, lng: s.lng }));
  const finalStopCoord =
    waypointCoords.length > 0
      ? waypointCoords[waypointCoords.length - 1]
      : { lat: destination.lat, lng: destination.lng };
  const intermediates =
    waypointCoords.length > 1 ? waypointCoords.slice(0, waypointCoords.length - 1) : [];

  const outbound = await computeSingleRouteSafe(
    routesLib,
    originPt,
    finalStopCoord,
    intermediates,
    request.transport,
    request.travelDate
  );

  // Return route from final stop back to starting location
  const returnRes = await computeSingleRouteSafe(
    routesLib,
    finalStopCoord,
    originPt,
    [],
    request.transport,
    request.travelDate
  );

  const outboundDistanceKm = Math.round((outbound.route.distanceMeters || 0) / 1000);
  const outboundDriveMinutes = Math.round(
    (outbound.route.durationMillis || outbound.route.staticDurationMillis || 0) / 60000
  );
  const returnDistanceKm = Math.round((returnRes.route.distanceMeters || 0) / 1000);
  const returnDriveMinutes = Math.round(
    (returnRes.route.durationMillis || returnRes.route.staticDurationMillis || 0) / 60000
  );

  const legDurationsMin = (outbound.route.legs || []).map((leg) =>
    Math.max(5, Math.round((leg.durationMillis || leg.staticDurationMillis || 0) / 60000))
  );
  const legDistancesKm = (outbound.route.legs || []).map((leg) =>
    Math.max(1, Math.round((leg.distanceMeters || 0) / 100) / 10)
  );

  const outToll = extractTollInr(outbound.route.travelAdvisory?.tollInfo);
  const routeSummary: ExploreRouteSummary = {
    totalDistanceKm: outboundDistanceKm + returnDistanceKm,
    outboundDistanceKm,
    returnDistanceKm,
    totalDriveMinutes: outboundDriveMinutes + returnDriveMinutes,
    outboundDriveMinutes,
    returnDriveMinutes,
    trafficAware: outbound.trafficAware,
    travelModeUsed: outbound.modeUsed,
    tollAmountInr: outToll.tollInr,
    hasUnknownToll: outToll.hasUnknownToll,
    outboundPoints: extractRoutePoints(outbound.route),
    returnPoints: extractRoutePoints(returnRes.route),
    legDurationsMin,
    legDistancesKm,
    warnings: outbound.route.warnings || [],
    estimatedFareText: outbound.route.localizedValues?.transitFare || undefined,
  };

  const { schedule, tips } = buildExploreSchedule({
    request,
    destination,
    stops,
    route: routeSummary,
  });

  return {
    destination,
    stops,
    alternativeStops,
    stayAreaNotes,
    route: routeSummary,
    schedule,
    tips,
  };
}

export async function loadDestinationTripDetails(params: {
  request: ExploreSearchRequest;
  destination: ExploreDestinationCandidate;
  placesLib: google.maps.PlacesLibrary;
  routesLib: google.maps.RoutesLibrary;
}): Promise<ExploreTripDetailsState> {
  const { request, destination, placesLib, routesLib } = params;
  const cacheKey = `${request.originLocation.placeId}:${destination.placeId}:${request.travelDate}:${request.durationDays}:${request.transport}`;
  const cached = detailsSessionCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const originPt = {
    lat: request.originLocation.lat!,
    lng: request.originLocation.lng!,
  };
  const destPt = { lat: destination.lat, lng: destination.lng };
  const primaryTypes = mapInterestsToPlaceTypes(request.interests);

  const placeFields = [
    'id',
    'displayName',
    'formattedAddress',
    'shortFormattedAddress',
    'location',
    'photos',
    'regularOpeningHours',
    'editorialSummary',
    'primaryTypeDisplayName',
    'types',
    'googleMapsURI',
  ];

  // Fetch attractions, food stops, and stays (if multi-day) in parallel
  const [attractionsRes, mealsRes, staysRes] = await Promise.all([
    placesLib.Place.searchNearby({
      locationRestriction: { center: destPt, radius: 28000 },
      includedPrimaryTypes: primaryTypes,
      maxResultCount: 12,
      language: 'en',
      fields: placeFields,
      internalUsageAttributionIds: USAGE_ATTRIBUTION_IDS,
    }).catch((err) => {
      if (isMapsQuotaError(err)) throw handleMapsError(err);
      return { places: [] };
    }),
    placesLib.Place.searchNearby({
      locationRestriction: { center: destPt, radius: 18000 },
      includedPrimaryTypes: ['restaurant', 'cafe'],
      maxResultCount: 6,
      language: 'en',
      fields: placeFields,
      internalUsageAttributionIds: USAGE_ATTRIBUTION_IDS,
    }).catch(() => ({ places: [] })),
    request.durationDays >= 2
      ? placesLib.Place.searchNearby({
          locationRestriction: { center: destPt, radius: 18000 },
          includedPrimaryTypes: ['lodging', 'resort_hotel', 'hotel'],
          maxResultCount: 4,
          language: 'en',
          fields: placeFields,
          internalUsageAttributionIds: USAGE_ATTRIBUTION_IDS,
        }).catch(() => ({ places: [] }))
      : Promise.resolve({ places: [] }),
  ]);

  const seenIds = new Set<string>([request.originLocation.placeId]);
  const allAttractions: ExplorePlaceStop[] = [];
  for (const p of attractionsRes.places || []) {
    if (!p.id || seenIds.has(p.id)) continue;
    seenIds.add(p.id);
    const mapped = mapPlaceToStop(p, 'attraction', 'Attraction');
    if (mapped) allAttractions.push(mapped);
  }

  const desiredAttractionCount = request.durationDays === 1 ? 3 : Math.min(6, request.durationDays * 2 + 1);
  const selectedAttractions = allAttractions.slice(0, desiredAttractionCount);
  const overflowAlternatives = allAttractions
    .slice(desiredAttractionCount, desiredAttractionCount + 3)
    .map((s) => ({ ...s, kind: 'alternative' as const }));

  const mealStops: ExplorePlaceStop[] = [];
  const mealPlaces = (mealsRes.places || []).filter((p) => p.id && !seenIds.has(p.id));
  if (mealPlaces[0]) {
    seenIds.add(mealPlaces[0].id);
    const lunch = mapPlaceToStop(mealPlaces[0], 'meal', 'Local dining', 'Lunch');
    if (lunch) mealStops.push(lunch);
  }
  if (request.durationDays >= 2 && mealPlaces[1]) {
    seenIds.add(mealPlaces[1].id);
    const dinner = mapPlaceToStop(mealPlaces[1], 'meal', 'Evening dining', 'Dinner');
    if (dinner) mealStops.push(dinner);
  }

  const stayStops: ExplorePlaceStop[] = [];
  const stayAreaNotes: string[] = [];
  if (request.durationDays >= 2) {
    for (const st of (staysRes.places || []).slice(0, 2)) {
      if (!st.id || seenIds.has(st.id)) continue;
      seenIds.add(st.id);
      const mapped = mapPlaceToStop(st, 'stay', 'Overnight stay area');
      if (mapped) {
        stayStops.push(mapped);
        stayAreaNotes.push(`${mapped.name} (${mapped.address})`);
      }
    }
  }

  // Interleave lunch cleanly between attractions
  const orderedStops: ExplorePlaceStop[] = [];
  if (selectedAttractions.length > 0) {
    const midIdx = Math.ceil(selectedAttractions.length / 2);
    selectedAttractions.forEach((attr, idx) => {
      orderedStops.push(attr);
      if (idx + 1 === midIdx && mealStops[0]) {
        orderedStops.push(mealStops[0]);
      }
    });
    if (mealStops[1]) orderedStops.push(mealStops[1]);
  } else {
    orderedStops.push({
      id: `dest-${destination.placeId}`,
      placeId: destination.placeId,
      name: destination.name,
      kind: 'attraction',
      categoryLabel: destination.category,
      address: destination.shortAddress,
      lat: destination.lat,
      lng: destination.lng,
      photo: destination.photo,
      googleMapsUri: destination.googleMapsUri,
      whyRecommended: destination.whyRecommended,
      recommendedDurationMin: 120,
      entryFeeNote: 'Fee unverified — check on site',
      entryFeeVerified: false,
      estimatedTicketPerPersonInr: 0,
    });
    orderedStops.push(...mealStops);
  }
  if (stayStops[0]) {
    orderedStops.push(stayStops[0]);
  }

  // Enrich stops with Gemini concise explanations & visit durations
  try {
    const enrichResp = await fetch('/api/explore/enrich-stops', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        destinationName: destination.name,
        groupType: request.groupType,
        interests: request.interests,
        stops: [...orderedStops, ...overflowAlternatives].map((s) => ({
          placeId: s.placeId,
          name: s.name,
          kind: s.kind,
          categoryLabel: s.categoryLabel,
        })),
      }),
    });
    if (enrichResp.ok) {
      const { stops: enrichedList } = (await enrichResp.json()) as {
        stops: AiEnrichedStop[];
      };
      const enrichMap = new Map<string, AiEnrichedStop>();
      for (const e of enrichedList || []) {
        if (e.placeId) enrichMap.set(e.placeId, e);
      }
      const applyEnrichment = (s: ExplorePlaceStop) => {
        const match = enrichMap.get(s.placeId);
        if (!match) return;
        s.whyRecommended = match.whyRecommended || s.whyRecommended;
        if (s.kind !== 'stay') {
          s.recommendedDurationMin = Math.min(
            180,
            Math.max(30, match.recommendedDurationMin || s.recommendedDurationMin)
          );
        }
        s.entryFeeNote = match.entryFeeNote || s.entryFeeNote;
        s.estimatedTicketPerPersonInr = Math.max(
          0,
          Math.min(1000, Number(match.estimatedTicketPerPersonInr) || 0)
        );
      };
      orderedStops.forEach(applyEnrichment);
      overflowAlternatives.forEach(applyEnrichment);
    }
  } catch {
    // Non-fatal; keep Places-grounded descriptions
  }

  // Compute initial route to get real route polyline for corridor along-route discovery
  const initialState = await recalculateTripRouteAndSchedule({
    request,
    destination,
    stops: orderedStops,
    alternativeStops: overflowAlternatives,
    stayAreaNotes,
    routesLib,
  });

  // Discover Smart Alternative Stops along the actual outbound route corridor (~40% midpoint)
  const routePts = initialState.route.outboundPoints;
  const alongRouteStops: ExplorePlaceStop[] = [...overflowAlternatives];

  if (routePts.length >= 4) {
    const corridorPoint = routePts[Math.floor(routePts.length * 0.45)];
    try {
      const { places: corridorPlaces } = await placesLib.Place.searchNearby({
        locationRestriction: { center: corridorPoint, radius: 14000 },
        includedPrimaryTypes: [
          'tourist_attraction',
          'natural_feature',
          'hindu_temple',
          'park',
          'restaurant',
        ],
        maxResultCount: 8,
        language: 'en',
        fields: placeFields,
        internalUsageAttributionIds: USAGE_ATTRIBUTION_IDS,
      });

      for (const cp of corridorPlaces || []) {
        if (!cp.id || seenIds.has(cp.id)) continue;
        seenIds.add(cp.id);
        const mapped = mapPlaceToStop(cp, 'alternative', 'En-route spot');
        if (mapped) {
          // Estimate detour distance vs nearest point on route path
          let minRouteDistKm = 999;
          const step = Math.max(1, Math.floor(routePts.length / 25));
          for (let i = 0; i < routePts.length; i += step) {
            const dKm = haversineKm(routePts[i], { lat: mapped.lat, lng: mapped.lng });
            if (dKm < minRouteDistKm) minRouteDistKm = dKm;
          }
          const oneWayOffRouteKm = Math.round(minRouteDistKm * 1.3 * 10) / 10;
          mapped.detourDistanceKm = Math.round(oneWayOffRouteKm * 2 * 10) / 10;
          mapped.detourExtraMinutes = Math.max(4, Math.round(mapped.detourDistanceKm * 1.6));
          mapped.whyRecommended = `En-route ${mapped.categoryLabel.toLowerCase()} (~${mapped.detourDistanceKm} km round-trip detour from your main highway corridor).`;
          alongRouteStops.push(mapped);
        }
      }
    } catch {
      // Optional enrichment; proceed with overflow stops if any
    }
  }

  // Also calculate detour metrics for overflow stops near destination
  for (const alt of overflowAlternatives) {
    if (alt.detourDistanceKm === undefined) {
      const distKm = Math.round(haversineKm(destPt, { lat: alt.lat, lng: alt.lng }) * 1.35 * 10) / 10;
      alt.detourDistanceKm = Math.max(1, Math.round(distKm * 2 * 10) / 10);
      alt.detourExtraMinutes = Math.max(5, Math.round(alt.detourDistanceKm * 1.8));
    }
  }

  const finalState: ExploreTripDetailsState = {
    ...initialState,
    alternativeStops: alongRouteStops.slice(0, 7),
  };

  detailsSessionCache.set(cacheKey, finalState);
  return finalState;
}
