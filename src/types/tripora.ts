export type TriporaView = 'landing' | 'discover' | 'planner' | 'itinerary' | 'explore';

export type TravelStyle = 'Budget' | 'Comfort' | 'Premium' | 'Luxury';

export interface SelectedLocation {
  placeId: string;
  displayName: string;
  mainText: string;
  secondaryText: string;
  city?: string;
  state?: string;
  country?: string;
  lat?: number;
  lng?: number;
}

export interface DestinationItem {
  id: string;
  name: string;
  countryOrState: string;
  region: 'india' | 'international';
  categories: string[];
  primaryCategory: 'mountains' | 'culture' | 'beaches' | 'adventure' | 'nature' | 'luxury';
  days: number;
  budgetFormatted: string;
  currency: 'INR' | 'USD';
  budgetNumeric: number;
  description: string;
  image: string;
  imageAlt: string;
  trending?: boolean;
  featuredNote?: string;
}

export interface ItineraryStop {
  id: string;
  period: 'Morning' | 'Afternoon' | 'Evening';
  time: string;
  durationOrTransit: string;
  title: string;
  description: string;
  costLabel: string;
  metaNote?: string;
  image?: string;
  imageAlt?: string;
  visited?: boolean;
}

export interface DailyBudgetBreakdown {
  totalLabel: string;
  staysLabel: string;
  transitLabel: string;
  diningLabel: string;
  activitiesLabel: string;
}

export interface ItineraryDay {
  dayNumber: number;
  tabLabel: string;
  dateLabel: string;
  title: string;
  locationLabel: string;
  dailyBudget?: DailyBudgetBreakdown;
  stops: ItineraryStop[];
}

export interface BudgetBreakdown {
  totalLabel: string;
  staysLabel: string;
  staysPct: number;
  transitLabel: string;
  transitPct: number;
  diningLabel: string;
  diningPct: number;
  activitiesLabel: string;
  activitiesPct: number;
}

export interface TripItinerary {
  id: string;
  title: string;
  subtitleRegion: string;
  tripSummary?: string;
  destination: string;
  origin: string;
  originLocation?: SelectedLocation;
  destinationLocation?: SelectedLocation;
  departDate?: string;
  returnDate?: string;
  distanceLabel: string;
  dateRangeLabel: string;
  daysCount: number;
  travelers: number;
  totalBudget?: number;
  style: TravelStyle;
  interests?: string[];
  transportPreference?: string;
  accommodationPreference?: string;
  coverImage: string;
  coverAlt: string;
  waypoints: string[];
  localDistanceLabel: string;
  budget: BudgetBreakdown;
  suggestedStay: {
    name: string;
    details: string;
  };
  transportation: {
    title: string;
    details: string;
  };
  days: ItineraryDay[];
  saved?: boolean;
  createdAt?: string;
}

export interface PlannerDraft {
  origin: string;
  originLocation: SelectedLocation | null;
  destination: string;
  destinationLocation: SelectedLocation | null;
  departDate: string;
  returnDate: string;
  travelers: number;
  totalBudget: number;
  style: TravelStyle;
  interests: string[];
  transport: string;
  accommodation: string;
  coverImage?: string;
}
