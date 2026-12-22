/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { ThemeProvider } from './context/ThemeContext';
import { Footer } from './components/Footer';
import { ItineraryView } from './components/ItineraryView';
import { LandingView } from './components/LandingView';
import { Navbar } from './components/Navbar';
import { PlannerView } from './components/PlannerView';
import { DiscoverView } from './components/DiscoverView';
import { ExploreTripsView } from './components/ExploreTripsView';
import { SignInModal } from './components/SignInModal';
import { AlertBanner } from './components/ui';
import { DEFAULT_COORG_ITINERARY, TRIPORA_IMAGES } from './data/triporaData';
import type { PlannerDraft, TripItinerary, TriporaView } from './types/tripora';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() || '';

const STORAGE_SAVED_DESTS = 'tripora_saved_destinations_v1';
const STORAGE_SAVED_EXPLORE_DESTS = 'tripora_saved_explore_destinations_v1';
const STORAGE_SAVED_TRIPS = 'tripora_saved_trips_v1';
const STORAGE_TRAVELER_NAME = 'tripora_traveler_name_v1';

const VIEW_PATHS: Record<TriporaView, string> = {
  landing: '/',
  discover: '/discover',
  explore: '/explore-trips',
  planner: '/planner',
  itinerary: '/my-trips',
};

function getInitialViewFromPath(): TriporaView {
  try {
    const p = window.location.pathname.toLowerCase();
    if (p.startsWith('/explore-trips') || p.startsWith('/nearby-trips')) return 'explore';
    if (p.startsWith('/discover')) return 'discover';
    if (p.startsWith('/planner')) return 'planner';
    if (p.startsWith('/my-trips')) return 'itinerary';
  } catch {
    // Ignore window location errors
  }
  return 'landing';
}

