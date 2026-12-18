import type { TriporaView } from '../types/tripora';

interface FooterProps {
  onNavigate: (view: TriporaView, hash?: string) => void;
  onQuickDiscoverSearch: (query: string) => void;
}

export function Footer({ onNavigate, onQuickDiscoverSearch }: FooterProps) {
  return (
    <footer className="bg-light-surface-container-lowest border-t border-light-outline-variant py-section">
      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin grid grid-cols-1 md:grid-cols-12 gap-gutter-xl">
        <div className="md:col-span-5 flex flex-col gap-gutter-md">
          <div className="inline-flex items-center gap-gutter-sm">
            <svg
              width="24"
              height="24"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
              className="text-light-primary"
            >
              <circle cx="14" cy="14" r="12" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M5.5 16.5C9.5 12.5 18.5 12.5 22.5 16.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path d="M14 4.5V11.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="14" cy="14" r="2" fill="currentColor" />
            </svg>
            <span className="font-headline text-title-lg text-light-on-surface">Tripora</span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-sm">
            Travel beautifully. Plan intelligently. Editorial discovery and calm AI itinerary design.
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            All travel budgets and transit durations shown are illustrative planning estimates, not live booking quotes.
          </p>
        </div>

        <div className="md:col-span-2 flex flex-col gap-gutter-sm items-start">
          <h3 className="font-label text-label-md text-light-on-surface">Platform</h3>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            Discover
          </button>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            Explore Trips
          </button>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            AI Planner
          </button>
          <button
            type="button"
            onClick={() => onNavigate('itinerary')}
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            My Trips
          </button>
        </div>

        <div className="md:col-span-2 flex flex-col gap-gutter-sm items-start">
          <h3 className="font-label text-label-md text-light-on-surface">Destinations</h3>
          <button
            type="button"
            onClick={() => onQuickDiscoverSearch('Coorg')}
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            Coorg &amp; Munnar
          </button>
          <button
            type="button"
            onClick={() => onQuickDiscoverSearch('Jaipur')}
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            Jaipur &amp; Goa
          </button>
          <button
            type="button"
            onClick={() => onQuickDiscoverSearch('Kyoto')}
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            Kyoto &amp; Switzerland
          </button>
        </div>

        <div className="md:col-span-3 flex flex-col gap-gutter-sm items-start">
          <h3 className="font-label text-label-md text-light-on-surface">Company</h3>
          <button
            type="button"
            onClick={() => onNavigate('landing', 'how-it-works')}
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            About Tripora
          </button>
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
          >
            Privacy &amp; Terms
          </button>
        </div>
      </div>
    </footer>
  );
}
