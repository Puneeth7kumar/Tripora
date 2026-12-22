import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import ctaSanctuaryImg from '../assets/images/cta_mountain_sanctuary_dusk_1797826622157.jpg';
import expWaterfallImg from '../assets/images/exp_rainforest_waterfall_1797826619568.jpg';
import exploreHighwayImg from '../assets/images/explore_scenic_coastal_highway_1797826620674.jpg';
import heroFjordImg from '../assets/images/hero_alpine_fjord_sunrise_1797826620598.jpg';
import promoDeskImg from '../assets/images/promo_editorial_planning_desk_1797826619259.jpg';
import { LANDING_POPULAR_DESTINATIONS, TRIPORA_IMAGES } from '../data/triporaData';
import { useRevealOnScroll } from '../hooks/useRevealOnScroll';
import type { PlannerDraft, TravelStyle, TriporaView } from '../types/tripora';
import { SafeImage } from './SafeImage';
import { Button, IconButton, SegmentedControl } from './ui';

interface LandingViewProps {
  savedDestinationIds: string[];
  onToggleSaveDestination: (id: string) => void;
  onNavigate: (view: TriporaView, hash?: string) => void;
  onStartPlanning: (partial: Partial<PlannerDraft>) => void;
  onOpenDiscoverWithFilter: (category?: string) => void;
  onOpenSampleItinerary: () => void;
}

interface FeaturedCarouselItem {
  id: string;
  saveId: string;
  name: string;
  location: string;
  days: number;
  budgetFormatted: string;
  tagline: string;
  image: string;
  imageAlt: string;
  layout: 'wide' | 'portrait' | 'landscape';
  isSampleRoute?: boolean;
}

const FEATURED_CAROUSEL_ITEMS: FeaturedCarouselItem[] = [
  {
    id: 'coorg',
    saveId: 'coorg',
    name: 'Coorg',
    location: 'Karnataka, India',
    days: 3,
    budgetFormatted: 'Est. ₹34,500',
    tagline: 'Misty Arabica estates, forest ridge sunrises, and unhurried Kodava kitchens.',
    image: TRIPORA_IMAGES.coorg,
    imageAlt: 'Misty coffee plantations in Coorg, Karnataka',
    layout: 'wide',
    isSampleRoute: true,
  },
  {
    id: 'kyoto',
    saveId: 'kyoto',
    name: 'Kyoto',
    location: 'Kansai, Japan',
    days: 5,
    budgetFormatted: 'Est. $1,850',
    tagline: 'Dawn moss sanctuaries, cedar machiya lanes, and quiet seasonal kaiseki.',
    image: TRIPORA_IMAGES.kyoto,
    imageAlt: 'Quiet wooden street and moss garden in Kyoto, Japan',
    layout: 'portrait',
  },
  {
    id: 'amalfi',
    saveId: 'amalfi-intl',
    name: 'Amalfi Coast',
    location: 'Campania, Italy',
    days: 5,
    budgetFormatted: 'Est. $2,350',
    tagline: 'Cliffside lemon terraces in Ravello, coastal ferries, and sunlit coves.',
    image: TRIPORA_IMAGES.amalfi,
    imageAlt: 'Sunlit cliffs and lemon groves on the Amalfi Coast, Italy',
    layout: 'landscape',
  },
  {
    id: 'ladakh',
    saveId: 'ladakh-in',
    name: 'Leh Ladakh',
    location: 'Himalayas, India',
    days: 6,
    budgetFormatted: 'Est. ₹54,000',
    tagline: 'High-altitude passes, cobalt Pangong waters, and cliffside monasteries.',
    image: TRIPORA_IMAGES.ladakh,
    imageAlt: 'High-altitude Himalayan valley and turquoise lake in Ladakh',
    layout: 'portrait',
  },
  {
    id: 'bali',
    saveId: 'bali',
    name: 'Ubud & Uluwatu',
    location: 'Bali, Indonesia',
    days: 5,
    budgetFormatted: 'Est. $1,120',
    tagline: 'Emerald jungle pavilions, clifftop temples, and restorative wellness rituals.',
    image: TRIPORA_IMAGES.bali,
    imageAlt: 'Clifftop temple overlooking turquoise ocean waves in Uluwatu, Bali',
    layout: 'portrait',
  },
  {
    id: 'udaipur',
    saveId: 'udaipur-in',
    name: 'Udaipur',
    location: 'Rajasthan, India',
    days: 3,
    budgetFormatted: 'Est. ₹48,000',
    tagline: 'Twilight boats across Lake Pichola and serene marble courtyard palaces.',
    image: TRIPORA_IMAGES.udaipur,
    imageAlt: 'White marble lake palace in Udaipur at twilight',
    layout: 'landscape',
  },
  {
    id: 'switzerland',
    saveId: 'switzerland-trending',
    name: 'Swiss Alps',
    location: 'Bernese Oberland, Switzerland',
    days: 6,
    budgetFormatted: 'Est. $2,650',
    tagline: 'Panoramic glacier rail routes, mirror lakes, and timber alpine lodges.',
    image: TRIPORA_IMAGES.heroSwitzerland,
    imageAlt: 'Serene Swiss alpine valley with mirror lake',
    layout: 'portrait',
  },
];

