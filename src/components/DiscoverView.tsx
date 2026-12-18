import { useState, useEffect } from 'react';
import {
  DISCOVER_INDIAN_DESTINATIONS,
  DISCOVER_INTERNATIONAL_DESTINATIONS,
  DISCOVER_TRENDING_DESTINATIONS,
  TRIPORA_IMAGES,
} from '../data/triporaData';
import type { DestinationItem, PlannerDraft } from '../types/tripora';
import { SafeImage } from './SafeImage';

interface DiscoverViewProps {
  initialCategory?: string;
  initialSearch?: string;
  savedDestinationIds: string[];
  onToggleSaveDestination: (id: string) => void;
  onStartPlanning: (partial: Partial<PlannerDraft>) => void;
  onOpenSampleItinerary: () => void;
}

const CATEGORIES = ['all', 'mountains', 'beaches', 'adventure', 'culture', 'nature', 'luxury'] as const;
const REGIONS = [
  { id: 'all', label: 'All regions' },
  { id: 'india', label: 'India' },
  { id: 'international', label: 'International' },
] as const;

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

  const filterItem = (item: DestinationItem) => {
    const matchRegion = activeRegion === 'all' || item.region === activeRegion;
    const matchCat = activeCat === 'all' || item.categories.includes(activeCat);
    const q = searchInput.trim().toLowerCase();
    const matchQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.countryOrState.toLowerCase().includes(q);
    return matchRegion && matchCat && matchQuery;
  };

  const trendingFiltered = DISCOVER_TRENDING_DESTINATIONS.filter(filterItem);
  const indianFiltered = DISCOVER_INDIAN_DESTINATIONS.filter(filterItem);
  const intlFiltered = DISCOVER_INTERNATIONAL_DESTINATIONS.filter(filterItem);
  const totalMatches = trendingFiltered.length + indianFiltered.length + intlFiltered.length;

  const coorgSaved = savedDestinationIds.includes('coorg-featured');

  const renderCard = (item: DestinationItem) => {
    const isSaved = savedDestinationIds.includes(item.id);
    const categorySubtitle = item.categories
      .slice(0, 2)
      .map((c) => c.charAt(0).toUpperCase() + c.slice(1))
      .join(' & ');

    return (
      <article
        key={item.id}
        className="group bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden transition-all duration-state-change hover:-translate-y-0.5 hover:border-light-primary flex flex-col h-full"
      >
        <div
          onClick={() => onStartPlanning({ destination: item.name, coverImage: item.image })}
          className="relative aspect-[4/3] overflow-hidden bg-light-surface-container cursor-pointer"
        >
          <SafeImage
            src={item.image}
            alt={item.imageAlt}
            fallbackLabel={item.name}
            className="w-full h-full object-cover transition-transform duration-surface-enter group-hover:scale-[1.03]"
          />
          <button
            type="button"
            aria-label={`Save ${item.name}`}
            aria-pressed={isSaved}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSaveDestination(item.id);
            }}
            className={`absolute top-3 right-3 w-9 h-9 rounded-full bg-light-surface-container-lowest/90 flex items-center justify-center border border-light-outline-variant hover:text-light-primary transition-colors cursor-pointer ${
              isSaved ? 'text-light-primary' : 'text-light-on-surface'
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
          className="p-gutter-lg flex flex-col justify-between gap-gutter-sm flex-1 cursor-pointer"
        >
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-baseline justify-between gap-gutter-sm">
              <h3 className="font-title text-title-lg text-light-on-surface group-hover:text-light-primary transition-colors">
                {item.name}
              </h3>
              <span className="font-mono text-mono-md text-light-primary tabular-nums shrink-0">
                {item.budgetFormatted}
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
              {item.description}
            </p>
          </div>
          <span className="font-label text-label-md text-light-on-surface-variant pt-gutter-xs">
            {item.days} days · {categorySubtitle}
          </span>
        </div>
      </article>
    );
  };

  return (
    <div>
      {/* Editorial Discovery Header & Search */}
      <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin pt-12 pb-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-xl pb-10 border-b border-light-outline-variant">
          <div className="flex flex-col gap-gutter-sm max-w-2xl">
            <span className="font-label text-label-md uppercase tracking-widest text-light-primary">
              Editorial Discovery
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
              Where the season calls you next
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              Explore quiet hill stations, coastal sanctuaries, and cultural capitals with illustrative per-person budget estimates.
            </p>
          </div>

          {/* Searchbar */}
          <div className="w-full lg:max-w-md">
            <form
              onSubmit={(e) => e.preventDefault()}
              role="search"
              className="flex items-center gap-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded-full px-gutter-md py-gutter-sm shadow-sm focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary"
            >
              <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant shrink-0" aria-hidden="true">
                search
              </span>
              <input
                id="discover-search-input"
                type="search"
                aria-label="Search destinations"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search Coorg, Kyoto, Amalfi..."
                className="w-full border-0 bg-transparent p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary px-gutter-md py-gutter-sm font-label text-label-md transition-colors duration-state-change hover:bg-light-on-primary-container shrink-0 cursor-pointer"
              >
                <span>Search</span>
              </button>
            </form>
          </div>
        </div>

        {/* Region & Category Filter Bar */}
        <div className="pt-gutter-lg flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          {/* Category Chips */}
          <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Travel categories">
            {CATEGORIES.map((cat) => {
              const active = activeCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveCat(cat)}
                  className={
                    active
                      ? 'rounded-full bg-light-primary text-light-on-primary px-gutter-md py-gutter-sm font-label text-label-md transition-colors cursor-pointer'
                      : 'rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface px-gutter-md py-gutter-sm font-label text-label-md hover:bg-light-surface-container-low transition-colors cursor-pointer'
                  }
                >
                  <span>{cat.charAt(0).toUpperCase() + cat.slice(1)}</span>
                </button>
              );
            })}
          </div>

          {/* Region Switcher */}
          <div
            className="inline-flex items-center rounded-full bg-light-surface-container-low border border-light-outline-variant p-1 self-start md:self-auto"
            role="group"
            aria-label="Region filter"
          >
            {REGIONS.map((reg) => {
              const active = activeRegion === reg.id;
              return (
                <button
                  key={reg.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveRegion(reg.id)}
                  className={
                    active
                      ? 'rounded-full bg-light-surface-container-lowest text-light-on-surface px-gutter-md py-1 font-label text-label-md shadow-sm transition-colors cursor-pointer'
                      : 'rounded-full text-light-on-surface-variant hover:text-light-on-surface px-gutter-md py-1 font-label text-label-md transition-colors cursor-pointer'
                  }
                >
                  <span>{reg.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Destination Spotlight */}
      <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin pb-16">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-sm">
          <div className="lg:col-span-7 min-h-[300px] lg:min-h-[400px] bg-light-surface-container overflow-hidden">
            <SafeImage
              src={TRIPORA_IMAGES.coorg}
              alt="Misty coffee plantations in Coorg, Karnataka"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-5 p-gutter-xl md:p-10 flex flex-col justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md uppercase tracking-widest text-light-primary">
                  Featured Destination
                </span>
                <span className="font-mono text-mono-md text-light-on-surface-variant">Oct – Mar</span>
              </div>
              <h2 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface">
                Coorg, Karnataka
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                Misty coffee estates, shaded Western Ghats ridges, and unhurried Kodava hospitality—ideal for a restorative three-day escape from Bengaluru.
              </p>
            </div>

            <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
              <div className="flex items-baseline justify-between">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Illustrative 3-day budget
                </span>
                <span className="font-mono text-title-lg text-light-primary tabular-nums">Est. ₹34,500</span>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={onOpenSampleItinerary}
                  className="inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-lg transition-colors duration-state-change hover:bg-light-on-primary-container cursor-pointer"
                >
                  <span>Explore 3-day route</span>
                </button>
                <button
                  type="button"
                  aria-pressed={coorgSaved}
                  onClick={() => onToggleSaveDestination('coorg-featured')}
                  className={`inline-flex items-center justify-center gap-gutter-xs rounded-full bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-2.5 font-label text-label-lg hover:bg-light-surface-container-low transition-colors cursor-pointer ${
                    coorgSaved ? 'text-light-primary border-light-primary' : 'text-light-on-surface'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-[18px]"
                    aria-hidden="true"
                    style={{ fontVariationSettings: coorgSaved ? "'FILL' 1" : "'FILL' 0" }}
                  >
                    bookmark
                  </span>
                  <span>{coorgSaved ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {totalMatches === 0 && (
        <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin pb-16">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
            <h2 className="font-display text-display-md-mobile text-light-on-surface">
              No destinations match those filters
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
              Try clearing your search query or switching back to all regions and categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCat('all');
                setActiveRegion('all');
                setSearchInput('');
              }}
              className="rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-md hover:bg-light-on-primary-container cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        </section>
      )}

      {/* Trending Now */}
      {trendingFiltered.length > 0 && (
        <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-16 border-t border-light-outline-variant">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-10">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface">
                Trending this season
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Destinations travelers are planning most for upcoming winter and spring journeys.
              </p>
            </div>
            <span className="font-label text-label-md text-light-on-surface-variant">
              Budgets are illustrative estimates
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {trendingFiltered.map(renderCard)}
          </div>
        </section>
      )}

      {/* Popular Indian Destinations */}
      {indianFiltered.length > 0 && (
        <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-16 border-t border-light-outline-variant">
          <div className="flex flex-col gap-gutter-xs mb-10">
            <h2 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface">
              Popular Indian destinations
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              From Western Ghats coffee hills to Himalayan valleys and heritage cities.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
            {indianFiltered.map(renderCard)}
          </div>
        </section>
      )}

      {/* International Destinations */}
      {intlFiltered.length > 0 && (
        <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-16 border-t border-light-outline-variant">
          <div className="flex flex-col gap-gutter-xs mb-10">
            <h2 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface">
              International journeys
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Thoughtfully paced itineraries across Asia and Europe, excluding long-haul airfare.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {intlFiltered.map(renderCard)}
          </div>
        </section>
      )}

      {/* Curated Collections Strip */}
      <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-16 border-t border-light-outline-variant">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
          <button
            type="button"
            onClick={() => {
              setActiveCat('mountains');
              setActiveRegion('all');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group text-left bg-light-primary-container border border-light-outline-variant rounded-xl p-gutter-xl flex flex-col justify-between gap-gutter-lg hover:border-light-primary transition-colors h-full cursor-pointer"
          >
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md uppercase tracking-widest text-light-primary">
                Collection
              </span>
              <h3 className="font-display text-display-md-mobile text-light-on-surface group-hover:text-light-primary transition-colors">
                Slow Highland Retreats
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                Cool-climate escapes across Coorg, Munnar, Ladakh, and the Swiss Alps.
              </p>
            </div>
            <div className="flex items-center justify-between pt-gutter-md border-t border-light-outline-variant w-full">
              <span className="font-mono text-mono-md text-light-on-primary-container">8 destinations</span>
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                north_east
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveCat('culture');
              setActiveRegion('all');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group text-left bg-light-secondary-container border border-light-outline-variant rounded-xl p-gutter-xl flex flex-col justify-between gap-gutter-lg hover:border-light-primary transition-colors h-full cursor-pointer"
          >
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md uppercase tracking-widest text-light-on-secondary-container">
                Collection
              </span>
              <h3 className="font-display text-display-md-mobile text-light-on-surface group-hover:text-light-primary transition-colors">
                Heritage &amp; Living Craft
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                Architectural sanctuaries in Jaipur, Udaipur, and Kyoto.
              </p>
            </div>
            <div className="flex items-center justify-between pt-gutter-md border-t border-light-outline-variant w-full">
              <span className="font-mono text-mono-md text-light-on-secondary-container">11 destinations</span>
              <span className="material-symbols-outlined text-[18px] text-light-on-surface" aria-hidden="true">
                north_east
              </span>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
