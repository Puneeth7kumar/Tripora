import { useState } from 'react';
import { LANDING_POPULAR_DESTINATIONS, TRIPORA_IMAGES } from '../data/triporaData';
import type { PlannerDraft, TravelStyle, TriporaView } from '../types/tripora';
import { SafeImage } from './SafeImage';

interface LandingViewProps {
  savedDestinationIds: string[];
  onToggleSaveDestination: (id: string) => void;
  onNavigate: (view: TriporaView, hash?: string) => void;
  onStartPlanning: (partial: Partial<PlannerDraft>) => void;
  onOpenDiscoverWithFilter: (category?: string) => void;
  onOpenSampleItinerary: () => void;
}

export function LandingView({
  savedDestinationIds,
  onToggleSaveDestination,
  onNavigate,
  onStartPlanning,
  onOpenDiscoverWithFilter,
  onOpenSampleItinerary,
}: LandingViewProps) {
  const [heroDestination, setHeroDestination] = useState('Coorg, Karnataka');
  const [heroDates, setHeroDates] = useState('14–17 Jan · 3 days');
  const [heroStyleOption, setHeroStyleOption] = useState('2 travelers · Comfort');
  const [activeCategory, setActiveCategory] = useState<'all' | 'mountains' | 'culture' | 'beaches'>('all');
  const [activeSampleDay, setActiveSampleDay] = useState<1 | 2 | 3>(1);

  const filteredDestinations = LANDING_POPULAR_DESTINATIONS.filter(
    (d) => activeCategory === 'all' || d.primaryCategory === activeCategory
  );

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let travelers = 2;
    let style: TravelStyle = 'Comfort';
    if (heroStyleOption.includes('Premium')) {
      travelers = 2;
      style = 'Premium';
    } else if (heroStyleOption.includes('Solo')) {
      travelers = 1;
      style = 'Budget';
    } else if (heroStyleOption.includes('Luxury')) {
      travelers = 4;
      style = 'Luxury';
    }

    onStartPlanning({
      destination: heroDestination.trim() || 'Coorg, Karnataka',
      travelers,
      style,
    });
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin pt-gutter-lg pb-20">
        <div className="relative rounded-xl overflow-hidden border border-light-outline-variant bg-light-on-surface min-h-[580px] md:min-h-[660px] flex flex-col justify-end">
          <SafeImage
            src={TRIPORA_IMAGES.heroSwitzerland}
            alt="Serene Swiss alpine valley with mirror lake and distant peaks at golden hour"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-deep-charcoal/95 via-deep-charcoal/80 to-deep-charcoal/50" />

          <div className="relative z-10 p-gutter-lg md:p-14 flex flex-col gap-gutter-xl max-w-5xl">
            <div className="flex flex-col gap-gutter-md max-w-2xl">
              <p className="font-label text-label-md uppercase tracking-widest text-soft-sage">
                Travel beautifully. Plan intelligently.
              </p>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-pure-white text-balance">
                The world is yours to explore.
              </h1>
              <p className="font-body text-body-lg text-pure-white text-pretty max-w-xl">
                Discover extraordinary places and let Tripora shape calm, day-by-day itineraries with transparent budget estimates tailored to your pace.
              </p>
            </div>

            {/* Interactive Trip Search Bar */}
            <form
              onSubmit={handleHeroSubmit}
              role="search"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl md:rounded-full p-2.5 shadow-lg grid grid-cols-1 md:grid-cols-[1.35fr_1fr_1.3fr_auto] items-center gap-gutter-xs"
            >
              {/* Destination Input */}
              <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-xs md:border-r md:border-light-outline-variant">
                <span className="material-symbols-outlined text-[20px] text-light-primary shrink-0" aria-hidden="true">
                  location_on
                </span>
                <div className="flex flex-col w-full min-w-0">
                  <label htmlFor="hero-destination" className="font-label text-label-sm text-light-on-surface-variant">
                    Destination
                  </label>
                  <input
                    id="hero-destination"
                    type="text"
                    value={heroDestination}
                    onChange={(e) => setHeroDestination(e.target.value)}
                    placeholder="Where would you like to go?"
                    className="w-full border-0 bg-transparent p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none"
                  />
                </div>
              </div>

              {/* Dates Input */}
              <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-xs md:border-r md:border-light-outline-variant">
                <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant shrink-0" aria-hidden="true">
                  calendar_today
                </span>
                <div className="flex flex-col w-full min-w-0">
                  <label htmlFor="hero-dates" className="font-label text-label-sm text-light-on-surface-variant">
                    Dates
                  </label>
                  <input
                    id="hero-dates"
                    type="text"
                    value={heroDates}
                    onChange={(e) => setHeroDates(e.target.value)}
                    className="w-full border-0 bg-transparent p-0 font-body text-body-md text-light-on-surface focus:ring-0 focus:outline-none"
                  />
                </div>
              </div>

              {/* Travelers / Style */}
              <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-xs">
                <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant shrink-0" aria-hidden="true">
                  group
                </span>
                <div className="flex flex-col w-full min-w-0">
                  <label htmlFor="hero-style" className="font-label text-label-sm text-light-on-surface-variant">
                    Travelers &amp; Pace
                  </label>
                  <select
                    id="hero-style"
                    value={heroStyleOption}
                    onChange={(e) => setHeroStyleOption(e.target.value)}
                    className="w-full border-0 bg-transparent p-0 pr-6 font-body text-body-md text-light-on-surface focus:ring-0 focus:outline-none cursor-pointer"
                  >
                    <option>2 travelers · Comfort</option>
                    <option>2 travelers · Premium</option>
                    <option>Solo · Slow travel</option>
                    <option>4 travelers · Luxury</option>
                  </select>
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-3.5 font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  auto_awesome
                </span>
                <span>Plan trip</span>
              </button>
            </form>

            {/* Quick Destination Chips */}
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="font-label text-label-md text-pure-white/85 mr-gutter-xs">
                Popular right now:
              </span>
              {[
                { label: 'Coorg', full: 'Coorg, Karnataka' },
                { label: 'Kyoto', full: 'Kyoto, Japan' },
                { label: 'Munnar', full: 'Munnar, Kerala' },
                { label: 'Switzerland', full: 'Switzerland' },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setHeroDestination(chip.full)}
                  className="rounded-full bg-deep-charcoal/55 hover:bg-deep-charcoal/75 border border-pure-white/25 px-gutter-md py-1.5 font-label text-label-md text-pure-white transition-colors cursor-pointer"
                >
                  <span>{chip.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Curated Collections */}
      <section id="collections" className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-20 border-t border-light-outline-variant">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-12">
          <div className="flex flex-col gap-gutter-sm max-w-xl">
            <h2 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface text-balance">
              Curated collections for every kind of stillness
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              Editorial routes grouped by landscape, season, and rhythm—not generic tourist checklists.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenDiscoverWithFilter('all')}
            className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-primary hover:underline shrink-0 cursor-pointer"
          >
            <span>Browse all collections</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          {/* Featured Large Editorial Collection */}
          <a
            href="#discover"
            onClick={(e) => {
              e.preventDefault();
              onOpenDiscoverWithFilter('mountains');
            }}
            className="lg:col-span-7 group bg-light-primary-container border border-light-outline-variant rounded-xl overflow-hidden transition-all duration-state-change ease-state-change hover:border-light-primary grid grid-cols-1 md:grid-cols-2 h-full"
          >
            <div className="p-gutter-xl flex flex-col justify-between gap-gutter-xl">
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-md uppercase tracking-widest text-light-primary">
                  Featured Collection
                </span>
                <h3 className="font-display text-display-md-mobile text-light-on-surface group-hover:text-light-primary transition-colors">
                  Misty Highland Estates
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  Coffee plantations, tea-carpeted valleys, and quiet mountain lodges across Coorg, Munnar, and the Swiss Alps.
                </p>
              </div>
              <div className="flex items-center justify-between pt-gutter-md border-t border-light-outline-variant">
                <span className="font-mono text-mono-md text-light-on-primary-container">8 destinations</span>
                <span
                  className="material-symbols-outlined text-[18px] text-light-primary transition-transform duration-state-change group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                >
                  north_east
                </span>
              </div>
            </div>
            <div className="min-h-[240px] bg-light-surface-container overflow-hidden">
              <SafeImage
                src={TRIPORA_IMAGES.munnar}
                alt="Misty tea estates in Munnar"
                className="w-full h-full object-cover transition-transform duration-surface-enter group-hover:scale-[1.03]"
              />
            </div>
          </a>

          {/* Stacked Secondary Collections */}
          <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
            <a
              href="#discover"
              onClick={(e) => {
                e.preventDefault();
                onOpenDiscoverWithFilter('culture');
              }}
              className="group bg-light-secondary-container border border-light-outline-variant rounded-xl p-gutter-xl transition-all duration-state-change ease-state-change hover:border-light-primary flex flex-col justify-between gap-gutter-md flex-1"
            >
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-headline-sm text-light-on-surface group-hover:text-light-primary transition-colors">
                  Architecture &amp; Living Craft
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  Sandstone courtyards in Jaipur, wooden machiya lanes in Kyoto, and centuries-old culinary traditions.
                </p>
              </div>
              <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
                <span className="font-mono text-mono-md text-light-on-secondary-container">11 destinations</span>
                <span
                  className="material-symbols-outlined text-[18px] text-light-on-surface transition-transform duration-state-change group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                >
                  north_east
                </span>
              </div>
            </a>

            <a
              href="#discover"
              onClick={(e) => {
                e.preventDefault();
                onOpenDiscoverWithFilter('beaches');
              }}
              className="group bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-xl transition-all duration-state-change ease-state-change hover:border-light-primary flex flex-col justify-between gap-gutter-md flex-1"
            >
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-headline-sm text-light-on-surface group-hover:text-light-primary transition-colors">
                  Unhurried Coastal Sanctuaries
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  Palm-lined coves in South Goa and tranquil cliffside retreats in Bali designed for restorative weeks.
                </p>
              </div>
              <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
                <span className="font-mono text-mono-md text-light-on-surface-variant">6 destinations</span>
                <span
                  className="material-symbols-outlined text-[18px] text-light-primary transition-transform duration-state-change group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                >
                  north_east
                </span>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* Popular Destinations */}
      <section id="discover" className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-section border-t border-light-outline-variant">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-lg">
          <div className="flex flex-col gap-gutter-sm">
            <h2 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface">
              Popular destinations
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Budgets shown are illustrative 3-to-5 day per-person estimates excluding international airfare.
            </p>
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filter destinations by category">
            {(['all', 'mountains', 'culture', 'beaches'] as const).map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveCategory(cat)}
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {filteredDestinations.map((dest) => {
            const isSaved = savedDestinationIds.includes(dest.id);
            return (
              <article
                key={dest.id}
                className="group bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden transition-all duration-state-change ease-state-change hover:-translate-y-0.5 hover:border-light-primary flex flex-col h-full"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-light-surface-container">
                  <SafeImage
                    src={dest.image}
                    alt={dest.imageAlt}
                    fallbackLabel={dest.name}
                    className="w-full h-full object-cover transition-transform duration-surface-enter group-hover:scale-[1.03]"
                  />
                  <button
                    type="button"
                    aria-label={`Save ${dest.name}`}
                    aria-pressed={isSaved}
                    onClick={() => onToggleSaveDestination(dest.id)}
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
                <div className="p-gutter-lg flex flex-col justify-between gap-gutter-sm flex-1">
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex items-baseline justify-between gap-gutter-sm">
                      <h3 className="font-title text-title-lg text-light-on-surface group-hover:text-light-primary transition-colors">
                        {dest.name}
                      </h3>
                      <span className="font-mono text-mono-md text-light-primary tabular-nums shrink-0">
                        {dest.budgetFormatted}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      {dest.description}
                    </p>
                  </div>
                  <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      {dest.days} days · Illustrative
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        dest.id === 'coorg'
                          ? onOpenSampleItinerary()
                          : onStartPlanning({ destination: dest.name, coverImage: dest.image })
                      }
                      className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
                    >
                      {dest.id === 'coorg' ? 'View 3-day route' : 'Plan route'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* How Tripora Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-section border-t border-light-outline-variant">
        <div className="max-w-2xl mb-gutter-xl flex flex-col gap-gutter-sm">
          <h2 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface text-balance">
            Thoughtful planning, without the spreadsheet fatigue
          </h2>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
            Tripora balances drive times, opening hours, and your preferred pace so every day feels unhurried.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-xl">
          <div className="flex flex-col gap-gutter-md pt-gutter-lg border-t border-light-primary">
            <span className="font-label text-label-md text-light-primary">Set your rhythm</span>
            <h3 className="font-headline text-headline-sm text-light-on-surface">
              Tell us how you like to travel
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Choose your starting city, dates, travel style, and interests—from slow mornings and local food to scenic mountain drives.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-md pt-gutter-lg border-t border-light-outline-variant">
            <span className="font-label text-label-md text-light-on-surface-variant">Intelligent routing</span>
            <h3 className="font-headline text-headline-sm text-light-on-surface">
              Receive a structured day-by-day plan
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Get morning, afternoon, and evening stops grouped geographically with realistic transit durations and stay suggestions.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-md pt-gutter-lg border-t border-light-outline-variant">
            <span className="font-label text-label-md text-light-on-surface-variant">Clarity on cost</span>
            <h3 className="font-headline text-headline-sm text-light-on-surface">
              Track illustrative budgets effortlessly
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              See itemized estimates across stay, transit, dining, and activities—and adjust your itinerary in one click.
            </p>
          </div>
        </div>
      </section>

      {/* AI Trip Planning Feature Showcase (3-Day Coorg Sample) */}
      <section id="planner-showcase" className="bg-light-surface-container-low border-y border-light-outline-variant py-20">
        <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          {/* Left Narrative */}
          <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
            <span className="font-label text-label-md uppercase tracking-widest text-light-primary">
              Intelligent Itinerary
            </span>
            <h2 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface text-balance">
              From a single prompt to a balanced 3-day Coorg journey
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              Every generated itinerary pairs realistic drive times with curated morning, afternoon, and evening pacing—plus a transparent cost breakdown.
            </p>
            <div className="flex flex-wrap items-center gap-gutter-md">
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-3 font-label text-label-lg transition-colors duration-state-change hover:bg-light-on-primary-container cursor-pointer"
              >
                <span>Open AI Planner</span>
              </button>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                No account required to preview
              </span>
            </div>
          </div>

          {/* Right Interactive Itinerary & Budget Card */}
          <div className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm pb-gutter-md border-b border-light-outline-variant">
              <div>
                <h3 className="font-headline text-headline-sm text-light-on-surface">
                  Coorg Coffee &amp; Misty Hills
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  From Bengaluru · 3 Days · 2 Travelers · Comfort
                </p>
              </div>
              <div className="text-left sm:text-right">
                <span className="font-label text-label-sm text-light-on-surface-variant block">
                  Illustrative Total
                </span>
                <span className="font-mono text-title-lg text-light-primary tabular-nums">₹34,500</span>
              </div>
            </div>

            {/* Day Switcher Tabs */}
            <div className="flex flex-wrap items-center gap-gutter-sm" role="tablist" aria-label="Sample itinerary days">
              {[
                { day: 1 as const, label: 'Day 1 · Arrival & Estates' },
                { day: 2 as const, label: 'Day 2 · Peaks & Falls' },
                { day: 3 as const, label: 'Day 3 · Craft & Return' },
              ].map((tab) => {
                const active = activeSampleDay === tab.day;
                return (
                  <button
                    key={tab.day}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveSampleDay(tab.day)}
                    className={
                      active
                        ? 'rounded-full bg-light-primary text-light-on-primary px-gutter-md py-1.5 font-label text-label-md transition-colors cursor-pointer'
                        : 'rounded-full bg-light-surface-container-low text-light-on-surface px-gutter-md py-1.5 font-label text-label-md hover:bg-light-surface-container transition-colors cursor-pointer'
                    }
                  >
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Day Panels */}
            {activeSampleDay === 1 && (
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-md p-gutter-md rounded-md bg-light-surface hover:bg-light-surface-container-low transition-colors duration-state-change">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-primary">Morning · 09:30</span>
                    <h4 className="font-title text-title-md text-light-on-surface">
                      Scenic drive to Madikeri &amp; estate check-in
                    </h4>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      Unhurried check-in at a shaded heritage coffee bungalow surrounded by silver oak trees.
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-light-on-surface-variant shrink-0 tabular-nums">
                    4h 30m
                  </span>
                </div>

                <div className="flex items-start justify-between gap-gutter-md p-gutter-md rounded-md bg-light-surface hover:bg-light-surface-container-low transition-colors duration-state-change">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-primary">Afternoon · 14:30</span>
                    <h4 className="font-title text-title-md text-light-on-surface">
                      Private Arabica &amp; pepper plantation walk
                    </h4>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      Guided tasting of single-estate pour-overs and cardamom harvests.
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-light-on-surface-variant shrink-0 tabular-nums">
                    2h 00m
                  </span>
                </div>

                <div className="flex items-start justify-between gap-gutter-md p-gutter-md rounded-md bg-light-surface hover:bg-light-surface-container-low transition-colors duration-state-change">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-primary">Evening · 17:45</span>
                    <h4 className="font-title text-title-md text-light-on-surface">
                      Raja&apos;s Seat ridge sunset &amp; Kodava dinner
                    </h4>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      Golden hour valley views followed by bamboo-shoot curry and akki roti.
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-light-on-surface-variant shrink-0 tabular-nums">
                    2h 15m
                  </span>
                </div>
              </div>
            )}

            {activeSampleDay === 2 && (
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-md p-gutter-md rounded-md bg-light-surface hover:bg-light-surface-container-low transition-colors duration-state-change">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-primary">Morning · 07:30</span>
                    <h4 className="font-title text-title-md text-light-on-surface">
                      Mandalpatti ridge &amp; Abbey Falls mist walk
                    </h4>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      Early jeep ascent above the morning cloud line before crowds arrive.
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-light-on-surface-variant shrink-0 tabular-nums">
                    3h 30m
                  </span>
                </div>
                <div className="flex items-start justify-between gap-gutter-md p-gutter-md rounded-md bg-light-surface hover:bg-light-surface-container-low transition-colors duration-state-change">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-primary">Afternoon · 13:30</span>
                    <h4 className="font-title text-title-md text-light-on-surface">
                      Dubare riverbanks &amp; quiet forest lunch
                    </h4>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      Riverside rest along the Kaveri with unhurried afternoon reading time.
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-light-on-surface-variant shrink-0 tabular-nums">
                    2h 30m
                  </span>
                </div>
              </div>
            )}

            {activeSampleDay === 3 && (
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-md p-gutter-md rounded-md bg-light-surface hover:bg-light-surface-container-low transition-colors duration-state-change">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-primary">Morning · 09:00</span>
                    <h4 className="font-title text-title-md text-light-on-surface">
                      Namdroling Monastery &amp; artisanal honey stop
                    </h4>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      Calm morning courtyard walk in Bylakuppe before the drive back to Bengaluru.
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-light-on-surface-variant shrink-0 tabular-nums">
                    2h 00m
                  </span>
                </div>
              </div>
            )}

            {/* Proportional Budget Distribution & Breakdown */}
            <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-md">
              <div className="w-full h-1.5 rounded-full bg-light-surface-container-low overflow-hidden flex gap-0.5" aria-hidden="true">
                <div className="h-full bg-light-primary w-[49%]" />
                <div className="h-full bg-light-secondary w-[21%]" />
                <div className="h-full bg-light-outline w-[19%]" />
                <div className="h-full bg-light-outline-variant w-[11%]" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant block">Stays (49%)</span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">₹16,800</span>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant block">Transit (21%)</span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">₹7,200</span>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant block">Dining (19%)</span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">₹6,500</span>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant block">Experiences (11%)</span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">₹4,000</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-section">
        <div className="max-w-xl mb-gutter-xl flex flex-col gap-gutter-sm">
          <h2 className="font-display text-display-md-mobile md:text-display-md text-light-on-surface">
            Designed for travelers who value calm
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-lg h-full">
            <p className="font-body text-body-md text-light-on-surface text-pretty">
              “Our Coorg trip felt effortless. Instead of rushing through twelve viewpoints, Tripora gave us three quiet mornings and exact drive times.”
            </p>
            <footer className="pt-gutter-md border-t border-light-outline-variant">
              <p className="font-title text-title-md text-light-on-surface">Ananya Rao</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">Bengaluru · 3-day Coorg journey</p>
            </footer>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-lg h-full">
            <p className="font-body text-body-md text-light-on-surface text-pretty">
              “Seeing our Kyoto budget broken down clearly before we even booked stays saved us hours of guesswork across currency tabs.”
            </p>
            <footer className="pt-gutter-md border-t border-light-outline-variant">
              <p className="font-title text-title-md text-light-on-surface">Marcus Lindqvist</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">Stockholm · 5-day Kyoto journey</p>
            </footer>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-lg h-full">
            <p className="font-body text-body-md text-light-on-surface text-pretty">
              “It reads like a quiet travel magazine rather than a noisy booking site. Every recommendation in South Goa felt genuinely considered.”
            </p>
            <footer className="pt-gutter-md border-t border-light-outline-variant">
              <p className="font-title text-title-md text-light-on-surface">Meera &amp; Kabir Sethi</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">Mumbai · 4-day Goa journey</p>
            </footer>
          </article>
        </div>
      </section>
    </div>
  );
}