const EXPERIENCE_CATEGORIES: Array<{
  id: string;
  label: string;
  subtitle: string;
  filterKey: string;
  image: string;
  alt: string;
}> = [
  {
    id: 'beaches',
    label: 'Beaches',
    subtitle: 'Quiet coves & tides',
    filterKey: 'beaches',
    image: TRIPORA_IMAGES.goa,
    alt: 'Quiet palm-lined coastal beach at sunset',
  },
  {
    id: 'mountains',
    label: 'Mountains',
    subtitle: 'High passes & lodges',
    filterKey: 'mountains',
    image: TRIPORA_IMAGES.heroSwitzerland,
    alt: 'High alpine ridges overlooking calm lake',
  },
  {
    id: 'waterfalls',
    label: 'Waterfalls',
    subtitle: 'Rainforest cascades',
    filterKey: 'nature',
    image: expWaterfallImg,
    alt: 'Cascading waterfall inside lush tropical canyon',
  },
  {
    id: 'heritage',
    label: 'Heritage',
    subtitle: 'Palaces & craft',
    filterKey: 'culture',
    image: TRIPORA_IMAGES.jaipur,
    alt: 'Carved sandstone courtyard arches in Jaipur',
  },
  {
    id: 'nature',
    label: 'Nature',
    subtitle: 'Plantation stillness',
    filterKey: 'nature',
    image: TRIPORA_IMAGES.coorgEstateStay,
    alt: 'Heritage estate bungalow nestled in green plantations',
  },
  {
    id: 'adventure',
    label: 'Adventure',
    subtitle: 'Scenic expeditions',
    filterKey: 'adventure',
    image: TRIPORA_IMAGES.ladakh,
    alt: 'Winding Himalayan expedition terrain',
  },
  {
    id: 'culture',
    label: 'Culture',
    subtitle: 'Living traditions',
    filterKey: 'culture',
    image: TRIPORA_IMAGES.kyoto,
    alt: 'Historic wooden street and temple garden in Kyoto',
  },
];

const SAMPLE_DAYS: Array<{
  day: 1 | 2 | 3;
  label: string;
  shortLabel: string;
  stops: Array<{
    periodTime: string;
    title: string;
    description: string;
    duration: string;
  }>;
}> = [
  {
    day: 1,
    shortLabel: 'Day 1',
    label: 'Day 1 · Arrival & Estates',
    stops: [
      {
        periodTime: 'Morning · 09:30',
        title: 'Scenic drive to Madikeri & estate check-in',
        description:
          'Unhurried check-in at a shaded heritage coffee bungalow surrounded by silver oak trees.',
        duration: '4h 30m',
      },
      {
        periodTime: 'Afternoon · 14:30',
        title: 'Private Arabica & pepper plantation walk',
        description:
          'Guided tasting of single-estate pour-overs and cardamom harvests.',
        duration: '2h 00m',
      },
      {
        periodTime: 'Evening · 17:45',
        title: "Raja's Seat ridge sunset & Kodava dinner",
        description:
          'Golden hour valley views followed by bamboo-shoot curry and akki roti.',
        duration: '2h 15m',
      },
    ],
  },
  {
    day: 2,
    shortLabel: 'Day 2',
    label: 'Day 2 · Peaks & Falls',
    stops: [
      {
        periodTime: 'Morning · 07:30',
        title: 'Mandalpatti ridge & Abbey Falls mist walk',
        description:
          'Early jeep ascent above the morning cloud line before crowds arrive.',
        duration: '3h 30m',
      },
      {
        periodTime: 'Afternoon · 13:30',
        title: 'Dubare riverbanks & quiet forest lunch',
        description:
          'Riverside rest along the Kaveri with unhurried afternoon reading time.',
        duration: '2h 30m',
      },
    ],
  },
  {
    day: 3,
    shortLabel: 'Day 3',
    label: 'Day 3 · Craft & Return',
    stops: [
      {
        periodTime: 'Morning · 09:00',
        title: 'Namdroling Monastery & artisanal honey stop',
        description:
          'Calm morning courtyard walk in Bylakuppe before the drive back to Bengaluru.',
        duration: '2h 00m',
      },
    ],
  },
];

