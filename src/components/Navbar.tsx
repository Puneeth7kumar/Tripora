import { useState } from 'react';
import type { TriporaView } from '../types/tripora';

interface NavbarProps {
  activeView: TriporaView;
  onNavigate: (view: TriporaView, hash?: string) => void;
  travelerName: string | null;
  onOpenSignIn: () => void;
  savedTripsCount: number;
}

export function Navbar({
  activeView,
  onNavigate,
  travelerName,
  onOpenSignIn,
  savedTripsCount,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (view: TriporaView, hash?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, hash);
  };

  return (
    <header className="sticky top-0 z-40 bg-light-surface/95 backdrop-blur-md border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin h-[72px] flex items-center justify-between gap-gutter-lg">
        {/* Brand Mark */}
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="inline-flex items-center gap-gutter-sm text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="text-light-primary shrink-0"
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
          <span className="font-headline text-title-lg tracking-tight text-light-on-surface">
            Tripora
          </span>
        </button>

        {/* Desktop Navigation Links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-gutter-xl">
          <button
            type="button"
            onClick={() => handleNav('discover')}
            aria-current={activeView === 'discover' ? 'page' : undefined}
            className={`font-label text-label-lg transition-colors duration-state-change py-1 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'discover'
                ? 'text-light-primary underline underline-offset-8 decoration-2'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Discover
          </button>
          <button
            type="button"
            onClick={() => handleNav('explore')}
            aria-current={activeView === 'explore' ? 'page' : undefined}
            className={`font-label text-label-lg transition-colors duration-state-change py-1 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'explore'
                ? 'text-light-primary underline underline-offset-8 decoration-2'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Explore Trips
          </button>
          <button
            type="button"
            onClick={() => handleNav('planner')}
            aria-current={activeView === 'planner' ? 'page' : undefined}
            className={`font-label text-label-lg transition-colors duration-state-change py-1 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'planner'
                ? 'text-light-primary underline underline-offset-8 decoration-2'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            AI Planner
          </button>
          <button
            type="button"
            onClick={() => handleNav('itinerary')}
            aria-current={activeView === 'itinerary' ? 'page' : undefined}
            className={`font-label text-label-lg transition-colors duration-state-change py-1 whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'itinerary'
                ? 'text-light-primary underline underline-offset-8 decoration-2'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            My Trips
          </button>
          <button
            type="button"
            onClick={() => handleNav('landing', 'how-it-works')}
            className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change py-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            About
          </button>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={onOpenSignIn}
            className="hidden sm:inline-flex items-center justify-center rounded-full bg-transparent text-light-on-surface px-gutter-md py-2 font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{travelerName ? travelerName : 'Sign in'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleNav('planner')}
            className="inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Get Started</span>
          </button>
          <button
            id="mobile-menu-btn"
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-light-outline-variant bg-light-surface px-gutter-md py-gutter-md">
          <nav aria-label="Mobile" className="flex flex-col gap-gutter-sm">
            <button
              type="button"
              onClick={() => handleNav('discover')}
              className={`py-2 text-left font-label text-label-lg ${
                activeView === 'discover' ? 'text-light-primary' : 'text-light-on-surface'
              }`}
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => handleNav('explore')}
              className={`py-2 text-left font-label text-label-lg ${
                activeView === 'explore' ? 'text-light-primary' : 'text-light-on-surface'
              }`}
            >
              Explore Trips
            </button>
            <button
              type="button"
              onClick={() => handleNav('planner')}
              className={`py-2 text-left font-label text-label-lg ${
                activeView === 'planner' ? 'text-light-primary' : 'text-light-on-surface'
              }`}
            >
              AI Planner
            </button>
            <button
              type="button"
              onClick={() => handleNav('itinerary')}
              className={`py-2 text-left font-label text-label-lg ${
                activeView === 'itinerary' ? 'text-light-primary' : 'text-light-on-surface'
              }`}
            >
              My Trips{savedTripsCount > 0 ? ` (${savedTripsCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => handleNav('landing', 'how-it-works')}
              className="py-2 text-left font-label text-label-lg text-light-on-surface"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSignIn();
              }}
              className="py-2 text-left font-label text-label-lg text-light-primary"
            >
              {travelerName ? `Signed in as ${travelerName}` : 'Sign in'}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
