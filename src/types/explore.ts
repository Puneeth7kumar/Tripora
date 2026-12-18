import type { SelectedLocation } from './tripora';

export type ExploreGroupType =
  | 'Family'
  | 'Friends'
  | 'Couple'
  | 'Solo'
  | 'Senior citizens'
  | 'Mixed group';

export type ExploreTransportMode =
  | 'Own car'
  | 'Rental car'
  | 'Bike'
  | 'Public transport'
  | 'Bus';

export type ExploreInterest =
  | 'Waterfalls'
  | 'Mountains'
  | 'Beaches'
  | 'Nature'
  | 'Wildlife'
  | 'Adventure'
  | 'Temples'
  | 'Historical places'
  | 'Food and restaurants'
  | 'Photography'
  | 'Shopping'
  | 'Relaxation'
  | 'Family-friendly attractions';

export type ExplorePreference =
  | 'Relaxed journey'
  | 'Balanced sightseeing'
  | 'Maximum sightseeing'
  | 'Scenic road trip'
  | 'Less driving'
  | 'Family-friendly travel';

export type ExploreDurationOption = '1' | '2' | '3' | '4+';

export type FuelType = 'Petrol' | 'Diesel' | 'CNG' | 'EV';

export interface ExploreSearchRequest {
  originLocation: SelectedLocation;
  origin: string;
  durationOption: ExploreDurationOption;
  durationDays: number;
  travelDate: string;
  adults: number;
  children: number;
  totalTravellers: number;
  groupType: ExploreGroupType;
  transport: ExploreTransportMode;
  budgetInr: number;
  budgetFlexible: boolean;
  flexibleRangePct: number;
  interests: ExploreInterest[];
  preferences: ExplorePreference[];
}

export interface PlacePhotoAttribution {
  displayName: string;
  uri: string | null;
}

export interface ExplorePlacePhoto {
  url: string;
  attributions: PlacePhotoAttribution[];
}

export interface SerializedOpeningPeriod {
  openDay: number;
  openHour: number;
  openMinute: number;
  closeDay?: number;
  closeHour?: number;
  closeMinute?: number;
}

export type ExploreStopKind = 'attraction' | 'meal' | 'stay' | 'alternative';

export interface ExplorePlaceStop {
  id: string;
  placeId: string;
  name: string;
  kind: ExploreStopKind;
  mealSlot?: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
  categoryLabel: string;
  address: string;
  lat: number;
  lng: number;
  photo?: ExplorePlacePhoto;
  googleMapsUri?: string;
  openingHoursWeekdays?: string[];
  openingPeriods?: SerializedOpeningPeriod[];
  editorialSummary?: string;
  whyRecommended: string;
  recommendedDurationMin: number;
  entryFeeNote: string;
  entryFeeVerified: boolean;
  estimatedTicketPerPersonInr: number;
  detourDistanceKm?: number;
  detourExtraMinutes?: number;
  dayAssignment?: number;
}

export interface ExploreDestinationCandidate {
  id: string;
  placeId: string;
  name: string;
  shortAddress: string;
  stateOrRegion: string;
  lat: number;
  lng: number;
  photo?: ExplorePlacePhoto;
  googleMapsUri?: string;
  category: string;
  distanceKm: number;
  oneWayDurationMin: number;
  staticDurationMin: number;
  trafficAware: boolean;
  tollEstimateInr: number | null;
  hasUnknownToll: boolean;
  attractionsCount: number;
  suggestedDurationDays: number;
  estimatedTotalBudgetInr: number;
  recommendationLabel: string;
  bestSuitedFor: string;
  shortDescription: string;
  whyRecommended: string;
  highlights: string[];
  roadTripNote: string;
  recommendedDepartureTime: string;
  placeTypes: string[];
  travelModeUsed: string;
}

export interface ExploreTimelineItem {
  stop: ExplorePlaceStop;
  dayNumber: number;
  arrivalTime: string;
  departureTime: string;
  driveFromPrevMin: number;
  driveFromPrevKm: number;
  openingStatus: 'open' | 'closed' | 'hours_unavailable';
  openingNote: string;
  orderIndex: number;
}

export interface ExploreDaySchedule {
  dayNumber: number;
  dateLabel: string;
  headline: string;
  items: ExploreTimelineItem[];
  checkInNote?: string;
  checkOutNote?: string;
  returnLeg?: {
    departureTime: string;
    arrivalHomeTime: string;
    driveMinutes: number;
    distanceKm: number;
    arrivesAfterDark: boolean;
  };
  totalDayDriveMin: number;
  totalDayDistanceKm: number;
  feasibilityWarnings: string[];
}

export interface ExploreRouteSummary {
  totalDistanceKm: number;
  outboundDistanceKm: number;
  returnDistanceKm: number;
  totalDriveMinutes: number;
  outboundDriveMinutes: number;
  returnDriveMinutes: number;
  trafficAware: boolean;
  travelModeUsed: string;
  tollAmountInr: number | null;
  hasUnknownToll: boolean;
  outboundPoints: google.maps.LatLngLiteral[];
  returnPoints: google.maps.LatLngLiteral[];
  legDurationsMin: number[];
  legDistancesKm: number[];
  warnings: string[];
  estimatedFareText?: string;
}

export type ExploreBudgetCategoryKey =
  | 'fuelOrTransport'
  | 'tolls'
  | 'parking'
  | 'breakfast'
  | 'lunch'
  | 'dinner'
  | 'snacks'
  | 'tickets'
  | 'accommodation'
  | 'misc';

export interface ExploreBudgetCategory {
  key: ExploreBudgetCategoryKey;
  label: string;
  amountInr: number;
  confirmed: boolean;
  note: string;
  isEdited: boolean;
}

export interface ExploreFuelConfig {
  fuelType: FuelType;
  mileageKmPerUnit: number;
  fuelPriceInrPerUnit: number;
}

export interface ExploreBudgetOverride {
  amountInr?: number;
  confirmed?: boolean;
}

export interface ExploreTravelAdvisoryTips {
  dateSummary: string;
  isWeekend: boolean;
  recommendedStartWindow: string;
  daylightNote: string;
  hoursVerificationNote: string;
  seasonalNote: string;
  liveDataDisclaimer: string;
}

export interface ExploreTripDetailsState {
  destination: ExploreDestinationCandidate;
  stops: ExplorePlaceStop[];
  alternativeStops: ExplorePlaceStop[];
  stayAreaNotes: string[];
  route: ExploreRouteSummary;
  schedule: ExploreDaySchedule[];
  tips: ExploreTravelAdvisoryTips;
}
