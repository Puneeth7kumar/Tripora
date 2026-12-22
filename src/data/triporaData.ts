import type { DestinationItem, TripItinerary } from '../types/tripora';
import amalfiImg from '../assets/images/destinations/amalfi.jpg';
import baliImg from '../assets/images/destinations/bali.jpg';
import coorgEstateImg from '../assets/images/destinations/coorg-estate.jpg';
import coorgFallsImg from '../assets/images/destinations/coorg-falls.jpg';
import coorgImg from '../assets/images/destinations/coorg.jpg';
import goaImg from '../assets/images/destinations/goa.jpg';
import jaipurImg from '../assets/images/destinations/jaipur.jpg';
import kyotoImg from '../assets/images/destinations/kyoto.jpg';
import ladakhImg from '../assets/images/destinations/ladakh.jpg';
import munnarImg from '../assets/images/destinations/munnar.jpg';
import switzerlandImg from '../assets/images/destinations/switzerland.jpg';
import udaipurImg from '../assets/images/destinations/udaipur.jpg';

export const TRIPORA_IMAGES = {
  heroSwitzerland: switzerlandImg,
  munnar: munnarImg,
  coorg: coorgImg,
  kyoto: kyotoImg,
  bali: baliImg,
  jaipur: jaipurImg,
  goa: goaImg,
  udaipur: udaipurImg,
  ladakh: ladakhImg,
  amalfi: amalfiImg,
  coorgEstateStay: coorgEstateImg,
  coorgFalls: coorgFallsImg,
};

export const LANDING_POPULAR_DESTINATIONS: DestinationItem[] = [
  {
    id: 'coorg',
    name: 'Coorg, Karnataka',
    countryOrState: 'India',
    region: 'india',
    categories: ['mountains', 'nature'],
    primaryCategory: 'mountains',
    days: 3,
    budgetFormatted: 'Est. ₹34,500',
    currency: 'INR',
    budgetNumeric: 34500,
    description: 'Misty coffee estates, shaded forest trails, and slow Kodava dining.',
    image: TRIPORA_IMAGES.coorg,
    imageAlt: 'Misty coffee plantations in Coorg, Karnataka',
  },
  {
    id: 'kyoto',
    name: 'Kyoto, Japan',
    countryOrState: 'Japan',
    region: 'international',
    categories: ['culture', 'luxury'],
    primaryCategory: 'culture',
    days: 5,
    budgetFormatted: 'Est. $1,850',
    currency: 'USD',
    budgetNumeric: 1850,
    description: 'Dawn temple sanctuaries, cedar ryokans, and seasonal kaiseki kitchens.',
    image: TRIPORA_IMAGES.kyoto,
    imageAlt: 'Quiet wooden street and moss garden in Kyoto, Japan',
    trending: true,
  },
  {
    id: 'munnar',
    name: 'Munnar, Kerala',
    countryOrState: 'India',
    region: 'india',
    categories: ['mountains', 'nature'],
    primaryCategory: 'mountains',
    days: 3,
    budgetFormatted: 'Est. ₹28,000',
    currency: 'INR',
    budgetNumeric: 28000,
    description: 'Sculpted tea ridges, cool mountain air, and serene shola forest drives.',
    image: TRIPORA_IMAGES.munnar,
    imageAlt: 'Rolling emerald tea plantations in Munnar, Kerala',
  },
  {
    id: 'bali',
    name: 'Bali, Indonesia',
    countryOrState: 'Indonesia',
    region: 'international',
    categories: ['beaches', 'nature'],
    primaryCategory: 'beaches',
    days: 5,
    budgetFormatted: 'Est. $1,120',
    currency: 'USD',
    budgetNumeric: 1120,
    description: 'Ubud jungle pavilions, quiet Uluwatu cliffs, and restorative wellness rituals.',
    image: TRIPORA_IMAGES.bali,
    imageAlt: 'Clifftop temple overlooking turquoise ocean waves in Uluwatu, Bali',
  },
  {
    id: 'jaipur',
    name: 'Jaipur, Rajasthan',
    countryOrState: 'India',
    region: 'india',
    categories: ['culture', 'luxury'],
    primaryCategory: 'culture',
    days: 4,
    budgetFormatted: 'Est. ₹42,000',
    currency: 'INR',
    budgetNumeric: 42000,
    description: 'Restored heritage havelis, block-print ateliers, and golden-hour stepwells.',
    image: TRIPORA_IMAGES.jaipur,
    imageAlt: 'Sandstone courtyard and carved arches in Jaipur, Rajasthan',
  },
  {
    id: 'goa',
    name: 'Goa, India',
    countryOrState: 'India',
    region: 'india',
    categories: ['beaches', 'luxury'],
    primaryCategory: 'beaches',
    days: 4,
    budgetFormatted: 'Est. ₹36,000',
    currency: 'INR',
    budgetNumeric: 36000,
    description: 'Quiet South Goa coves, Portuguese-era bakeries, and sunset backwater sails.',
    image: TRIPORA_IMAGES.goa,
    imageAlt: 'Quiet palm-fringed beach in South Goa at sunset',
  },
];