const INITIAL_DRAFT: PlannerDraft = {
  origin: '',
  originLocation: null,
  destination: '',
  destinationLocation: null,
  departDate: '2027-01-14',
  returnDate: '2027-01-17',
  travelers: 2,
  totalBudget: 35000,
  style: 'Comfort',
  interests: ['Nature', 'Food', 'Relaxation'],
  transport: 'Private car / SUV',
  accommodation: 'Heritage estate / Boutique stay',
  coverImage: TRIPORA_IMAGES.coorg,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<TriporaView>(() => getInitialViewFromPath());
  const [discoverCategory, setDiscoverCategory] = useState<string>('all');
  const [discoverSearch, setDiscoverSearch] = useState<string>('');
  const [plannerDraft, setPlannerDraft] = useState<PlannerDraft>(INITIAL_DRAFT);

  const [savedDestinationIds, setSavedDestinationIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_SAVED_DESTS, [])
  );
  const [savedExplorePlaceIds, setSavedExplorePlaceIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_SAVED_EXPLORE_DESTS, [])
  );
  const [savedTrips, setSavedTrips] = useState<TripItinerary[]>(() =>
    readStorage<TripItinerary[]>(STORAGE_SAVED_TRIPS, [DEFAULT_COORG_ITINERARY])
  );
  const [activeItinerary, setActiveItinerary] = useState<TripItinerary>(() => {
    const stored = readStorage<TripItinerary[]>(STORAGE_SAVED_TRIPS, [DEFAULT_COORG_ITINERARY]);
    return stored[0] || DEFAULT_COORG_ITINERARY;
  });

  const [travelerName, setTravelerName] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(STORAGE_TRAVELER_NAME);
    } catch {
      return null;
    }
  });
  const [signInOpen, setSignInOpen] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setActiveView(getInitialViewFromPath());
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SAVED_DESTS, JSON.stringify(savedDestinationIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedDestinationIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_SAVED_EXPLORE_DESTS,
        JSON.stringify(savedExplorePlaceIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [savedExplorePlaceIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SAVED_TRIPS, JSON.stringify(savedTrips));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedTrips]);

  const handleSaveTravelerName = (name: string | null) => {
    setTravelerName(name);
    try {
      if (name) {
        window.localStorage.setItem(STORAGE_TRAVELER_NAME, name);
      } else {
        window.localStorage.removeItem(STORAGE_TRAVELER_NAME);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const navigateTo = (view: TriporaView, hash?: string) => {
    setActiveView(view);
    const nextPath = VIEW_PATHS[view] || '/';
    try {
      if (window.location.pathname !== nextPath) {
        window.history.pushState({ view }, '', nextPath);
      }
    } catch {
      // Ignore history push errors
    }
    if (hash) {
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleToggleSaveDestination = (id: string) => {
    setSavedDestinationIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSaveExplorePlaceId = (placeId: string) => {
    setSavedExplorePlaceIds((prev) =>
      prev.includes(placeId) ? prev.filter((item) => item !== placeId) : [...prev, placeId]
    );
  };

  const handleStartPlanning = (partial: Partial<PlannerDraft>) => {
    setPlannerDraft((prev) => ({
      ...prev,
      ...partial,
      originLocation:
        'origin' in partial ? (partial.originLocation ?? null) : prev.originLocation,
      destinationLocation:
        'destination' in partial
          ? (partial.destinationLocation ?? null)
          : prev.destinationLocation,
    }));
    navigateTo('planner');
  };

  const handleOpenDiscoverWithFilter = (category = 'all') => {
    setDiscoverCategory(category);
    setDiscoverSearch('');
    navigateTo('discover');
  };

  const handleQuickDiscoverSearch = (query: string) => {
    setDiscoverCategory('all');
    setDiscoverSearch(query);
    navigateTo('discover');
  };

  const handleOpenSampleItinerary = () => {
    setActiveItinerary(DEFAULT_COORG_ITINERARY);
    navigateTo('itinerary');
  };

  const handleItineraryGenerated = (itinerary: TripItinerary) => {
    setActiveItinerary(itinerary);
  };

  const handleUpdateItinerary = (updated: TripItinerary) => {
    setActiveItinerary(updated);
    setSavedTrips((prev) =>
      prev.some((t) => t.id === updated.id)
        ? prev.map((t) => (t.id === updated.id ? updated : t))
        : prev
    );
  };

  const handleToggleSaveTrip = (trip: TripItinerary) => {
    setSavedTrips((prev) => {
      const exists = prev.some((t) => t.id === trip.id);
      if (exists) {
        return prev.filter((t) => t.id !== trip.id);
      }
      return [{ ...trip, saved: true }, ...prev];
    });
  };

  const handleDeleteSavedTrip = (id: string) => {
    setSavedTrips((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (activeItinerary.id === id && next.length > 0) {
        setActiveItinerary(next[0]);
      }
      return next;
    });
  };

  const appShell = (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip flex flex-col bg-canvas text-ink font-body transition-colors duration-200">
      {gmpQuotaExceeded && (
        <AlertBanner
          tone="warning"
          className="border-x-0 border-t-0 sticky top-0 z-50 text-center"
        >
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold hover:opacity-80"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </AlertBanner>
      )}

      <Navbar
        activeView={activeView}
        onNavigate={navigateTo}
        travelerName={travelerName}
        onOpenSignIn={() => setSignInOpen(true)}
        savedTripsCount={savedTrips.length}
      />

      <main id="top" key={activeView} className="flex-1 w-full min-w-0 animate-tripora-fade-up">
        {activeView === 'landing' && (
          <LandingView
            savedDestinationIds={savedDestinationIds}
            onToggleSaveDestination={handleToggleSaveDestination}
            onNavigate={navigateTo}
            onStartPlanning={handleStartPlanning}
            onOpenDiscoverWithFilter={handleOpenDiscoverWithFilter}
            onOpenSampleItinerary={handleOpenSampleItinerary}
          />
        )}

        {activeView === 'discover' && (
          <DiscoverView
            initialCategory={discoverCategory}
            initialSearch={discoverSearch}
            savedDestinationIds={savedDestinationIds}
            onToggleSaveDestination={handleToggleSaveDestination}
            onStartPlanning={handleStartPlanning}
            onOpenSampleItinerary={handleOpenSampleItinerary}
          />
        )}

        {activeView === 'explore' && (
          <ExploreTripsView
            savedPlaceIds={savedExplorePlaceIds}
            onToggleSavePlaceId={handleToggleSaveExplorePlaceId}
          />
        )}

        {activeView === 'planner' && (
          <PlannerView
            draft={plannerDraft}
            onUpdateDraft={setPlannerDraft}
            onItineraryGenerated={handleItineraryGenerated}
            onViewGeneratedItinerary={() => navigateTo('itinerary')}
          />
        )}

        {activeView === 'itinerary' && (
          <ItineraryView
            itinerary={activeItinerary}
            savedTrips={savedTrips}
            onSelectTrip={(trip) => setActiveItinerary(trip)}
            onUpdateItinerary={handleUpdateItinerary}
            onToggleSaveTrip={handleToggleSaveTrip}
            onDeleteSavedTrip={handleDeleteSavedTrip}
            onBackToPlanner={() => navigateTo('planner')}
          />
        )}
      </main>

      <Footer onNavigate={navigateTo} onQuickDiscoverSearch={handleQuickDiscoverSearch} />

      <SignInModal
        open={signInOpen}
        currentName={travelerName}
        onClose={() => setSignInOpen(false)}
        onSaveName={handleSaveTravelerName}
      />
    </div>
  );

  return (
    <ThemeProvider>
      {GOOGLE_MAPS_API_KEY ? (
        <APIProvider apiKey={GOOGLE_MAPS_API_KEY} language="en">
          {appShell}
        </APIProvider>
      ) : (
        appShell
      )}
    </ThemeProvider>
  );
}
