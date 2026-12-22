import { useEffect, useState } from 'react';
import heroFjordImg from '../assets/images/hero_alpine_fjord_sunrise_1797826620598.jpg';
import {
  DISCOVER_INDIAN_DESTINATIONS,
  DISCOVER_INTERNATIONAL_DESTINATIONS,
  DISCOVER_TRENDING_DESTINATIONS,
  TRIPORA_IMAGES,
} from '../data/triporaData';
import type { DestinationItem, PlannerDraft } from '../types/tripora';
import { SafeImage } from './SafeImage';
import { Button, SegmentedControl } from './ui';

interface DiscoverViewProps {
  initialCategory?: string;
  initialSearch?: string;
  savedDestinationIds: string[];
  onToggleSaveDestination: (id: string) => void;
  onStartPlanning: (partial: Partial<PlannerDraft>) => void;
  onOpenSampleItinerary: () => void;
}

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'mountains', label: 'Mountains' },
  { id: 'beaches', label: 'Beaches' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'culture', label: 'Culture' },
  { id: 'nature', label: 'Nature' },
  { id: 'luxury', label: 'Luxury' },
] as const;

const REGION_OPTIONS: Array<{ value: 'all' | 'india' | 'international'; label: string }> = [
  { value: 'all', label: 'All regions' },
  { value: 'india', label: 'India' },
  { value: 'international', label: 'International' },
];