export const DISCOVER_TRENDING_DESTINATIONS: DestinationItem[] = [
  {
    id: 'kyoto-trending',
    name: 'Kyoto, Japan',
    countryOrState: 'Japan',
    region: 'international',
    categories: ['culture', 'luxury'],
    primaryCategory: 'culture',
    days: 5,
    budgetFormatted: 'Est. $1,850',
    currency: 'USD',
    budgetNumeric: 1850,
    description: 'Dawn temple sanctuaries, cedar ryokans, and seasonal kaiseki kitchens.',
    image: TRIPORA_IMAGES.kyoto,
    imageAlt: 'Quiet wooden street in Kyoto, Japan',
  },
  {
    id: 'udaipur-trending',
    name: 'Udaipur, Rajasthan',
    countryOrState: 'India',
    region: 'india',
    categories: ['culture', 'luxury'],
    primaryCategory: 'culture',
    days: 3,
    budgetFormatted: 'Est. ₹48,000',
    currency: 'INR',
    budgetNumeric: 48000,
    description: 'Lakeside marble palaces, quiet Aravalli viewpoints, and heritage courtyards.',
    image: TRIPORA_IMAGES.udaipur,
    imageAlt: 'White marble lake palace in Udaipur at twilight',
  },
  {
    id: 'switzerland-trending',
    name: 'Switzerland',
    countryOrState: 'Switzerland',
    region: 'international',
    categories: ['mountains', 'nature', 'luxury'],
    primaryCategory: 'mountains',
    days: 6,
    budgetFormatted: 'Est. $2,650',
    currency: 'USD',
    budgetNumeric: 2650,
    description: 'Scenic glacier rail journeys, alpine lakes, and timber mountain chalets.',
    image: TRIPORA_IMAGES.heroSwitzerland,
    imageAlt: 'Swiss alpine valley and calm mirror lake',
  },
];

export const DISCOVER_INDIAN_DESTINATIONS: DestinationItem[] = [
  {
    id: 'coorg-in',
    name: 'Coorg, Karnataka',
    countryOrState: 'India',
    region: 'india',
    categories: ['mountains', 'nature'],
    primaryCategory: 'mountains',
    days: 3,
    budgetFormatted: 'Est. ₹34,500',
    currency: 'INR',
    budgetNumeric: 34500,
    description: 'Misty coffee estates, shaded forest trails, and slow Kodava dining.',
    image: TRIPORA_IMAGES.coorg,
    imageAlt: 'Coffee plantations in Coorg, Karnataka',
  },
  {
    id: 'munnar-in',
    name: 'Munnar, Kerala',
    countryOrState: 'India',
    region: 'india',
    categories: ['mountains', 'nature'],
    primaryCategory: 'mountains',
    days: 3,
    budgetFormatted: 'Est. ₹28,000',
    currency: 'INR',
    budgetNumeric: 28000,
    description: 'Sculpted tea ridges, cool mountain air, and serene shola forest drives.',
    image: TRIPORA_IMAGES.munnar,
    imageAlt: 'Tea plantations in Munnar, Kerala',
  },
  {
    id: 'jaipur-in',
    name: 'Jaipur, Rajasthan',
    countryOrState: 'India',
    region: 'india',
    categories: ['culture', 'luxury'],
    primaryCategory: 'culture',
    days: 4,
    budgetFormatted: 'Est. ₹42,000',
    currency: 'INR',
    budgetNumeric: 42000,
    description: 'Restored heritage havelis, block-print ateliers, and golden-hour stepwells.',
    image: TRIPORA_IMAGES.jaipur,
    imageAlt: 'Sandstone courtyard in Jaipur, Rajasthan',
  },
  {
    id: 'goa-in',
    name: 'Goa, India',
    countryOrState: 'India',
    region: 'india',
    categories: ['beaches', 'luxury'],
    primaryCategory: 'beaches',
    days: 4,
    budgetFormatted: 'Est. ₹36,000',
    currency: 'INR',
    budgetNumeric: 36000,
    description: 'Quiet South Goa coves, Portuguese-era bakeries, and sunset backwater sails.',
    image: TRIPORA_IMAGES.goa,
    imageAlt: 'Calm beach in South Goa at sunset',
  },
  {
    id: 'ladakh-in',
    name: 'Leh Ladakh, India',
    countryOrState: 'India',
    region: 'india',
    categories: ['adventure', 'mountains', 'nature'],
    primaryCategory: 'adventure',
    days: 6,
    budgetFormatted: 'Est. ₹54,000',
    currency: 'INR',
    budgetNumeric: 54000,
    description: 'High-altitude passes, Pangong lake shores, and ancient cliffside monasteries.',
    image: TRIPORA_IMAGES.ladakh,
    imageAlt: 'High-altitude Himalayan valley and turquoise lake in Ladakh',
  },
  {
    id: 'udaipur-in',
    name: 'Udaipur, Rajasthan',
    countryOrState: 'India',
    region: 'india',
    categories: ['culture', 'luxury'],
    primaryCategory: 'culture',
    days: 3,
    budgetFormatted: 'Est. ₹48,000',
    currency: 'INR',
    budgetNumeric: 48000,
    description: 'Twilight boat rides on Lake Pichola and serene heritage courtyard stays.',
    image: TRIPORA_IMAGES.udaipur,
    imageAlt: 'Lake Pichola in Udaipur, Rajasthan',
  },
];

