import type {
  ExploreBudgetCategory,
  ExploreBudgetCategoryKey,
  ExploreBudgetOverride,
  ExploreFuelConfig,
  ExplorePlaceStop,
  ExploreSearchRequest,
  FuelType,
} from '../types/explore';

export const DEFAULT_FUEL_PRESETS: Record<
  FuelType,
  { mileage: number; price: number; unit: string }
> = {
  Petrol: { mileage: 15, price: 103, unit: 'L' },
  Diesel: { mileage: 18, price: 90, unit: 'L' },
  CNG: { mileage: 22, price: 85, unit: 'kg' },
  EV: { mileage: 7, price: 10, unit: 'kWh' },
};

export function getDefaultFuelConfig(transport: ExploreSearchRequest['transport']): ExploreFuelConfig {
  if (transport === 'Bike') {
    return {
      fuelType: 'Petrol',
      mileageKmPerUnit: 38,
      fuelPriceInrPerUnit: 103,
    };
  }
  return {
    fuelType: 'Petrol',
    mileageKmPerUnit: DEFAULT_FUEL_PRESETS.Petrol.mileage,
    fuelPriceInrPerUnit: DEFAULT_FUEL_PRESETS.Petrol.price,
  };
}

export function formatInr(amount: number): string {
  return `₹${Math.round(Math.max(0, amount)).toLocaleString('en-IN')}`;
}

export interface ComputedExploreBudget {
  categories: ExploreBudgetCategory[];
  totalInr: number;
  confirmedTotalInr: number;
  estimatedTotalInr: number;
  perPersonInr: number;
  targetBudgetInr: number;
  effectiveMaxBudgetInr: number;
  status: 'within' | 'flexible_within' | 'over';
  statusLabel: string;
  fuelSummaryNote: string;
}