export function DiscoverView({
  initialCategory = 'all',
  initialSearch = '',
  savedDestinationIds,
  onToggleSaveDestination,
  onStartPlanning,
  onOpenSampleItinerary,
}: DiscoverViewProps) {
  const [activeCat, setActiveCat] = useState<string>(initialCategory);
  const [activeRegion, setActiveRegion] = useState<'all' | 'india' | 'international'>('all');
  const [searchInput, setSearchInput] = useState<string>(initialSearch);

  useEffect(() => {
    setActiveCat(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    setSearchInput(initialSearch);
  }, [initialSearch]);

  const trimmedQuery = searchInput.trim().toLowerCase();

  const filterItem = (item: DestinationItem) => {
    const matchRegion = activeRegion === 'all' || item.region === activeRegion;
    const matchCat = activeCat === 'all' || item.categories.includes(activeCat);
    const matchQuery =
      !trimmedQuery ||
      item.name.toLowerCase().includes(trimmedQuery) ||
      item.description.toLowerCase().includes(trimmedQuery) ||
      item.countryOrState.toLowerCase().includes(trimmedQuery);
    return matchRegion && matchCat && matchQuery;
  };

  const trendingFiltered = DISCOVER_TRENDING_DESTINATIONS.filter(filterItem);
  const indianFiltered = DISCOVER_INDIAN_DESTINATIONS.filter(filterItem);
  const intlFiltered = DISCOVER_INTERNATIONAL_DESTINATIONS.filter(filterItem);
  const totalMatches = trendingFiltered.length + indianFiltered.length + intlFiltered.length;

  const hasActiveFilters =
    activeCat !== 'all' || activeRegion !== 'all' || trimmedQuery.length > 0;

  const showSpotlight =
    !trimmedQuery &&
    activeRegion !== 'international' &&
    (activeCat === 'all' || activeCat === 'mountains' || activeCat === 'nature');

  const coorgSaved = savedDestinationIds.includes('coorg-featured');

  const resetAllFilters = () => {
    setActiveCat('all');
    setActiveRegion('all');
    setSearchInput('');
  };

  const renderCard = (item: DestinationItem, eager = false) => {
    const isSaved = savedDestinationIds.includes(item.id);
    const categorySubtitle = item.categories
      .slice(0, 2)
      .map((c) => c.charAt(0).toUpperCase() + c.slice(1))
      .join(' & ');

    return (
      <article
        key={item.id}
        className="group bg-surface border border-hairline rounded-xl overflow-hidden shadow-xs transition-all duration-state-change ease-state-change hover:-translate-y-0.5 hover:shadow-md hover:border-border-strong flex flex-col h-full"
      >
        <div
          onClick={() => onStartPlanning({ destination: item.name, coverImage: item.image })}
          className="relative aspect-[4/3] overflow-hidden bg-subtle cursor-pointer"
        >
          <SafeImage
            src={item.image}
            alt={item.imageAlt}
            fallbackLabel={item.name}
            fallbackSrc={heroFjordImg}
            loading={eager ? 'eager' : 'lazy'}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080D0B]/40 via-transparent to-transparent"
          />
          <button
            type="button"
            aria-label={`Save ${item.name}`}
            aria-pressed={isSaved}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSaveDestination(item.id);
            }}
            className={`absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-surface/90 backdrop-blur-md flex items-center justify-center border shadow-xs transition-all duration-state-change hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              isSaved
                ? 'border-accent/40 text-accent'
                : 'border-hairline text-ink hover:text-accent hover:border-border-strong'
            }`}
          >
            <span
              className="material-symbols-outlined text-[18px]"
              aria-hidden="true"
              style={{ fontVariationSettings: isSaved ? "'FILL' 1" : "'FILL' 0" }}
            >
              bookmark
            </span>
          </button>
        </div>

        <div
          onClick={() => onStartPlanning({ destination: item.name, coverImage: item.image })}
          className="p-5 sm:p-6 flex flex-col justify-between gap-4 flex-1 cursor-pointer"
        >
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm uppercase tracking-[0.06em] text-ink-muted">
              {item.countryOrState} · {item.days} days · {categorySubtitle}
            </span>

            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-display text-[21px] leading-[27px] tracking-[-0.012em] text-ink group-hover:text-accent transition-colors">
                {item.name}
              </h3>
              <span className="font-mono text-mono-md text-accent tabular-nums shrink-0">
                {item.budgetFormatted}
              </span>
            </div>

            <p className="font-body text-body-sm text-ink-secondary text-pretty line-clamp-2">
              {item.description}
            </p>
          </div>

          <div className="pt-3 border-t border-hairline flex items-center justify-between">
            <span className="font-label text-label-md text-ink-secondary group-hover:text-accent transition-colors">
              Plan route
            </span>
            <span
              className="material-symbols-outlined text-[16px] text-ink-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all"
              aria-hidden="true"
            >
              arrow_forward
            </span>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="animate-tripora-fade-up max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 pt-8 md:pt-12 pb-16 md:pb-24">
      {/* Editorial Discovery Header & Search */}
      <header className="pb-8 border-b border-hairline">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="flex flex-col gap-3 max-w-2xl">
            <div className="flex items-center gap-2.5 text-accent">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                explore
              </span>
              <span className="font-label text-label-sm uppercase tracking-[0.12em]">
                Editorial Discovery
              </span>
            </div>
            <h1 className="font-display text-display-lg-mobile md:text-[46px] md:leading-[52px] tracking-[-0.025em] text-ink text-balance">
              Where the season calls you next
            </h1>
            <p className="font-body text-body-lg text-ink-secondary text-pretty">
              Explore quiet hill stations, coastal sanctuaries, and cultural capitals with illustrative per-person budget estimates.
            </p>
          </div>

          {/* Search Dock */}
          <div className="w-full lg:max-w-[420px]">
            <form
              onSubmit={(e) => e.preventDefault()}
              role="search"
              className="flex items-center gap-2 bg-surface border border-hairline rounded-full pl-4 pr-1.5 py-1.5 shadow-sm transition-all focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20"
            >
              <span
                className="material-symbols-outlined text-[20px] text-ink-muted shrink-0"
                aria-hidden="true"
              >
                search
              </span>
              <input
                id="discover-search-input"
                type="search"
                aria-label="Search destinations"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search Coorg, Kyoto, Amalfi..."
                className="w-full border-0 bg-transparent p-0 font-body text-body-md text-ink placeholder:text-ink-muted focus:ring-0 focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
              />
              {searchInput.length > 0 && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchInput('')}
                  className="w-7 h-7 rounded-full inline-flex items-center justify-center text-ink-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    close
                  </span>
                </button>
              )}
              <Button type="submit" size="sm" aria-label="Submit search">
                Search
              </Button>
            </form>
          </div>
        </div>

        {/* Category & Region Filter Toolbar */}
        <div className="pt-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Travel categories"
          >
            {CATEGORIES.map((cat) => {
              const active = activeCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveCat(cat.id)}
                  className={`rounded-full px-3.5 py-1.5 font-label text-label-md transition-all duration-state-change ease-state-change cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    active
                      ? 'bg-accent text-accent-ink border border-transparent shadow-xs'
                      : 'bg-surface border border-hairline text-ink-secondary hover:text-ink hover:bg-subtle hover:border-border-strong'
                  }`}
                >
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <SegmentedControl
            value={activeRegion}
            options={REGION_OPTIONS}
            onChange={setActiveRegion}
            ariaLabel="Region filter"
            size="sm"
            className="self-start lg:self-auto"
          />
        </div>

        {hasActiveFilters && (
          <div className="pt-4 mt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-3">
            <p className="font-body text-body-sm text-ink-secondary">
              Showing{' '}
              <span className="font-mono text-ink tabular-nums">{totalMatches}</span>{' '}
              {totalMatches === 1 ? 'destination' : 'destinations'}
              {activeCat !== 'all' ? ` · ${activeCat.charAt(0).toUpperCase() + activeCat.slice(1)}` : ''}
              {activeRegion !== 'all'
                ? ` · ${activeRegion === 'india' ? 'India' : 'International'}`
                : ''}
              {trimmedQuery ? ` · “${searchInput.trim()}”` : ''}
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1 font-label text-label-md text-accent hover:text-accent-hover transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                restart_alt
              </span>
              <span>Reset filters</span>
            </button>
          </div>
        )}
      </header>

      {/* Featured Destination Spotlight */}
      {showSpotlight && (
        <section className="pt-10 pb-14 md:pb-16">
          <div className="bg-surface border border-hairline rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-md">
            <div className="relative lg:col-span-7 min-h-[280px] sm:min-h-[340px] lg:min-h-[430px] bg-subtle overflow-hidden">
              <SafeImage
                src={TRIPORA_IMAGES.coorg}
                alt="Misty coffee plantations in Coorg, Karnataka"
                fallbackLabel="Coorg, Karnataka"
                fallbackSrc={heroFjordImg}
                loading="eager"
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080D0B]/70 via-[#080D0B]/10 to-transparent"
              />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-pure-white">
                <span className="font-mono text-label-sm uppercase tracking-[0.08em] text-pure-white/90">
                  12.42° N · Western Ghats · Karnataka
                </span>
                <span className="font-mono text-label-sm uppercase tracking-[0.08em] text-pure-white/90">
                  Best season: Oct – Mar
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8">
              <div className="flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-label text-label-sm uppercase tracking-[0.12em] text-accent">
                    Featured Destination
                  </span>
                  <span className="font-mono text-label-md text-ink-muted tabular-nums">
                    3 days · Slow pace
                  </span>
                </div>
                <h2 className="font-display text-display-md-mobile md:text-display-md text-ink text-balance">
                  Coorg, Karnataka
                </h2>
                <p className="font-body text-body-md text-ink-secondary text-pretty">
                  Misty coffee estates, shaded Western Ghats ridges, and unhurried Kodava hospitality—ideal for a restorative three-day escape from Bengaluru.
                </p>
              </div>

              <div className="flex flex-col gap-5 pt-5 border-t border-hairline">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-label text-label-md text-ink-secondary">
                    Illustrative 3-day budget
                  </span>
                  <span className="font-mono text-title-lg text-accent tabular-nums">
                    Est. ₹34,500
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    size="lg"
                    onClick={onOpenSampleItinerary}
                    rightIcon={
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    }
                  >
                    Explore 3-day route
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    aria-pressed={coorgSaved}
                    onClick={() => onToggleSaveDestination('coorg-featured')}
                    leftIcon={
                      <span
                        className={`material-symbols-outlined text-[18px] ${
                          coorgSaved ? 'text-accent' : ''
                        }`}
                        aria-hidden="true"
                        style={{ fontVariationSettings: coorgSaved ? "'FILL' 1" : "'FILL' 0" }}
                      >
                        bookmark
                      </span>
                    }
                    className={coorgSaved ? 'border-accent/50 text-accent' : ''}
                  >
                    {coorgSaved ? 'Saved' : 'Save'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Empty Filter State */}
      {totalMatches === 0 && (
        <section className="py-12">
          <div className="bg-surface border border-hairline rounded-2xl p-10 md:p-14 text-center flex flex-col items-center gap-4 shadow-xs">
            <div className="w-12 h-12 rounded-full bg-accent-soft text-accent flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                travel_explore
              </span>
            </div>
            <h2 className="font-display text-display-md-mobile text-ink text-balance">
              No destinations match those filters
            </h2>
            <p className="font-body text-body-md text-ink-secondary max-w-md text-pretty">
              Try clearing your search query or switching back to all regions and categories.
            </p>
            <div className="pt-2">
              <Button type="button" onClick={resetAllFilters}>
                Reset filters
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* Trending Now */}
      {trendingFiltered.length > 0 && (
        <section
          className={`${showSpotlight ? 'pt-14 border-t border-hairline' : 'pt-10'} pb-14 md:pb-16`}
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm uppercase tracking-[0.1em] text-accent">
                Seasonal Momentum
              </span>
              <h2 className="font-display text-display-md-mobile md:text-display-md text-ink text-balance">
                Trending this season
              </h2>
              <p className="font-body text-body-md text-ink-secondary">
                Destinations travelers are planning most for upcoming winter and spring journeys.
              </p>
            </div>
            <span className="font-mono text-label-md text-ink-muted shrink-0">
              Budgets are illustrative estimates
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {trendingFiltered.map((item, idx) => renderCard(item, idx < 3))}
          </div>
        </section>
      )}

      {/* Popular Indian Destinations */}
      {indianFiltered.length > 0 && (
        <section className="py-14 md:py-16 border-t border-hairline">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm uppercase tracking-[0.1em] text-accent">
                Domestic Atlas
              </span>
              <h2 className="font-display text-display-md-mobile md:text-display-md text-ink text-balance">
                Popular Indian destinations
              </h2>
              <p className="font-body text-body-md text-ink-secondary">
                From Western Ghats coffee hills to Himalayan valleys and heritage cities.
              </p>
            </div>
            <span className="font-mono text-label-md text-ink-muted tabular-nums shrink-0">
              {indianFiltered.length} {indianFiltered.length === 1 ? 'route' : 'routes'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {indianFiltered.map((item) => renderCard(item))}
          </div>
        </section>
      )}

      {/* International Destinations */}
      {intlFiltered.length > 0 && (
        <section className="py-14 md:py-16 border-t border-hairline">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm uppercase tracking-[0.1em] text-accent">
                Long-Haul Horizons
              </span>
              <h2 className="font-display text-display-md-mobile md:text-display-md text-ink text-balance">
                International journeys
              </h2>
              <p className="font-body text-body-md text-ink-secondary">
                Thoughtfully paced itineraries across Asia and Europe, excluding long-haul airfare.
              </p>
            </div>
            <span className="font-mono text-label-md text-ink-muted tabular-nums shrink-0">
              {intlFiltered.length} {intlFiltered.length === 1 ? 'route' : 'routes'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {intlFiltered.map((item) => renderCard(item))}
          </div>
        </section>
      )}

      {/* Photographic Curated Collections Strip */}
      <section className="pt-14 md:pt-16 border-t border-hairline">
        <div className="flex flex-col gap-1.5 mb-8">
          <span className="font-label text-label-sm uppercase tracking-[0.1em] text-accent">
            Curated Editions
          </span>
          <h2 className="font-display text-display-md-mobile md:text-display-md text-ink text-balance">
            Collections by pace and character
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          <button
            type="button"
            onClick={() => {
              setActiveCat('mountains');
              setActiveRegion('all');
              setSearchInput('');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group relative text-left rounded-2xl overflow-hidden border border-hairline shadow-sm hover:shadow-lg min-h-[280px] sm:min-h-[300px] flex flex-col justify-end p-6 sm:p-8 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            <SafeImage
              src={TRIPORA_IMAGES.heroSwitzerland}
              alt="Swiss alpine valley and calm mirror lake"
              fallbackLabel="Slow Highland Retreats"
              fallbackSrc={heroFjordImg}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/92 via-[#080D0B]/50 to-[#080D0B]/15"
            />
            <div className="relative z-10 flex flex-col justify-between gap-6 w-full">
              <div className="flex flex-col gap-2">
                <span className="font-label text-label-sm uppercase tracking-[0.12em] text-[#A8DFC6]">
                  Collection · Mountains &amp; Alpine
                </span>
                <h3 className="font-display text-display-md-mobile sm:text-[32px] sm:leading-[38px] text-pure-white">
                  Slow Highland Retreats
                </h3>
                <p className="font-body text-body-md text-pure-white/85 max-w-md text-pretty">
                  Cool-climate escapes across Coorg, Munnar, Ladakh, and the Swiss Alps.
                </p>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-pure-white/20 w-full">
                <span className="font-mono text-mono-md text-pure-white/90 tabular-nums">
                  8 destinations
                </span>
                <span className="w-9 h-9 rounded-full bg-pure-white/15 border border-pure-white/25 flex items-center justify-center text-pure-white transition-transform duration-state-change group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    north_east
                  </span>
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveCat('culture');
              setActiveRegion('all');
              setSearchInput('');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group relative text-left rounded-2xl overflow-hidden border border-hairline shadow-sm hover:shadow-lg min-h-[280px] sm:min-h-[300px] flex flex-col justify-end p-6 sm:p-8 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            <SafeImage
              src={TRIPORA_IMAGES.udaipur}
              alt="Marble lakeside palace in Udaipur at twilight"
              fallbackLabel="Heritage & Living Craft"
              fallbackSrc={heroFjordImg}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/92 via-[#080D0B]/50 to-[#080D0B]/15"
            />
            <div className="relative z-10 flex flex-col justify-between gap-6 w-full">
              <div className="flex flex-col gap-2">
                <span className="font-label text-label-sm uppercase tracking-[0.12em] text-[#F1CA7E]">
                  Collection · Architecture &amp; Craft
                </span>
                <h3 className="font-display text-display-md-mobile sm:text-[32px] sm:leading-[38px] text-pure-white">
                  Heritage &amp; Living Craft
                </h3>
                <p className="font-body text-body-md text-pure-white/85 max-w-md text-pretty">
                  Architectural sanctuaries in Jaipur, Udaipur, and Kyoto.
                </p>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-pure-white/20 w-full">
                <span className="font-mono text-mono-md text-pure-white/90 tabular-nums">
                  11 destinations
                </span>
                <span className="w-9 h-9 rounded-full bg-pure-white/15 border border-pure-white/25 flex items-center justify-center text-pure-white transition-transform duration-state-change group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    north_east
                  </span>
                </span>
              </div>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