export const DISCOVER_INTERNATIONAL_DESTINATIONS: DestinationItem[] = [
  {
    id: 'bali-intl',
    name: 'Bali, Indonesia',
    countryOrState: 'Indonesia',
    region: 'international',
    categories: ['beaches', 'nature'],
    primaryCategory: 'beaches',
    days: 5,
    budgetFormatted: 'Est. $1,120',
    currency: 'USD',
    budgetNumeric: 1120,
    description: 'Ubud jungle pavilions, quiet Uluwatu cliffs, and restorative wellness rituals.',
    image: TRIPORA_IMAGES.bali,
    imageAlt: 'Terraced rice paddies in Ubud, Bali',
  },
  {
    id: 'amalfi-intl',
    name: 'Amalfi Coast, Italy',
    countryOrState: 'Italy',
    region: 'international',
    categories: ['beaches', 'luxury'],
    primaryCategory: 'beaches',
    days: 5,
    budgetFormatted: 'Est. $2,350',
    currency: 'USD',
    budgetNumeric: 2350,
    description: 'Ravello cliffside gardens, quiet ferry crossings, and coastal trattorias.',
    image: TRIPORA_IMAGES.amalfi,
    imageAlt: 'Sunlit cliffs and lemon groves on the Amalfi Coast, Italy',
  },
  {
    id: 'kyoto-intl',
    name: 'Kyoto, Japan',
    countryOrState: 'Japan',
    region: 'international',
    categories: ['culture', 'luxury'],
    primaryCategory: 'culture',
    days: 5,
    budgetFormatted: 'Est. $1,850',
    currency: 'USD',
    budgetNumeric: 1850,
    description: 'Quiet cedar streets, Arashiyama dawn walks, and private tea houses.',
    image: TRIPORA_IMAGES.kyoto,
    imageAlt: 'Kyoto autumn temple path',
  },
];

export const QUICK_PICK_DESTINATIONS = [
  { label: 'Coorg', fullName: 'Coorg, Karnataka', image: TRIPORA_IMAGES.coorg },
  { label: 'Kyoto', fullName: 'Kyoto, Japan', image: TRIPORA_IMAGES.kyoto },
  { label: 'Munnar', fullName: 'Munnar, Kerala', image: TRIPORA_IMAGES.munnar },
  { label: 'Jaipur', fullName: 'Jaipur, Rajasthan', image: TRIPORA_IMAGES.jaipur },
  { label: 'Bali', fullName: 'Bali, Indonesia', image: TRIPORA_IMAGES.bali },
  { label: 'Switzerland', fullName: 'Switzerland', image: TRIPORA_IMAGES.heroSwitzerland },
];

