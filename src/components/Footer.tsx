import type { TriporaView } from '../types/tripora';
import { Button, ThemeSwitcher } from './ui';

interface FooterProps {
  onNavigate: (view: TriporaView, hash?: string) => void;
  onQuickDiscoverSearch: (query: string) => void;
}

export function Footer({ onNavigate, onQuickDiscoverSearch }: FooterProps) {
  return (
    <footer className="bg-subtle border-t border-hairline transition-colors duration-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 md:py-16">
        {/* Top Brand Signature Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-10 border-b border-hairline">
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="group inline-flex items-center gap-2.5 text-ink self-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-md"
            >
              <svg
                width="26"
                height="26"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="text-accent transition-transform duration-300 ease-state-change group-hover:rotate-12"
              >
                <circle cx="14" cy="14" r="11.5" stroke="currentColor" strokeWidth="1.4" />
                <path
                  d="M6.2 16.5C10 12.6 18 12.6 21.8 16.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <path d="M14 4.8V11.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                <circle cx="14" cy="14" r="2.1" fill="currentColor" />
              </svg>
              <span className="font-display text-[24px] font-medium tracking-[-0.02em] text-ink">
                Tripora
              </span>
            </button>
            <p className="font-body text-body-md text-ink-secondary">
              Travel beautifully. Plan intelligently.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => onNavigate('planner')}
              rightIcon={
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  arrow_forward
                </span>
              }
            >
              Plan a journey
            </Button>
          </div>
        </div>

        {/* Architectural Directory Columns */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 py-10">
          {/* Editorial Summary & Disclaimer */}
          <div className="md:col-span-5 flex flex-col gap-4">
            <span className="font-label text-label-sm uppercase tracking-[0.12em] text-accent">
              Editorial Travel Architecture
            </span>
            <p className="font-body text-body-md text-ink-secondary max-w-md text-pretty">
              Curated destination discovery, real road-trip routing, and calm day-by-day itinerary planning designed for unhurried travelers.
            </p>
            <p className="font-body text-body-sm text-ink-muted max-w-md pt-2 border-t border-hairline text-pretty">
              All travel budgets, fuel estimates, and transit durations shown are illustrative planning estimates, not live booking quotes.
            </p>
          </div>

          {/* Platform Links */}
          <div className="md:col-span-2 flex flex-col gap-2.5 items-start">
            <h3 className="font-label text-label-sm uppercase tracking-[0.12em] text-ink-muted mb-1">
              Platform
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="font-body text-body-sm text-ink-secondary hover:text-ink hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="font-body text-body-sm text-ink-secondary hover:text-ink hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              Explore Trips
            </button>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="font-body text-body-sm text-ink-secondary hover:text-ink hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              AI Planner
            </button>
            <button
              type="button"
              onClick={() => onNavigate('itinerary')}
              className="font-body text-body-sm text-ink-secondary hover:text-ink hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              My Trips
            </button>
          </div>

          {/* Destination Shortcuts */}
          <div className="md:col-span-2 flex flex-col gap-2.5 items-start">
            <h3 className="font-label text-label-sm uppercase tracking-[0.12em] text-ink-muted mb-1">
              Destinations
            </h3>
            <button
              type="button"
              onClick={() => onQuickDiscoverSearch('Coorg')}
              className="font-body text-body-sm text-ink-secondary hover:text-ink hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              Coorg &amp; Munnar
            </button>
            <button
              type="button"
              onClick={() => onQuickDiscoverSearch('Jaipur')}
              className="font-body text-body-sm text-ink-secondary hover:text-ink hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              Jaipur &amp; Goa
            </button>
            <button
              type="button"
              onClick={() => onQuickDiscoverSearch('Kyoto')}
              className="font-body text-body-sm text-ink-secondary hover:text-ink hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              Kyoto &amp; Switzerland
            </button>
          </div>

          {/* Preferences & Appearance */}
          <div className="md:col-span-3 flex flex-col gap-3 items-start">
            <h3 className="font-label text-label-sm uppercase tracking-[0.12em] text-ink-muted">
              Preferences &amp; Info
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('landing', 'how-it-works')}
              className="font-body text-body-sm text-ink-secondary hover:text-ink hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              About Tripora
            </button>
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="font-body text-body-sm text-ink-secondary hover:text-ink hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              Privacy &amp; Terms
            </button>
            <div className="pt-2 w-full max-w-[320px] md:max-w-full flex flex-col gap-2">
              <span className="font-label text-label-sm text-ink-muted">
                Appearance mode
              </span>
              <ThemeSwitcher variant="compact" />
            </div>
          </div>
        </div>

        {/* Bottom Colophon */}
        <div className="pt-6 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-body text-body-sm text-ink-muted">
          <span>© {new Date().getFullYear()} Tripora. All rights reserved.</span>
          <span>Browser-local saved journeys · Light &amp; dark adaptive</span>
        </div>
      </div>
    </footer>
  );
}
