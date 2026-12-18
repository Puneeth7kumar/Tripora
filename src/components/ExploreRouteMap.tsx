import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
} from '@vis.gl/react-google-maps';
import type {
  ExploreDestinationCandidate,
  ExplorePlaceStop,
  ExploreRouteSummary,
} from '../types/explore';
import type { SelectedLocation } from '../types/tripora';

interface ExploreRouteMapProps {
  origin: SelectedLocation;
  destination: ExploreDestinationCandidate;
  stops: ExplorePlaceStop[];
  alternativeStops: ExplorePlaceStop[];
  route: ExploreRouteSummary;
  isRecalculating: boolean;
  routeError: string | null;
  onRetryRoute: () => void;
  onAddAlternativeStop: (stop: ExplorePlaceStop) => void;
}

interface MarkerWithWindowProps {
  position: google.maps.LatLngLiteral;
  title: string;
  subtitle: string;
  address?: string;
  pinBackground: string;
  pinBorder: string;
  pinGlyphColor: string;
  glyphText: string;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  actionLabel?: string;
  onAction?: () => void;
}

function InteractivePinMarker({
  position,
  title,
  subtitle,
  address,
  pinBackground,
  pinBorder,
  pinGlyphColor,
  glyphText,
  isOpen,
  onToggle,
  onClose,
  actionLabel,
  onAction,
}: MarkerWithWindowProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker ref={markerRef} position={position} title={title} onClick={onToggle}>
        <Pin
          background={pinBackground}
          borderColor={pinBorder}
          glyphColor={pinGlyphColor}
          scale={1.05}
        >
          <span className="font-mono text-[11px] font-bold">{glyphText}</span>
        </Pin>
      </AdvancedMarker>
      {isOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onClose}>
          <div className="p-1 text-light-on-surface font-body">
            <span className="font-label text-[11px] uppercase tracking-wider text-light-primary block">
              {subtitle}
            </span>
            <p className="font-headline text-[14px] font-semibold leading-snug mt-0.5">{title}</p>
            {address && (
              <p className="text-[12px] text-light-on-surface-variant mt-1 leading-snug">
                {address}
              </p>
            )}
            {actionLabel && onAction && (
              <button
                type="button"
                onClick={onAction}
                className="mt-2 inline-flex items-center gap-1 rounded-full bg-light-primary text-light-on-primary px-3 py-1 text-[11px] font-medium cursor-pointer"
              >
                <span>{actionLabel}</span>
              </button>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function RoutePolylineOverlay({
  outboundPoints,
  returnPoints,
  fitPoints,
}: {
  outboundPoints: google.maps.LatLngLiteral[];
  returnPoints: google.maps.LatLngLiteral[];
  fitPoints: google.maps.LatLngLiteral[];
}) {
  const map = useMap();
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  const polylineKey = useMemo(() => {
    const outFirst = outboundPoints[0];
    const outLast = outboundPoints[outboundPoints.length - 1];
    const retLast = returnPoints[returnPoints.length - 1];
    return `${outboundPoints.length}:${outFirst?.lat ?? 0},${outFirst?.lng ?? 0}->${outLast?.lat ?? 0},${outLast?.lng ?? 0}|ret:${returnPoints.length}:${retLast?.lat ?? 0}`;
  }, [outboundPoints, returnPoints]);

  useEffect(() => {
    if (!map) return;

    // Clean up prior polylines stored in ref
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    const created: google.maps.Polyline[] = [];

    if (outboundPoints.length >= 2) {
      const outboundLine = new google.maps.Polyline({
        path: outboundPoints,
        geodesic: true,
        strokeColor: '#315C4C',
        strokeOpacity: 0.92,
        strokeWeight: 4,
        map,
      });
      created.push(outboundLine);
    }

    if (returnPoints.length >= 2) {
      const returnLine = new google.maps.Polyline({
        path: returnPoints,
        geodesic: true,
        strokeColor: '#7A5900',
        strokeOpacity: 0,
        strokeWeight: 3,
        icons: [
          {
            icon: {
              path: 'M 0,-1 0,1',
              strokeOpacity: 0.78,
              strokeWeight: 3,
              scale: 3,
            },
            offset: '0',
            repeat: '14px',
          },
        ],
        map,
      });
      created.push(returnLine);
    }

    polylinesRef.current = created;

    if (fitPoints.length >= 2) {
      const bounds = new google.maps.LatLngBounds();
      for (const pt of fitPoints) {
        bounds.extend(pt);
      }
      map.fitBounds(bounds, { top: 48, right: 48, bottom: 48, left: 48 });
    }
  }, [map, polylineKey, outboundPoints, returnPoints, fitPoints]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

export function ExploreRouteMap({
  origin,
  destination,
  stops,
  alternativeStops,
  route,
  isRecalculating,
  routeError,
  onRetryRoute,
  onAddAlternativeStop,
}: ExploreRouteMapProps) {
  const [openMarkerId, setOpenMarkerId] = useState<string | null>(null);

  const originPt: google.maps.LatLngLiteral = {
    lat: origin.lat ?? destination.lat,
    lng: origin.lng ?? destination.lng,
  };

  const activeIds = new Set(stops.map((s) => s.placeId));
  const availableAlternatives = alternativeStops.filter((a) => !activeIds.has(a.placeId));

  const fitPoints = useMemo(() => {
    const pts: google.maps.LatLngLiteral[] = [
      originPt,
      { lat: destination.lat, lng: destination.lng },
      ...stops.map((s) => ({ lat: s.lat, lng: s.lng })),
    ];
    return pts;
  }, [originPt.lat, originPt.lng, destination.lat, destination.lng, stops]);

  const stopOrderById = useMemo(() => {
    const map = new Map<string, number>();
    let idx = 1;
    for (const s of stops) {
      if (s.kind !== 'stay') {
        map.set(s.id, idx);
        idx += 1;
      }
    }
    return map;
  }, [stops]);

  return (
    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl overflow-hidden shadow-sm">
      <div className="px-gutter-lg py-3.5 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-headline text-title-md text-light-on-surface">
            Interactive Trip Route Map
          </h3>
          <span className="font-mono text-label-sm text-light-on-surface-variant">
            {route.outboundDistanceKm} km out · {route.returnDistanceKm} km return ·{' '}
            {route.trafficAware ? 'Traffic-aware estimate' : 'Standard road estimate'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[12px] font-body text-light-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-[#315C4C] inline-block" /> Outbound route
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 border-b-2 border-dashed border-[#7A5900] inline-block" />{' '}
            Return route
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#EDE7DD] border border-[#7A5900] inline-block" />{' '}
            Optional en-route stop
          </span>
        </div>
      </div>

      {routeError && (
        <div className="px-gutter-lg py-3 bg-light-error/10 border-b border-light-error flex items-center justify-between gap-3">
          <span className="font-body text-body-sm text-light-error">{routeError}</span>
          <button
            type="button"
            onClick={onRetryRoute}
            className="rounded-full border border-light-error px-3 py-1 font-label text-label-sm text-light-error hover:bg-light-error/10 cursor-pointer shrink-0"
          >
            Retry Route
          </button>
        </div>
      )}

      <div className="relative h-[380px] md:h-[460px] w-full bg-light-surface-container">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          defaultCenter={{
            lat: (originPt.lat + destination.lat) / 2,
            lng: (originPt.lng + destination.lng) / 2,
          }}
          defaultZoom={9}
          gestureHandling="cooperative"
          className="w-full h-full"
        >
          <RoutePolylineOverlay
            outboundPoints={route.outboundPoints}
            returnPoints={route.returnPoints}
            fitPoints={fitPoints}
          />

          {/* Starting Location */}
          <InteractivePinMarker
            position={originPt}
            title={origin.mainText}
            subtitle="Starting Location"
            address={origin.displayName}
            pinBackground="#171717"
            pinBorder="#000000"
            pinGlyphColor="#FFFFFF"
            glyphText="S"
            isOpen={openMarkerId === 'origin'}
            onToggle={() => setOpenMarkerId((prev) => (prev === 'origin' ? null : 'origin'))}
            onClose={() => setOpenMarkerId(null)}
          />

          {/* Main Destination Anchor */}
          <InteractivePinMarker
            position={{ lat: destination.lat, lng: destination.lng }}
            title={destination.name}
            subtitle={`Main Destination · ${destination.category}`}
            address={destination.shortAddress}
            pinBackground="#083729"
            pinBorder="#041F17"
            pinGlyphColor="#FFFFFF"
            glyphText="D"
            isOpen={openMarkerId === 'destination'}
            onToggle={() =>
              setOpenMarkerId((prev) => (prev === 'destination' ? null : 'destination'))
            }
            onClose={() => setOpenMarkerId(null)}
          />

          {/* Active Stops */}
          {stops.map((stop) => {
            const num = stopOrderById.get(stop.id);
            const isMeal = stop.kind === 'meal';
            const isStay = stop.kind === 'stay';
            return (
              <InteractivePinMarker
                key={stop.id}
                position={{ lat: stop.lat, lng: stop.lng }}
                title={stop.name}
                subtitle={
                  isMeal
                    ? `${stop.mealSlot || 'Dining'} · ${stop.categoryLabel}`
                    : isStay
                      ? 'Overnight Stay Area'
                      : `Stop ${num ?? ''} · ${stop.categoryLabel}`
                }
                address={stop.address}
                pinBackground={isMeal ? '#B45309' : isStay ? '#4B5563' : '#315C4C'}
                pinBorder={isMeal ? '#78350F' : isStay ? '#1F2937' : '#083729'}
                pinGlyphColor="#FFFFFF"
                glyphText={isMeal ? 'M' : isStay ? 'H' : String(num ?? '•')}
                isOpen={openMarkerId === stop.id}
                onToggle={() =>
                  setOpenMarkerId((prev) => (prev === stop.id ? null : stop.id))
                }
                onClose={() => setOpenMarkerId(null)}
              />
            );
          })}

          {/* Optional Alternative Stops */}
          {availableAlternatives.map((alt) => (
            <InteractivePinMarker
              key={`alt-${alt.id}`}
              position={{ lat: alt.lat, lng: alt.lng }}
              title={alt.name}
              subtitle={`Optional Stop · +${alt.detourDistanceKm ?? 0} km detour`}
              address={alt.address}
              pinBackground="#EDE7DD"
              pinBorder="#7A5900"
              pinGlyphColor="#7A5900"
              glyphText="+"
              isOpen={openMarkerId === `alt-${alt.id}`}
              onToggle={() =>
                setOpenMarkerId((prev) =>
                  prev === `alt-${alt.id}` ? null : `alt-${alt.id}`
                )
              }
              onClose={() => setOpenMarkerId(null)}
              actionLabel="Add stop to route"
              onAction={() => {
                setOpenMarkerId(null);
                onAddAlternativeStop(alt);
              }}
            />
          ))}
        </GoogleMap>

        {isRecalculating && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-light-surface-container-lowest/95 border border-light-outline-variant rounded-full px-4 py-1.5 shadow-md flex items-center gap-2 z-10">
            <span
              className="material-symbols-outlined text-[16px] text-light-primary animate-spin"
              aria-hidden="true"
            >
              progress_activity
            </span>
            <span className="font-label text-label-sm text-light-on-surface">
              Recalculating route &amp; timeline...
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