export const DEFAULT_COORG_ITINERARY: TripItinerary = {
  id: 'coorg-default-3day',
  title: 'Coorg Coffee & Misty Hills',
  subtitleRegion: 'Curated Journey · Karnataka, India',
  destination: 'Coorg, Karnataka',
  origin: 'Bengaluru, India',
  departDate: '2027-01-14',
  returnDate: '2027-01-17',
  distanceLabel: 'From Bengaluru (265 km)',
  dateRangeLabel: '14–17 Jan 2027',
  daysCount: 3,
  travelers: 2,
  totalBudget: 34500,
  style: 'Comfort',
  interests: ['Nature', 'Food', 'Relaxation'],
  transportPreference: 'Private car / SUV',
  accommodationPreference: 'Heritage estate / Boutique stay',
  coverImage: TRIPORA_IMAGES.coorg,
  coverAlt: 'Misty coffee plantations and rolling hills in Coorg, Karnataka',
  waypoints: ['Madikeri', 'Mandalpatti', 'Dubare', 'Bylakuppe'],
  localDistanceLabel: '~145 km local',
  budget: {
    totalLabel: '₹34,500',
    staysLabel: '₹16,800',
    staysPct: 49,
    transitLabel: '₹7,200',
    transitPct: 21,
    diningLabel: '₹6,500',
    diningPct: 19,
    activitiesLabel: '₹4,000',
    activitiesPct: 11,
  },
  suggestedStay: {
    name: 'Silver Oak Heritage Estate, Madikeri',
    details: '2 nights · Quiet plantation cottage · Illustrative est. ₹8,400/night (not live pricing)',
  },
  transportation: {
    title: 'Private SUV from Bengaluru',
    details: 'Recommended for flexible estate & ridge access · ~4h 30m via NH 275',
  },
  days: [
    {
      dayNumber: 1,
      tabLabel: 'Day 1 · Arrival & Estates',
      dateLabel: 'Day 1 · Thu, 14 Jan',
      title: 'Arrival & Coffee Estates',
      locationLabel: 'Madikeri',
      dailyBudget: {
        totalLabel: 'Est. ₹14,600',
        staysLabel: '₹8,400',
        transitLabel: '₹2,600',
        diningLabel: '₹2,400',
        activitiesLabel: '₹1,200',
      },
      stops: [
        {
          id: 'd1-s1',
          period: 'Morning',
          time: '09:30',
          durationOrTransit: '4h 30m drive',
          title: 'Bengaluru to Madikeri & Estate Check-in',
          description:
            'Scenic morning drive via Mysuru Expressway with a filter-coffee stop in Channapatna. Settle into Silver Oak Heritage Estate.',
          costLabel: 'Est. ₹2,600 transit · Private SUV',
          image: TRIPORA_IMAGES.coorgEstateStay,
          imageAlt: 'Heritage coffee estate bungalow in Madikeri',
          visited: false,
        },
        {
          id: 'd1-s2',
          period: 'Afternoon',
          time: '14:30',
          durationOrTransit: '2h 00m · 10 min drive',
          title: 'Single-Estate Arabica & Pepper Walk',
          description:
            'Guided walk through shade-grown Arabica slopes, wild cardamom vines, and a quiet veranda pour-over tasting.',
          costLabel: 'Est. ₹1,200 / person',
          visited: false,
        },
        {
          id: 'd1-s3',
          period: 'Evening',
          time: '17:45',
          durationOrTransit: '2h 15m · 15 min drive',
          title: "Raja's Seat Sunset & Kodava Dinner",
          description:
            'Watch the mist settle over the Western Ghats valley, followed by traditional akki roti, bamboo shoot curry, and estate-grown spice tea.',
          costLabel: 'Est. ₹1,800 for 2',
          visited: false,
        },
      ],
    },
    {
      dayNumber: 2,
      tabLabel: 'Day 2 · Peaks & Falls',
      dateLabel: 'Day 2 · Fri, 15 Jan',
      title: 'Misty Peaks & Rainforest Falls',
      locationLabel: 'Mandalpatti & Dubare',
      dailyBudget: {
        totalLabel: 'Est. ₹14,800',
        staysLabel: '₹8,400',
        transitLabel: '₹2,200',
        diningLabel: '₹2,200',
        activitiesLabel: '₹2,000',
      },
      stops: [
        {
          id: 'd2-s1',
          period: 'Morning',
          time: '07:30',
          durationOrTransit: '3h 30m · 40 min drive',
          title: 'Mandalpatti Ridge & Abbey Falls',
          description:
            'Early 4x4 ascent above the morning cloud line at Mandalpatti, descending to Abbey Falls before mid-morning crowds arrive.',
          costLabel: 'Est. ₹2,200 jeep',
          image: TRIPORA_IMAGES.coorgFalls,
          imageAlt: 'Abbey Falls surrounded by lush rainforest in Coorg',
          visited: false,
        },
        {
          id: 'd2-s2',
          period: 'Afternoon',
          time: '13:30',
          durationOrTransit: '2h 30m · 45 min drive',
          title: 'Dubare Riverbanks & Forest Lunch',
          description:
            'Quiet lunch overlooking the Kaveri river, followed by unhurried afternoon downtime back at your estate veranda.',
          costLabel: 'Est. ₹1,600 for 2',
          visited: false,
        },
        {
          id: 'd2-s3',
          period: 'Evening',
          time: '19:00',
          durationOrTransit: '2h 00m · On property',
          title: 'Estate Bonfire & Slow Dining',
          description:
            'Cool evening by the estate firepit with roasted estate cashews and a quiet family-style dinner.',
          costLabel: 'Est. included with stay',
          visited: false,
        },
      ],
    },
    {
      dayNumber: 3,
      tabLabel: 'Day 3 · Craft & Return',
      dateLabel: 'Day 3 · Sat, 16 Jan',
      title: 'Craft, Monastery & Return',
      locationLabel: 'Bylakuppe → Bengaluru',
      dailyBudget: {
        totalLabel: 'Est. ₹5,100',
        staysLabel: '₹0',
        transitLabel: '₹2,400',
        diningLabel: '₹1,900',
        activitiesLabel: '₹800',
      },
      stops: [
        {
          id: 'd3-s1',
          period: 'Morning',
          time: '09:00',
          durationOrTransit: '1h 45m · 50 min drive',
          title: 'Namdroling Monastery & Artisanal Honey',
          description:
            'Calm morning courtyard walk in Bylakuppe, followed by a stop for wild Coorg forest honey and fresh-roasted Arabica beans.',
          costLabel: 'Est. ₹800 tasting & entry free',
          visited: false,
        },
        {
          id: 'd3-s2',
          period: 'Afternoon',
          time: '13:00',
          durationOrTransit: '4h 15m drive',
          title: 'Return Drive to Bengaluru',
          description:
            'Relaxed afternoon drive back via Mysuru, arriving in Bengaluru before evening traffic peaks.',
          costLabel: 'Est. ₹2,400 return transit',
          visited: false,
        },
      ],
    },
  ],
  saved: true,
};

