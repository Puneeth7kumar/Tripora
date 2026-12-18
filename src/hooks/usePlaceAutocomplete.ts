import { useCallback, useEffect, useRef, useState } from 'react';
import {
  APILoadingStatus,
  useApiLoadingStatus,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import type { SelectedLocation } from '../types/tripora';

export interface UsePlaceAutocompleteResult {
  suggestions: google.maps.places.AutocompleteSuggestion[];
  isLoading: boolean;
  isResolving: boolean;
  hasSearched: boolean;
  error: string | null;
  isApiReady: boolean;
  isApiConfigured: boolean;
  isApiUnavailable: boolean;
  retry: () => void;
  resetSession: () => void;
  selectSuggestion: (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => Promise<SelectedLocation>;
}

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 300;

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();
  return (
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('over_query_limit') ||
    lower.includes('quota')
  );
}

function getFriendlyErrorMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();
  if (isQuotaError(err)) {
    return 'Location search quota has been reached. Please try again shortly.';
  }
  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('denied')) {
    return 'Location search is unavailable due to API permissions.';
  }
  return 'Unable to fetch location suggestions right now. Please try again.';
}

function extractAddressPart(
  components: google.maps.places.AddressComponent[] | undefined,
  candidateTypes: string[]
): string | undefined {
  if (!components || components.length === 0) return undefined;
  for (const type of candidateTypes) {
    const match = components.find((comp) => comp.types.includes(type));
    const text = match?.longText?.trim();
    if (text) return text;
  }
  return undefined;
}

export function usePlaceAutocomplete(
  query: string,
  enabled: boolean
): UsePlaceAutocompleteResult {
  const isApiConfigured = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim());
  const apiStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');

  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const activeRequestIdRef = useRef(0);

  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const trimmed = query.trim();
  const isApiUnavailable =
    !isApiConfigured ||
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE;

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }

    if (trimmed.length < MIN_QUERY_LENGTH) {
      activeRequestIdRef.current += 1;
      lastFetchedKeyRef.current = null;
      setSuggestions((prev) => (prev.length > 0 ? [] : prev));
      setHasSearched(false);
      setError(null);
      setIsLoading(false);
      return;
    }

    if (!placesLib || isApiUnavailable) {
      return;
    }

    const requestKey = `${trimmed.toLowerCase()}::${retryCount}`;
    if (lastFetchedKeyRef.current === requestKey) {
      return;
    }

    let cancelled = false;
    let completed = false;
    const requestId = ++activeRequestIdRef.current;

    const timerId = window.setTimeout(() => {
      if (cancelled || requestId !== activeRequestIdRef.current) return;

      lastFetchedKeyRef.current = requestKey;
      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      setIsLoading(true);
      setError(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        language: 'en',
      })
        .then((response) => {
          if (cancelled || requestId !== activeRequestIdRef.current) return;
          completed = true;
          const nextSuggestions = (response.suggestions || []).filter(
            (item) => Boolean(item.placePrediction)
          );
          setSuggestions(nextSuggestions);
          setHasSearched(true);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled || requestId !== activeRequestIdRef.current) return;
          completed = true;
          if (isQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          // Keep lastFetchedKeyRef latched across failures — wait for new input or explicit retry().
          setSuggestions([]);
          setHasSearched(true);
          setIsLoading(false);
          setError(getFriendlyErrorMessage(err));
        });
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed && lastFetchedKeyRef.current === requestKey) {
        lastFetchedKeyRef.current = null;
      }
      setIsLoading(false);
    };
  }, [enabled, trimmed, placesLib, isApiUnavailable, retryCount]);

  const retry = useCallback(() => {
    lastFetchedKeyRef.current = null;
    setError(null);
    setRetryCount((c) => c + 1);
  }, []);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setSuggestions([]);
    setHasSearched(false);
    setError(null);
    setIsLoading(false);
  }, []);

  const selectSuggestion = useCallback(
    async (
      suggestion: google.maps.places.AutocompleteSuggestion
    ): Promise<SelectedLocation> => {
      const prediction = suggestion.placePrediction;
      if (!prediction) {
        throw new Error('Selected suggestion did not include place details.');
      }

      setIsResolving(true);
      setError(null);

      try {
        const place = prediction.toPlace();
        await place.fetchFields({
          fields: ['id', 'displayName', 'formattedAddress', 'addressComponents', 'location'],
        });

        const components = place.addressComponents || [];
        const city = extractAddressPart(components, [
          'locality',
          'postal_town',
          'administrative_area_level_3',
          'administrative_area_level_2',
        ]);
        const state = extractAddressPart(components, ['administrative_area_level_1']);
        const country = extractAddressPart(components, ['country']);

        const mainText =
          prediction.mainText?.text?.trim() ||
          place.displayName?.trim() ||
          prediction.text.text.trim();

        const rawSecondary = prediction.secondaryText?.text?.trim() || '';
        const fallbackSecondary = [
          state && state !== mainText ? state : undefined,
          country && country !== mainText ? country : undefined,
        ]
          .filter(Boolean)
          .join(', ');
        const secondaryText = rawSecondary || fallbackSecondary;

        const displayName =
          secondaryText && !mainText.toLowerCase().includes(secondaryText.toLowerCase())
            ? `${mainText}, ${secondaryText}`
            : mainText;

        const lat =
          typeof place.location?.lat === 'function' ? place.location.lat() : undefined;
        const lng =
          typeof place.location?.lng === 'function' ? place.location.lng() : undefined;

        const selected: SelectedLocation = {
          placeId: place.id || prediction.placeId,
          displayName,
          mainText,
          secondaryText,
          city,
          state,
          country,
          lat,
          lng,
        };

        resetSession();
        return selected;
      } catch (err: unknown) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        const message = getFriendlyErrorMessage(err);
        setError(message);
        throw new Error(message);
      } finally {
        setIsResolving(false);
      }
    },
    [resetSession]
  );

  return {
    suggestions,
    isLoading,
    isResolving,
    hasSearched,
    error,
    isApiReady: Boolean(placesLib),
    isApiConfigured,
    isApiUnavailable,
    retry,
    resetSession,
    selectSuggestion,
  };
}