function RevealBlock({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const { ref, isVisible } = useRevealOnScroll<HTMLDivElement>(0.08);
  return (
    <div
      ref={ref}
      className={`reveal-section ${isVisible ? 'reveal-visible' : 'reveal-hidden'} ${className}`}
    >
      {children}
    </div>
  );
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

  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  const updateCarouselMetrics = useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollPrev(el.scrollLeft > 12);
    setCanScrollNext(el.scrollLeft < maxScroll - 12);

    if (maxScroll > 0) {
      const ratio = el.scrollLeft / maxScroll;
      const idx = Math.min(
        FEATURED_CAROUSEL_ITEMS.length - 1,
        Math.max(0, Math.round(ratio * (FEATURED_CAROUSEL_ITEMS.length - 1)))
      );
      setActiveSlideIdx(idx);
    }
  }, []);

  useEffect(() => {
    updateCarouselMetrics();
    window.addEventListener('resize', updateCarouselMetrics);
    return () => window.removeEventListener('resize', updateCarouselMetrics);
  }, [updateCarouselMetrics]);

  const scrollCarousel = (direction: 'prev' | 'next') => {
    const el = carouselRef.current;
    if (!el) return;
    const step = Math.max(320, Math.round(el.clientWidth * 0.72));
    el.scrollBy({
      left: direction === 'next' ? step : -step,
      behavior: 'smooth',
    });
  };

  const filteredDestinations = LANDING_POPULAR_DESTINATIONS.filter(
    (d) => activeCategory === 'all' || d.primaryCategory === activeCategory
  );

  const currentSampleDay =
    SAMPLE_DAYS.find((d) => d.day === activeSampleDay) || SAMPLE_DAYS[0];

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
    <div className="flex flex-col overflow-x-clip">
      {/* =====================================================================
          1. IMMERSIVE HERO SECTION
         ===================================================================== */}
      <section className="max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-10 pt-3 md:pt-5 pb-14 md:pb-20">
        <div className="relative rounded-[24px] md:rounded-[32px] overflow-hidden bg-deep-charcoal shadow-lg min-h-[640px] md:min-h-[700px] lg:min-h-[760px] flex flex-col justify-between">
          {/* Full-Bleed Atmospheric Photography */}
          <SafeImage
            src={heroFjordImg}
            loading="eager"
            decoding="sync"
            alt="Tranquil alpine lake and timber deck reflecting golden sunrise peaks"
            className="animate-tripora-hero-zoom absolute inset-0 w-full h-full object-cover object-center"
          />

          {/* Calibrated Edge Scrims — Keeps center lake & sky radiant while ensuring >=4.5:1 text contrast */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/88 via-[#080D0B]/28 to-[#080D0B]/25 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#080D0B]/60 via-[#080D0B]/15 to-transparent pointer-events-none" />

          {/* Top Editorial Dateline */}
          <div className="relative z-10 px-6 sm:px-10 lg:px-14 pt-7 md:pt-10 flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-3">
              <span className="w-7 h-px bg-pure-white/60" aria-hidden="true" />
              <span className="font-label text-[11px] uppercase tracking-[0.2em] text-pure-white/90">
                Curated Travel &amp; Route Intelligence
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="hidden sm:inline-flex items-center gap-2 rounded-full bg-pure-white/14 hover:bg-pure-white/24 backdrop-blur-md border border-pure-white/25 px-4 py-1.5 font-label text-label-md text-pure-white transition-all duration-200 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                explore
              </span>
              <span>Nearby Road Trips</span>
            </button>
          </div>

          {/* Main Hero Typography + Primary/Secondary CTAs + Floating Planning Bar */}
          <div className="relative z-10 px-6 sm:px-10 lg:px-14 pb-7 md:pb-12 pt-16 flex flex-col gap-8 md:gap-10">
            <div className="max-w-2xl flex flex-col gap-5 animate-tripora-fade-up">
              <h1 className="font-display text-[38px] leading-[43px] sm:text-[54px] sm:leading-[59px] lg:text-[68px] lg:leading-[72px] tracking-[-0.03em] text-pure-white text-balance">
                Travel, composed with quiet clarity.
              </h1>
              <p className="font-body text-[16px] leading-[25px] sm:text-[18px] sm:leading-[28px] text-pure-white/88 text-pretty max-w-xl">
                Discover extraordinary landscapes and let Tripora craft calm, day-by-day itineraries with verified road routes and transparent budgets.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  variant="inverted"
                  size="lg"
                  onClick={() => onNavigate('planner')}
                  className="px-7"
                  rightIcon={
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  }
                >
                  Plan your journey
                </Button>

                <button
                  type="button"
                  onClick={() => onOpenDiscoverWithFilter('all')}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-pure-white/14 hover:bg-pure-white/24 backdrop-blur-md border border-pure-white/30 text-pure-white px-6 min-h-[46px] font-label text-label-lg transition-all duration-200 cursor-pointer"
                >
                  <span>Explore destinations</span>
                </button>
              </div>
            </div>

            {/* Refined Floating Search & Planning Dock */}
            <div className="flex flex-col gap-3">
              <form
                onSubmit={handleHeroSubmit}
                role="search"
                aria-label="Quick journey planner"
                className="bg-surface/94 dark:bg-[#111A16]/90 backdrop-blur-2xl border border-pure-white/35 dark:border-hairline rounded-2xl lg:rounded-full p-2.5 shadow-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1.25fr_auto] items-center gap-1.5"
              >
                <div className="flex items-center gap-3 px-4 py-2 rounded-xl lg:rounded-none sm:border-r sm:border-hairline min-w-0">
                  <span className="material-symbols-outlined text-[20px] text-accent shrink-0" aria-hidden="true">
                    location_on
                  </span>
                  <div className="flex flex-col w-full min-w-0">
                    <label
                      htmlFor="hero-destination"
                      className="font-label text-[10px] uppercase tracking-[0.14em] text-ink-muted"
                    >
                      Destination
                    </label>
                    <input
                      id="hero-destination"
                      type="text"
                      value={heroDestination}
                      onChange={(e) => setHeroDestination(e.target.value)}
                      placeholder="Where would you like to go?"
                      className="w-full border-0 bg-transparent p-0 font-body text-[14px] font-medium text-ink placeholder:text-ink-muted focus:ring-0 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 px-4 py-2 rounded-xl lg:rounded-none lg:border-r lg:border-hairline min-w-0">
                  <span className="material-symbols-outlined text-[20px] text-ink-secondary shrink-0" aria-hidden="true">
                    calendar_today
                  </span>
                  <div className="flex flex-col w-full min-w-0">
                    <label
                      htmlFor="hero-dates"
                      className="font-label text-[10px] uppercase tracking-[0.14em] text-ink-muted"
                    >
                      Window
                    </label>
                    <input
                      id="hero-dates"
                      type="text"
                      value={heroDates}
                      onChange={(e) => setHeroDates(e.target.value)}
                      className="w-full border-0 bg-transparent p-0 font-body text-[14px] font-medium text-ink focus:ring-0 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 px-4 py-2 sm:border-r sm:border-hairline lg:border-r-0 min-w-0">
                  <span className="material-symbols-outlined text-[20px] text-ink-secondary shrink-0" aria-hidden="true">
                    group
                  </span>
                  <div className="flex flex-col w-full min-w-0">
                    <label
                      htmlFor="hero-style"
                      className="font-label text-[10px] uppercase tracking-[0.14em] text-ink-muted"
                    >
                      Travelers &amp; Pace
                    </label>
                    <select
                      id="hero-style"
                      value={heroStyleOption}
                      onChange={(e) => setHeroStyleOption(e.target.value)}
                      className="w-full border-0 bg-transparent p-0 pr-5 font-body text-[14px] font-medium text-ink focus:ring-0 focus:outline-none cursor-pointer"
                    >
                      <option className="bg-surface text-ink">2 travelers · Comfort</option>
                      <option className="bg-surface text-ink">2 travelers · Premium</option>
                      <option className="bg-surface text-ink">Solo · Slow travel</option>
                      <option className="bg-surface text-ink">4 travelers · Luxury</option>
                    </select>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full lg:w-auto px-7 py-3.5"
                  leftIcon={
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      auto_awesome
                    </span>
                  }
                >
                  Plan trip
                </Button>
              </form>

              <div className="flex flex-wrap items-center gap-2 px-1">
                <span className="font-label text-label-sm uppercase tracking-[0.12em] text-pure-white/75 mr-1">
                  Quick picks:
                </span>
                {[
                  { label: 'Coorg', full: 'Coorg, Karnataka' },
                  { label: 'Kyoto', full: 'Kyoto, Japan' },
                  { label: 'Munnar', full: 'Munnar, Kerala' },
                  { label: 'Switzerland', full: 'Switzerland' },
                ].map((chip) => {
                  const selected =
                    heroDestination.trim().toLowerCase() === chip.full.toLowerCase();
                  return (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => setHeroDestination(chip.full)}
                      className={`rounded-full backdrop-blur-md border px-3.5 py-1 font-label text-label-md transition-all duration-150 cursor-pointer ${
                        selected
                          ? 'bg-pure-white text-deep-charcoal border-pure-white'
                          : 'bg-[#080D0B]/45 hover:bg-[#080D0B]/70 border-pure-white/25 text-pure-white/95'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. FEATURED DESTINATIONS CAROUSEL — Photographic Editorial Strip
         ===================================================================== */}
      <RevealBlock>
        <section aria-labelledby="featured-carousel-heading" className="py-12 md:py-20">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 mb-8 md:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="flex flex-col gap-2.5 max-w-xl">
              <span className="font-label text-label-sm uppercase tracking-[0.18em] text-accent">
                Featured Escapes
              </span>
              <h2
                id="featured-carousel-heading"
                className="font-display text-[32px] leading-[38px] md:text-[44px] md:leading-[48px] tracking-[-0.025em] text-ink text-balance"
              >
                Places chosen for light, stillness, and sense of place
              </h2>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <span className="font-mono text-mono-md text-ink-muted tabular-nums">
                {String(activeSlideIdx + 1).padStart(2, '0')} /{' '}
                {String(FEATURED_CAROUSEL_ITEMS.length).padStart(2, '0')}
              </span>
              <div className="flex items-center gap-2">
                <IconButton
                  variant="outline"
                  size="md"
                  label="Previous destinations"
                  disabled={!canScrollPrev}
                  onClick={() => scrollCarousel('prev')}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    arrow_back
                  </span>
                </IconButton>
                <IconButton
                  variant="outline"
                  size="md"
                  label="Next destinations"
                  disabled={!canScrollNext}
                  onClick={() => scrollCarousel('next')}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </IconButton>
              </div>
            </div>
          </div>

          {/* Horizontal Scroll-Snap Track with Touch/Swipe Support */}
          <div
            ref={carouselRef}
            onScroll={updateCarouselMetrics}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') scrollCarousel('next');
              if (e.key === 'ArrowLeft') scrollCarousel('prev');
            }}
            tabIndex={0}
            aria-label="Featured destinations carousel"
            className="flex items-stretch gap-5 md:gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar px-4 sm:px-6 lg:px-10 pb-2 focus-visible:outline-none"
            style={{ touchAction: 'pan-x pan-y' }}
          >
            {FEATURED_CAROUSEL_ITEMS.map((item, idx) => {
              const isSaved = savedDestinationIds.includes(item.saveId);
              const sizeClasses =
                item.layout === 'wide'
                  ? 'w-[86vw] sm:w-[480px] lg:w-[560px] h-[420px] sm:h-[460px]'
                  : item.layout === 'landscape'
                    ? 'w-[82vw] sm:w-[390px] lg:w-[430px] h-[420px] sm:h-[460px]'
                    : 'w-[76vw] sm:w-[320px] lg:w-[350px] h-[420px] sm:h-[460px]';

              return (
                <article
                  key={item.id}
                  className={`group relative snap-start shrink-0 rounded-2xl overflow-hidden bg-muted shadow-md cursor-pointer ${sizeClasses}`}
                  onClick={() =>
                    item.isSampleRoute
                      ? onOpenSampleItinerary()
                      : onStartPlanning({
                          destination: `${item.name}, ${item.location}`,
                          coverImage: item.image,
                        })
                  }
                >
                  <SafeImage
                    src={item.image}
                    alt={item.imageAlt}
                    fallbackLabel={item.name}
                    fallbackSrc={heroFjordImg}
                    loading={idx < 3 ? 'eager' : 'lazy'}
                    className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                  />

                  {/* Delicate bottom readability veil */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/90 via-[#080D0B]/25 to-transparent pointer-events-none" />

                  {/* Top Bookmark Affordance */}
                  <button
                    type="button"
                    aria-label={`Save ${item.name}`}
                    aria-pressed={isSaved}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSaveDestination(item.saveId);
                    }}
                    className={`absolute top-4 right-4 z-10 w-10 h-10 rounded-full backdrop-blur-md border flex items-center justify-center transition-all duration-200 hover:scale-105 cursor-pointer ${
                      isSaved
                        ? 'bg-pure-white text-deep-charcoal border-pure-white'
                        : 'bg-[#080D0B]/45 text-pure-white border-pure-white/25 hover:bg-[#080D0B]/70'
                    }`}
                  >
                    <span
                      className="material-symbols-outlined text-[19px]"
                      aria-hidden="true"
                      style={{ fontVariationSettings: isSaved ? "'FILL' 1" : "'FILL' 0" }}
                    >
                      bookmark
                    </span>
                  </button>

                  {/* Bottom Editorial Caption Overlay */}
                  <div className="absolute inset-x-0 bottom-0 p-6 md:p-7 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 text-pure-white/80 font-label text-label-sm uppercase tracking-[0.14em]">
                      <span>{item.location}</span>
                      <span className="font-mono tabular-nums text-pure-white/90">
                        {item.days}d · {item.budgetFormatted}
                      </span>
                    </div>

                    <div className="flex items-end justify-between gap-4">
                      <h3 className="font-display text-[28px] leading-[32px] md:text-[32px] md:leading-[36px] text-pure-white">
                        {item.name}
                      </h3>
                      <span
                        className="w-9 h-9 rounded-full bg-pure-white/15 border border-pure-white/25 text-pure-white flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-pure-white group-hover:text-deep-charcoal"
                        aria-hidden="true"
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          north_east
                        </span>
                      </span>
                    </div>

                    <p className="font-body text-body-sm text-pure-white/82 line-clamp-2 text-pretty max-w-md">
                      {item.tagline}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </RevealBlock>

      {/* =====================================================================
          3A. DISCOVER EXTRAORDINARY PLACES — Asymmetric Magazine Spread & Filter Grid
         ===================================================================== */}
      <RevealBlock>
        <section
          id="discover"
          className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-16 md:py-24 border-t border-hairline/70"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 md:mb-12">
            <div className="flex flex-col gap-3 max-w-xl">
              <span className="font-label text-label-sm uppercase tracking-[0.18em] text-accent">
                Editorial Atlas
              </span>
              <h2 className="font-display text-[32px] leading-[38px] md:text-[44px] md:leading-[48px] tracking-[-0.025em] text-ink text-balance">
                Discover extraordinary places
              </h2>
              <p className="font-body text-body-lg text-ink-secondary text-pretty">
                Routes organized by terrain, architecture, and season—with illustrative per-person estimates excluding airfare.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <SegmentedControl
                ariaLabel="Filter destinations by category"
                value={activeCategory}
                onChange={setActiveCategory}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'mountains', label: 'Mountains' },
                  { value: 'culture', label: 'Culture' },
                  { value: 'beaches', label: 'Beaches' },
                ]}
              />
              <button
                type="button"
                onClick={() => onOpenDiscoverWithFilter('all')}
                className="group/all inline-flex items-center gap-1.5 font-label text-label-lg text-accent hover:text-accent-hover cursor-pointer whitespace-nowrap"
              >
                <span>Full directory</span>
                <span
                  className="material-symbols-outlined text-[18px] transition-transform duration-150 group-hover/all:translate-x-0.5"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </button>
            </div>
          </div>

          {/* Asymmetric Editorial Diptych (Mountains + Heritage) */}
          <div id="collections" className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 mb-14">
            <a
              href="#discover"
              onClick={(e) => {
                e.preventDefault();
                onOpenDiscoverWithFilter('mountains');
              }}
              className="lg:col-span-7 group relative rounded-2xl overflow-hidden bg-muted min-h-[380px] md:min-h-[440px] flex items-end shadow-sm"
            >
              <SafeImage
                src={TRIPORA_IMAGES.munnar}
                alt="Sculpted emerald tea ridges in Munnar, Kerala"
                fallbackLabel="Misty Highland Estates"
                fallbackSrc={heroFjordImg}
                className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/88 via-[#080D0B]/25 to-transparent" />
              <div className="relative z-10 p-7 md:p-10 flex flex-col gap-3 max-w-lg">
                <span className="font-label text-label-sm uppercase tracking-[0.16em] text-soft-sage">
                  Collection · 8 Highland Destinations
                </span>
                <h3 className="font-display text-[30px] leading-[34px] md:text-[36px] md:leading-[40px] text-pure-white">
                  Misty Highland Estates
                </h3>
                <p className="font-body text-body-md text-pure-white/85 text-pretty">
                  Tea-carpeted valleys in Munnar, shaded coffee bungalows in Coorg, and crisp mountain passes across the Alps.
                </p>
                <span className="inline-flex items-center gap-1.5 font-label text-label-md text-pure-white pt-1 group-hover:underline">
                  <span>Explore highlands</span>
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    north_east
                  </span>
                </span>
              </div>
            </a>

            <a
              href="#discover"
              onClick={(e) => {
                e.preventDefault();
                onOpenDiscoverWithFilter('culture');
              }}
              className="lg:col-span-5 group relative rounded-2xl overflow-hidden bg-muted min-h-[380px] md:min-h-[440px] flex items-end shadow-sm"
            >
              <SafeImage
                src={TRIPORA_IMAGES.jaipur}
                alt="Carved sandstone facade of Hawa Mahal in Jaipur, Rajasthan"
                fallbackLabel="Architecture & Living Craft"
                fallbackSrc={ctaSanctuaryImg}
                className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/88 via-[#080D0B]/30 to-transparent" />
              <div className="relative z-10 p-7 md:p-10 flex flex-col gap-3">
                <span className="font-label text-label-sm uppercase tracking-[0.16em] text-soft-sage">
                  Collection · 11 Heritage Cities
                </span>
                <h3 className="font-display text-[28px] leading-[32px] md:text-[32px] md:leading-[38px] text-pure-white">
                  Architecture &amp; Living Craft
                </h3>
                <p className="font-body text-body-md text-pure-white/85 text-pretty">
                  Sandstone stepwells in Rajasthan, wooden machiya lanes in Kyoto, and centuries-old workshops.
                </p>
                <span className="inline-flex items-center gap-1.5 font-label text-label-md text-pure-white pt-1 group-hover:underline">
                  <span>Explore heritage routes</span>
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    north_east
                  </span>
                </span>
              </div>
            </a>
          </div>

          {/* Open Editorial Destination Grid — Airy Image-First Layout */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
            {filteredDestinations.map((dest) => {
              const isSaved = savedDestinationIds.includes(dest.id);
              return (
                <article key={dest.id} className="group flex flex-col gap-4">
                  <div
                    onClick={() =>
                      dest.id === 'coorg'
                        ? onOpenSampleItinerary()
                        : onStartPlanning({ destination: dest.name, coverImage: dest.image })
                    }
                    className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-muted cursor-pointer shadow-xs"
                  >
                    <SafeImage
                      src={dest.image}
                      alt={dest.imageAlt}
                      fallbackLabel={dest.name}
                      fallbackSrc={heroFjordImg}
                      className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/40 via-transparent to-transparent opacity-60 pointer-events-none" />
                    <button
                      type="button"
                      aria-label={`Save ${dest.name}`}
                      aria-pressed={isSaved}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSaveDestination(dest.id);
                      }}
                      className={`absolute top-3.5 right-3.5 w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center transition-all duration-200 hover:scale-105 cursor-pointer ${
                        isSaved
                          ? 'bg-pure-white text-deep-charcoal border-pure-white'
                          : 'bg-[#080D0B]/45 text-pure-white border-pure-white/25 hover:bg-[#080D0B]/70'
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

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-display text-[22px] leading-[28px] text-ink group-hover:text-accent transition-colors">
                        {dest.name}
                      </h3>
                      <span className="font-mono text-mono-md text-accent tabular-nums shrink-0">
                        {dest.budgetFormatted}
                      </span>
                    </div>

                    <p className="font-body text-body-sm text-ink-secondary text-pretty line-clamp-2">
                      {dest.description}
                    </p>

                    <div className="pt-2 flex items-center justify-between border-t border-hairline/70 mt-1">
                      <span className="font-label text-label-sm uppercase tracking-wider text-ink-muted tabular-nums">
                        {dest.days} days · {dest.countryOrState}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          dest.id === 'coorg'
                            ? onOpenSampleItinerary()
                            : onStartPlanning({ destination: dest.name, coverImage: dest.image })
                        }
                        className="inline-flex items-center gap-1 font-label text-label-md font-semibold text-accent hover:text-accent-hover cursor-pointer"
                      >
                        <span>{dest.id === 'coorg' ? 'View 3-day route' : 'Plan route'}</span>
                        <span
                          className="material-symbols-outlined text-[16px] transition-transform duration-150 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        >
                          arrow_forward
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </RevealBlock>

      {/* =====================================================================
          3B. YOUR NEXT JOURNEY STARTS HERE — AI Planner Split & Live Preview
         ===================================================================== */}
      <RevealBlock>
        <section
          id="planner-showcase"
          className="bg-subtle/75 border-y border-hairline py-20 md:py-28 transition-colors duration-200"
        >
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col gap-14">
            {/* Editorial Photography + AI Narrative */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-6 relative">
                <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-muted shadow-lg">
                  <SafeImage
                    src={promoDeskImg}
                    alt="Sunlit estate veranda overlooking misty hills with travel journal, espresso, and analog camera"
                    fallbackLabel="AI Trip Planner"
                    fallbackSrc={heroFjordImg}
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="hidden sm:flex items-center gap-3 absolute -bottom-5 left-6 right-auto bg-surface/95 backdrop-blur-xl border border-hairline rounded-xl px-4 py-3 shadow-md">
                  <span className="material-symbols-outlined text-[20px] text-accent" aria-hidden="true">
                    auto_awesome
                  </span>
                  <div className="flex flex-col">
                    <span className="font-label text-label-md font-semibold text-ink">
                      Single-prompt itinerary synthesis
                    </span>
                    <span className="font-body text-[12px] text-ink-secondary">
                      Day-by-day pacing with stays, transit &amp; dining clarity
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col gap-6 lg:pl-4">
                <span className="font-label text-label-sm uppercase tracking-[0.18em] text-accent">
                  AI Trip Planner
                </span>
                <h2 className="font-display text-[34px] leading-[40px] md:text-[46px] md:leading-[52px] tracking-[-0.025em] text-ink text-balance">
                  Your next journey starts here
                </h2>
                <p className="font-body text-body-lg text-ink-secondary text-pretty max-w-xl">
                  Share where you’re departing from, how many days you have, and your pace—Tripora composes a serene, geographically logical itinerary with transparent cost estimates in seconds.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => onNavigate('planner')}
                    rightIcon={
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    }
                  >
                    Open AI Planner
                  </Button>
                  <button
                    type="button"
                    onClick={onOpenSampleItinerary}
                    className="font-label text-label-lg text-ink hover:text-accent transition-colors underline underline-offset-4 cursor-pointer"
                  >
                    Inspect full Coorg sample
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Live 3-Day Sample Workspace */}
            <div className="bg-surface border border-hairline rounded-2xl p-6 sm:p-8 lg:p-10 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-4 flex flex-col gap-6">
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm uppercase tracking-[0.14em] text-accent">
                    Interactive Sample
                  </span>
                  <h3 className="font-display text-[26px] leading-[32px] text-ink">
                    Coorg Coffee &amp; Misty Hills
                  </h3>
                  <p className="font-body text-body-sm text-ink-secondary">
                    From Bengaluru · 3 Days · 2 Travelers · Comfort
                  </p>
                </div>

                {/* Vertical Day Switcher */}
                <div
                  className="flex flex-row lg:flex-col gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0"
                  role="tablist"
                  aria-label="Sample itinerary days"
                >
                  {SAMPLE_DAYS.map((tab) => {
                    const active = activeSampleDay === tab.day;
                    return (
                      <button
                        key={tab.day}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveSampleDay(tab.day)}
                        className={`text-left rounded-xl px-4 py-3 font-label text-label-md transition-all duration-150 cursor-pointer border whitespace-nowrap lg:whitespace-normal shrink-0 ${
                          active
                            ? 'bg-accent text-accent-ink border-accent shadow-xs'
                            : 'bg-subtle/70 text-ink-secondary border-hairline hover:text-ink hover:bg-muted'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Proportional Budget Breakdown */}
                <div className="pt-4 border-t border-hairline flex flex-col gap-3">
                  <div className="flex items-baseline justify-between">
                    <span className="font-label text-label-sm uppercase tracking-wider text-ink-muted">
                      Illustrative Total
                    </span>
                    <span className="font-mono text-title-lg font-semibold text-accent tabular-nums">
                      ₹34,500
                    </span>
                  </div>
                  <div
                    className="w-full h-2 rounded-full bg-subtle overflow-hidden flex gap-0.5"
                    aria-hidden="true"
                  >
                    <div className="h-full bg-accent w-[49%] rounded-l-full" />
                    <div className="h-full bg-brass w-[21%]" />
                    <div className="h-full bg-border-strong w-[19%]" />
                    <div className="h-full bg-muted w-[11%] rounded-r-full" />
                  </div>
                  <div className="grid grid-cols-2 gap-y-2 gap-x-4 pt-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-ink-secondary">Stays (49%)</span>
                      <span className="font-mono text-ink tabular-nums">₹16,800</span>
                    </div>
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-ink-secondary">Transit (21%)</span>
                      <span className="font-mono text-ink tabular-nums">₹7,200</span>
                    </div>
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-ink-secondary">Dining (19%)</span>
                      <span className="font-mono text-ink tabular-nums">₹6,500</span>
                    </div>
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-ink-secondary">Experiences</span>
                      <span className="font-mono text-ink tabular-nums">₹4,000</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Active Day Timeline */}
              <div
                key={activeSampleDay}
                className="lg:col-span-8 animate-tripora-fade-up flex flex-col divide-y divide-hairline"
              >
                {currentSampleDay.stops.map((stop) => (
                  <div
                    key={stop.title}
                    className="py-5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="flex flex-col gap-1.5">
                      <span className="font-mono text-[12px] font-medium text-accent tabular-nums">
                        {stop.periodTime}
                      </span>
                      <h4 className="font-title text-[17px] font-semibold text-ink">
                        {stop.title}
                      </h4>
                      <p className="font-body text-body-md text-ink-secondary text-pretty max-w-2xl">
                        {stop.description}
                      </p>
                    </div>
                    <span className="font-mono text-mono-md text-ink-muted shrink-0 tabular-nums sm:pt-1">
                      {stop.duration}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </RevealBlock>

      {/* =====================================================================
          3C. EXPLORE NEARBY — Scenic Road-Trip Discovery Showcase
         ===================================================================== */}
      <RevealBlock>
        <section className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-20 md:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-5 flex flex-col gap-6 order-2 lg:order-1">
              <span className="font-label text-label-sm uppercase tracking-[0.18em] text-accent">
                Tripora Explore
              </span>
              <h2 className="font-display text-[32px] leading-[38px] md:text-[44px] md:leading-[48px] tracking-[-0.025em] text-ink text-balance">
                Your next adventure is closer than you think.
              </h2>
              <p className="font-body text-body-lg text-ink-secondary text-pretty">
                Discover rewarding one-day and weekend road trips from your doorstep—computed with real road drive times, Google Places opening hours, and an interactive fuel &amp; toll calculator.
              </p>

              <ul className="flex flex-col divide-y divide-hairline border-y border-hairline">
                <li className="py-3.5 flex items-center justify-between gap-4">
                  <span className="font-body text-body-md text-ink">
                    Road distance &amp; sunset return warnings
                  </span>
                  <span className="font-mono text-[12px] text-accent shrink-0">Routes API</span>
                </li>
                <li className="py-3.5 flex items-center justify-between gap-4">
                  <span className="font-body text-body-md text-ink">
                    Verified spots &amp; detour stop additions
                  </span>
                  <span className="font-mono text-[12px] text-accent shrink-0">Places API</span>
                </li>
                <li className="py-3.5 flex items-center justify-between gap-4">
                  <span className="font-body text-body-md text-ink">
                    Live Petrol, Diesel, CNG &amp; EV trip budget
                  </span>
                  <span className="font-mono text-[12px] text-accent shrink-0">Calculator</span>
                </li>
              </ul>

              <div className="pt-1">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => onNavigate('explore')}
                  rightIcon={
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      explore
                    </span>
                  }
                >
                  Explore nearby trips
                </Button>
              </div>
            </div>

            <div className="lg:col-span-7 order-1 lg:order-2 relative group">
              <div className="aspect-[16/10] rounded-2xl overflow-hidden bg-muted shadow-lg">
                <SafeImage
                  src={exploreHighwayImg}
                  alt="Scenic coastal mountain highway overlooking turquoise sea at golden hour"
                  fallbackLabel="Tripora Explore"
                  fallbackSrc={heroFjordImg}
                  className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/70 via-transparent to-transparent pointer-events-none" />
              </div>

              <div className="absolute bottom-5 left-5 right-5 sm:right-auto bg-surface/92 dark:bg-[#111A16]/90 backdrop-blur-xl border border-hairline rounded-xl px-4 py-3 shadow-md flex items-center gap-3.5">
                <span className="material-symbols-outlined text-[20px] text-accent shrink-0" aria-hidden="true">
                  route
                </span>
                <div className="flex flex-col">
                  <span className="font-label text-label-md font-semibold text-ink">
                    One-day &amp; 2-to-7 day getaways
                  </span>
                  <span className="font-mono text-[12px] text-ink-secondary tabular-nums">
                    Real drive matrices · Interactive map · Stop reordering
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </RevealBlock>

      {/* =====================================================================
          3D. TRAVEL EXPERIENCES — 7 Portrait Category Tiles
         ===================================================================== */}
      <RevealBlock>
        <section className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-14 md:py-20 border-t border-hairline/70">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="flex flex-col gap-2">
              <span className="font-label text-label-sm uppercase tracking-[0.18em] text-accent">
                Travel Experiences
              </span>
              <h2 className="font-display text-[30px] leading-[36px] md:text-[40px] md:leading-[44px] tracking-[-0.025em] text-ink">
                Choose a journey by landscape &amp; mood
              </h2>
            </div>
            <p className="font-body text-body-md text-ink-secondary max-w-md">
              Select any experience to explore curated destinations tuned to that terrain.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3.5 md:gap-4">
            {EXPERIENCE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onOpenDiscoverWithFilter(cat.filterKey)}
                className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-muted text-left shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              >
                <SafeImage
                  src={cat.image}
                  alt={cat.alt}
                  fallbackLabel={cat.label}
                  fallbackSrc={heroFjordImg}
                  className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.07]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/88 via-[#080D0B]/18 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 flex flex-col gap-0.5">
                  <span className="font-display text-[20px] leading-[24px] text-pure-white flex items-center justify-between gap-1">
                    <span>{cat.label}</span>
                    <span
                      className="material-symbols-outlined text-[16px] opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </span>
                  <span className="font-body text-[12px] text-pure-white/80">
                    {cat.subtitle}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </RevealBlock>

      {/* =====================================================================
          3E. WHY TRIPORA + TRAVELER PERSPECTIVES — Editorial Philosophy
         ===================================================================== */}
      <RevealBlock>
        <section
          id="how-it-works"
          className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-20 md:py-28 border-t border-hairline/70"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-4 lg:sticky lg:top-28 flex flex-col gap-4">
              <span className="font-label text-label-sm uppercase tracking-[0.18em] text-accent">
                Why Tripora
              </span>
              <h2 className="font-display text-[32px] leading-[38px] md:text-[42px] md:leading-[46px] tracking-[-0.025em] text-ink text-balance">
                Thoughtful planning, without the spreadsheet fatigue
              </h2>
              <p className="font-body text-body-md text-ink-secondary text-pretty">
                Built to bridge editorial discovery with real-world route geometry and clear financial foresight.
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-10">
              {[
                {
                  num: '01',
                  title: 'Calm AI pacing',
                  body: 'Morning, afternoon, and evening stops arranged geographically around your energy—so you experience places instead of rushing between pin drops.',
                },
                {
                  num: '02',
                  title: 'Real route & place discovery',
                  body: 'Nearby escapes combine Gemini curation with Google Routes drive durations and Places opening-hour checks before you set out.',
                },
                {
                  num: '03',
                  title: 'Transparent illustrative budgets',
                  body: 'Understand stays, transit, fuel, tolls, dining, and activity estimates upfront—and tweak line items with live ceiling feedback.',
                },
                {
                  num: '04',
                  title: 'Tailored to your rhythm',
                  body: 'Switch effortlessly between solo slow travel, family road trips, and boutique comfort, with inline editing and local trip saving.',
                },
              ].map((pillar) => (
                <div
                  key={pillar.num}
                  className="flex flex-col gap-3 pt-6 border-t border-hairline"
                >
                  <span className="font-mono text-mono-md text-accent tabular-nums">
                    {pillar.num}
                  </span>
                  <h3 className="font-headline text-headline-sm font-semibold text-ink">
                    {pillar.title}
                  </h3>
                  <p className="font-body text-body-md text-ink-secondary text-pretty">
                    {pillar.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Adjacent Editorial Traveler Voices */}
          <div className="mt-20 pt-14 border-t border-hairline grid grid-cols-1 md:grid-cols-3 gap-10">
            {[
              {
                quote:
                  '“Our Coorg trip felt effortless. Instead of rushing through twelve viewpoints, Tripora gave us three quiet mornings and exact drive times.”',
                author: 'Ananya Rao',
                meta: 'Bengaluru · 3-day Coorg journey',
              },
              {
                quote:
                  '“Seeing our Kyoto budget broken down clearly before we even booked stays saved us hours of guesswork across currency tabs.”',
                author: 'Marcus Lindqvist',
                meta: 'Stockholm · 5-day Kyoto journey',
              },
              {
                quote:
                  '“It reads like a quiet travel magazine rather than a noisy booking site. Every recommendation in South Goa felt genuinely considered.”',
                author: 'Meera & Kabir Sethi',
                meta: 'Mumbai · 4-day Goa journey',
              },
            ].map((item) => (
              <blockquote key={item.author} className="flex flex-col justify-between gap-6">
                <p className="font-display italic text-[19px] leading-[29px] text-ink text-pretty">
                  {item.quote}
                </p>
                <footer className="pt-4 border-t border-hairline/70">
                  <p className="font-title text-title-md font-semibold text-ink">
                    {item.author}
                  </p>
                  <p className="font-body text-body-sm text-ink-muted">{item.meta}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      </RevealBlock>

      {/* =====================================================================
          3F. FINAL CTA — Atmospheric Twilight Closing Stage
         ===================================================================== */}
      <RevealBlock>
        <section className="max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-10 pb-16 md:pb-24">
          <div className="relative rounded-[24px] md:rounded-[32px] overflow-hidden bg-deep-charcoal shadow-lg min-h-[420px] md:min-h-[480px] flex items-center justify-center text-center">
            <SafeImage
              src={ctaSanctuaryImg}
              alt="Luxury mountain sanctuary terrace overlooking misty valley at dusk"
              fallbackLabel="Tripora Sanctuary"
              fallbackSrc={heroFjordImg}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-[#080D0B]/62" />

            <div className="relative z-10 px-6 py-14 max-w-2xl flex flex-col items-center gap-5">
              <span className="font-label text-label-sm uppercase tracking-[0.2em] text-soft-sage">
                Begin Your Next Chapter
              </span>
              <h2 className="font-display text-[34px] leading-[40px] sm:text-[46px] sm:leading-[52px] tracking-[-0.025em] text-pure-white text-balance">
                Ready when you are. Let’s shape your next journey.
              </h2>
              <p className="font-body text-body-lg text-pure-white/85 text-pretty max-w-lg">
                Generate a complete itinerary tailored to your dates, or uncover nearby weekend escapes within hours of home.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Button
                  variant="inverted"
                  size="lg"
                  onClick={() => onNavigate('planner')}
                  className="px-7"
                  rightIcon={
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  }
                >
                  Plan your journey
                </Button>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-pure-white/14 hover:bg-pure-white/24 backdrop-blur-md border border-pure-white/30 text-pure-white px-6 min-h-[46px] font-label text-label-lg transition-all duration-200 cursor-pointer"
                >
                  <span>Explore nearby trips</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </RevealBlock>
    </div>
  );
}