export function resolveDestinationImage(destinationName: string): { image: string; alt: string } {
  const lower = destinationName.toLowerCase();
  if (lower.includes('kyoto') || lower.includes('japan')) {
    return { image: TRIPORA_IMAGES.kyoto, alt: 'Quiet wooden street and moss garden in Kyoto, Japan' };
  }
  if (lower.includes('munnar') || lower.includes('kerala')) {
    return { image: TRIPORA_IMAGES.munnar, alt: 'Rolling emerald tea plantations in Munnar, Kerala' };
  }
  if (lower.includes('bali') || lower.includes('indonesia')) {
    return { image: TRIPORA_IMAGES.bali, alt: 'Clifftop temple overlooking turquoise ocean waves in Uluwatu, Bali' };
  }
  if (lower.includes('jaipur') || lower.includes('rajasthan')) {
    return { image: TRIPORA_IMAGES.jaipur, alt: 'Sandstone courtyard and carved arches in Jaipur, Rajasthan' };
  }
  if (lower.includes('goa')) {
    return { image: TRIPORA_IMAGES.goa, alt: 'Quiet palm-fringed beach in South Goa at sunset' };
  }
  if (lower.includes('udaipur')) {
    return { image: TRIPORA_IMAGES.udaipur, alt: 'White marble lake palace in Udaipur at twilight' };
  }
  if (lower.includes('ladakh') || lower.includes('leh')) {
    return { image: TRIPORA_IMAGES.ladakh, alt: 'High-altitude Himalayan valley and turquoise lake in Ladakh' };
  }
  if (lower.includes('amalfi') || lower.includes('italy')) {
    return { image: TRIPORA_IMAGES.amalfi, alt: 'Sunlit cliffs and lemon groves on the Amalfi Coast, Italy' };
  }
  if (lower.includes('switzerland') || lower.includes('alps')) {
    return { image: TRIPORA_IMAGES.heroSwitzerland, alt: 'Serene Swiss alpine valley with mirror lake' };
  }
  return { image: TRIPORA_IMAGES.coorg, alt: `Scenic landscape preview for ${destinationName}` };
}
