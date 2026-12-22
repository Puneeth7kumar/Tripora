import { useState } from 'react';
import type { TriporaView } from '../types/tripora';
import { Button, IconButton, ThemeSwitcher } from './ui';

interface NavbarProps {
  activeView: TriporaView;
  onNavigate: (view: TriporaView, hash?: string) => void;
  travelerName: string | null;
  onOpenSignIn: () => void;
  savedTripsCount: number;
}

const NAV_ITEMS: Array<{
  view: TriporaView;
  label: string;
  hash?: string;
}> = [
  { view: 'discover', label: 'Discover' },
  { view: 'explore', label: 'Explore Trips' },
  { view: 'planner', label: 'AI Planner' },
  { view: 'itinerary', label: 'My Trips' },
];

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
    <header className="sticky top-0 z-40 bg-canvas/82 backdrop-blur-2xl border-b border-hairline/80 transition-colors duration-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Editorial Brand Mark */}
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="group inline-flex items-center gap-2.5 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas rounded-md py-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="text-accent shrink-0 transition-transform duration-300 ease-state-change group-hover:rotate-12"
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
          <span className="font-display text-[22px] font-medium tracking-[-0.02em] text-ink">
            Tripora
          </span>
        </button>

        {/* Zone 2: Refined Navigation Links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-8 lg:gap-10">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view, item.hash)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative font-label text-[14px] py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm ${
                  isActive ? 'text-ink font-semibold' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-accent transition-all duration-200 ${
                    isActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                  }`}
                />
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleNav('landing', 'how-it-works')}
            className="font-label text-[14px] text-ink-secondary hover:text-ink transition-colors duration-state-change py-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
          >
            Philosophy
          </button>
        </nav>

        {/* Zone 3: Theme Switcher, Profile Access & Primary CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:flex">
            <ThemeSwitcher variant="dropdown" />
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={onOpenSignIn}
            className="hidden sm:inline-flex"
            leftIcon={
              travelerName ? (
                <span
                  aria-hidden="true"
                  className="w-5 h-5 rounded-full bg-accent-soft text-accent-soft-ink font-label text-[11px] font-semibold inline-flex items-center justify-center uppercase"
                >
                  {travelerName.charAt(0)}
                </span>
              ) : (
                <span className="material-symbols-outlined text-[17px] text-ink-secondary" aria-hidden="true">
                  person
                </span>
              )
            }
          >
            {travelerName ? travelerName : 'Sign in'}
          </Button>

          <Button
            variant="primary"
            size="md"
            onClick={() => handleNav('planner')}
            className="px-5"
          >
            Plan Journey
          </Button>

          <IconButton
            id="mobile-menu-btn"
            variant="outline"
            size="md"
            label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </IconButton>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="animate-tripora-pop-in md:hidden border-t border-hairline bg-surface/95 backdrop-blur-2xl px-4 py-5 shadow-lg">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => handleNav(item.view, item.hash)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-DEFAULT text-left font-label text-label-lg transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-accent-soft text-accent-soft-ink font-semibold'
                      : 'text-ink hover:bg-subtle'
                  }`}
                >
                  <span>
                    {item.label}
                    {item.view === 'itinerary' && savedTripsCount > 0
                      ? ` (${savedTripsCount})`
                      : ''}
                  </span>
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => handleNav('landing', 'how-it-works')}
              className="px-3.5 py-2.5 rounded-DEFAULT text-left font-label text-label-lg text-ink hover:bg-subtle transition-colors cursor-pointer"
            >
              Philosophy
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSignIn();
              }}
              className="px-3.5 py-2.5 rounded-DEFAULT text-left font-label text-label-lg text-accent hover:bg-subtle transition-colors cursor-pointer"
            >
              {travelerName ? `Signed in as ${travelerName}` : 'Sign in'}
            </button>

            <div className="mt-3 pt-4 border-t border-hairline flex flex-col gap-2">
              <span className="px-1 font-label text-label-sm uppercase tracking-wider text-ink-muted">
                Appearance
              </span>
              <ThemeSwitcher variant="segmented" />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