export function calculateExploreBudget(params: {
  request: ExploreSearchRequest;
  totalDistanceKm: number;
  stops: ExplorePlaceStop[];
  tollAmountInr: number | null;
  hasUnknownToll: boolean;
  fuelConfig: ExploreFuelConfig;
  overrides: Partial<Record<ExploreBudgetCategoryKey, ExploreBudgetOverride>>;
}): ComputedExploreBudget {
  const {
    request,
    totalDistanceKm,
    stops,
    tollAmountInr,
    hasUnknownToll,
    fuelConfig,
    overrides,
  } = params;

  const days = Math.max(1, request.durationDays);
  const nights = Math.max(0, days - 1);
  const adults = Math.max(1, request.adults);
  const children = Math.max(0, request.children);
  const effectiveEaters = adults + children * 0.65;
  const safeDistanceKm = Math.max(10, Math.round(totalDistanceKm));
  const safeMileage = Math.max(1, fuelConfig.mileageKmPerUnit || 15);
  const safeFuelPrice = Math.max(1, fuelConfig.fuelPriceInrPerUnit || 103);
  const unitLabel = DEFAULT_FUEL_PRESETS[fuelConfig.fuelType]?.unit || 'L';

  let defaultFuelOrTransport = 0;
  let fuelNote = '';

  if (request.transport === 'Own car') {
    defaultFuelOrTransport = Math.round((safeDistanceKm / safeMileage) * safeFuelPrice);
    fuelNote = `Est. ${safeDistanceKm} km round trip ÷ ${safeMileage} km/${unitLabel} × ₹${safeFuelPrice}/${unitLabel} (${fuelConfig.fuelType})`;
  } else if (request.transport === 'Rental car') {
    const rentalPerDay = 2400;
    const fuelCost = Math.round((safeDistanceKm / safeMileage) * safeFuelPrice);
    defaultFuelOrTransport = rentalPerDay * days + fuelCost;
    fuelNote = `Est. ${days}d rental (~₹${rentalPerDay}/day) + ${safeDistanceKm} km fuel (₹${fuelCost.toLocaleString('en-IN')})`;
  } else if (request.transport === 'Bike') {
    defaultFuelOrTransport = Math.round((safeDistanceKm / safeMileage) * safeFuelPrice);
    fuelNote = `Est. ${safeDistanceKm} km round trip ÷ ${safeMileage} km/${unitLabel} × ₹${safeFuelPrice}/${unitLabel}`;
  } else if (request.transport === 'Bus') {
    const roundTripBusPerSeat = Math.max(220, Math.round(safeDistanceKm * 1.45));
    const localAuto = 350 * days;
    defaultFuelOrTransport = Math.round(roundTripBusPerSeat * request.totalTravellers + localAuto);
    fuelNote = `Illustrative bus fares for ${request.totalTravellers} travellers + local transfers (not live ticket prices)`;
  } else {
    const roundTripTransitPerPerson = Math.max(240, Math.round(safeDistanceKm * 1.65));
    const localTransfers = 450 * days;
    defaultFuelOrTransport = Math.round(
      roundTripTransitPerPerson * request.totalTravellers + localTransfers
    );
    fuelNote = `Illustrative rail/bus fares for ${request.totalTravellers} travellers + local cabs (not live fares)`;
  }

  let defaultTolls = 0;
  let tollsNote = 'No tolls reported along route (estimate)';
  let tollsConfirmedDefault = false;

  if (request.transport === 'Own car' || request.transport === 'Rental car') {
    if (typeof tollAmountInr === 'number' && tollAmountInr > 0) {
      // Routes API returns one-way toll when available; double for round-trip estimate
      defaultTolls = Math.round(tollAmountInr * 2);
      tollsNote = 'Estimated round-trip toll from Routes API toll data';
      tollsConfirmedDefault = true;
    } else if (hasUnknownToll) {
      defaultTolls = Math.max(120, Math.round((safeDistanceKm / 100) * 110));
      tollsNote = 'Tolls expected on highway segments — exact toll unverified';
    } else if (safeDistanceKm > 110) {
      defaultTolls = Math.round((safeDistanceKm / 120) * 90);
      tollsNote = 'Illustrative highway toll allowance (unverified)';
    }
  } else if (request.transport === 'Bike') {
    defaultTolls = 0;
    tollsNote = 'Two-wheelers are typically toll-exempt on national highways';
  } else {
    defaultTolls = 0;
    tollsNote = 'Included in public transport / bus ticket fares';
  }

  const attractionCount = Math.max(
    1,
    stops.filter((s) => s.kind === 'attraction' || s.kind === 'alternative').length
  );

  const defaultParking =
    request.transport === 'Own car' || request.transport === 'Rental car'
      ? Math.min(500, 60 * Math.min(4, attractionCount) * days)
      : request.transport === 'Bike'
        ? Math.min(200, 30 * Math.min(4, attractionCount) * days)
        : 0;

  const isLuxuryLean =
    request.budgetInr / Math.max(1, request.totalTravellers * days) > 3500;
  const breakfastPerPerson = isLuxuryLean ? 240 : 160;
  const lunchPerPerson = isLuxuryLean ? 450 : 280;
  const dinnerPerPerson = nights > 0 || request.durationDays === 1 ? (isLuxuryLean ? 480 : 300) : 0;
  const snacksPerPerson = 120;

  const defaultBreakfast = Math.round(effectiveEaters * breakfastPerPerson * days);
  const defaultLunch = Math.round(effectiveEaters * lunchPerPerson * days);
  const defaultDinner =
    nights > 0
      ? Math.round(effectiveEaters * dinnerPerPerson * nights)
      : Math.round(effectiveEaters * 220);
  const defaultSnacks = Math.round(effectiveEaters * snacksPerPerson * days);

  const defaultTickets = Math.round(
    stops
      .filter((s) => s.kind === 'attraction' || s.kind === 'alternative')
      .reduce((sum, stop) => {
        const fee = stop.estimatedTicketPerPersonInr > 0 ? stop.estimatedTicketPerPersonInr : 0;
        return sum + fee * (adults + children * 0.5);
      }, 0)
  );

  const roomsNeeded = Math.max(1, Math.ceil(request.totalTravellers / 3));
  const nightlyRatePerRoom =
    request.budgetInr / Math.max(1, days) >= 7500 ? 3400 : 2200;
  const defaultAccommodation = nights > 0 ? roomsNeeded * nightlyRatePerRoom * nights : 0;

  const defaultMisc = Math.round(Math.max(250, 150 * days * Math.min(4, request.totalTravellers)));

  const baseItems: Array<{
    key: ExploreBudgetCategoryKey;
    label: string;
    amountInr: number;
    note: string;
    confirmedDefault?: boolean;
  }> = [
    {
      key: 'fuelOrTransport',
      label:
        request.transport === 'Own car' || request.transport === 'Bike'
          ? 'Fuel'
          : 'Transportation',
      amountInr: defaultFuelOrTransport,
      note: fuelNote,
    },
    {
      key: 'tolls',
      label: 'Tolls',
      amountInr: defaultTolls,
      note: tollsNote,
      confirmedDefault: tollsConfirmedDefault,
    },
    {
      key: 'parking',
      label: 'Parking',
      amountInr: defaultParking,
      note:
        defaultParking > 0
          ? 'Illustrative sightseeing & town parking estimate'
          : 'Not applicable for this travel mode',
    },
    {
      key: 'breakfast',
      label: 'Breakfast',
      amountInr: defaultBreakfast,
      note: `Illustrative ~₹${breakfastPerPerson}/person × ${days} ${days === 1 ? 'day' : 'days'}`,
    },
    {
      key: 'lunch',
      label: 'Lunch',
      amountInr: defaultLunch,
      note: `Illustrative ~₹${lunchPerPerson}/person × ${days} ${days === 1 ? 'day' : 'days'}`,
    },
    {
      key: 'dinner',
      label: 'Dinner',
      amountInr: defaultDinner,
      note:
        nights > 0
          ? `Illustrative ~₹${dinnerPerPerson}/person × ${nights} ${nights === 1 ? 'night' : 'nights'}`
          : 'Optional en-route evening meal / light dinner',
    },
    {
      key: 'snacks',
      label: 'Snacks & refreshments',
      amountInr: defaultSnacks,
      note: 'Coffee, tea, hydration & local road-trip snacks (est.)',
    },
    {
      key: 'tickets',
      label: 'Attraction entry tickets',
      amountInr: defaultTickets,
      note:
        defaultTickets > 0
          ? 'Illustrative allowance only — entry fees are not live-verified'
          : 'Most selected stops appear free or fee unverified — check on site',
    },
    {
      key: 'accommodation',
      label: 'Accommodation',
      amountInr: defaultAccommodation,
      note:
        nights > 0
          ? `Est. ${roomsNeeded} ${roomsNeeded === 1 ? 'room' : 'rooms'} × ${nights} ${nights === 1 ? 'night' : 'nights'} (check live rates before booking)`
          : 'Day trip — no overnight stay required',
    },
    {
      key: 'misc',
      label: 'Miscellaneous buffer',
      amountInr: defaultMisc,
      note: 'Local tips, permits, or contingency buffer (est.)',
    },
  ];

  const categories: ExploreBudgetCategory[] = baseItems.map((item) => {
    const override = overrides[item.key];
    const hasCustomAmount =
      override && typeof override.amountInr === 'number' && Number.isFinite(override.amountInr);
    const amountInr = hasCustomAmount ? Math.max(0, Math.round(override!.amountInr!)) : item.amountInr;
    const confirmed =
      override && typeof override.confirmed === 'boolean'
        ? override.confirmed
        : Boolean(item.confirmedDefault);
    return {
      key: item.key,
      label: item.label,
      amountInr,
      confirmed,
      note: item.note,
      isEdited: Boolean(hasCustomAmount),
    };
  });

  const totalInr = categories.reduce((sum, c) => sum + c.amountInr, 0);
  const confirmedTotalInr = categories
    .filter((c) => c.confirmed)
    .reduce((sum, c) => sum + c.amountInr, 0);
  const estimatedTotalInr = totalInr - confirmedTotalInr;
  const perPersonInr = Math.round(totalInr / Math.max(1, request.totalTravellers));

  const targetBudgetInr = request.budgetInr;
  const effectiveMaxBudgetInr = request.budgetFlexible
    ? Math.round(targetBudgetInr * (1 + request.flexibleRangePct / 100))
    : targetBudgetInr;

  let status: ComputedExploreBudget['status'] = 'within';
  let statusLabel = `Within target budget (${formatInr(targetBudgetInr)})`;
  if (totalInr > effectiveMaxBudgetInr) {
    status = 'over';
    statusLabel = `${formatInr(totalInr - effectiveMaxBudgetInr)} above budget ceiling`;
  } else if (totalInr > targetBudgetInr && request.budgetFlexible) {
    status = 'flexible_within';
    statusLabel = `Within flexible range (+${request.flexibleRangePct}%)`;
  }

  return {
    categories,
    totalInr,
    confirmedTotalInr,
    estimatedTotalInr,
    perPersonInr,
    targetBudgetInr,
    effectiveMaxBudgetInr,
    status,
    statusLabel,
    fuelSummaryNote: fuelNote,
  };
}
