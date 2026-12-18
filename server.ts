import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { registerExploreRoutes } from './server/exploreRoutes';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Fast Gemini Flash Lite model with low latency and structured JSON output support
const TRIPORA_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_TIMEOUT_MS = 45_000;
const MAX_TRANSIENT_RETRIES = 2;

const ALLOWED_STYLES = ['Budget', 'Comfort', 'Premium', 'Luxury'] as const;
type AllowedStyle = (typeof ALLOWED_STYLES)[number];

interface SanitizedLocation {
  placeId: string;
  displayName: string;
  city?: string;
  state?: string;
  country?: string;
  lat?: number;
  lng?: number;
}

interface GenerateRequestBody {
  origin?: unknown;
  destination?: unknown;
  originLocation?: unknown;
  destinationLocation?: unknown;
  departDate?: unknown;
  returnDate?: unknown;
  travelers?: unknown;
  totalBudget?: unknown;
  style?: unknown;
  interests?: unknown;
  transport?: unknown;
  accommodation?: unknown;
  variationHint?: unknown;
}

interface ValidatedTripRequest {
  origin: string;
  destination: string;
  originLocation?: SanitizedLocation;
  destinationLocation?: SanitizedLocation;
  departDate: string;
  returnDate: string;
  daysCount: number;
  travelers: number;
  totalBudget: number;
  style: AllowedStyle;
  interests: string[];
  transport: string;
  accommodation: string;
  variationHint: string;
}

function sanitizeLocation(raw: unknown): SanitizedLocation | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return undefined;
  }
  const obj = raw as Record<string, unknown>;
  const placeId = typeof obj.placeId === 'string' ? obj.placeId.trim().slice(0, 128) : '';
  const displayName =
    typeof obj.displayName === 'string' ? obj.displayName.trim().slice(0, 160) : '';
  if (!placeId || !displayName) {
    return undefined;
  }
  const city = typeof obj.city === 'string' && obj.city.trim() ? obj.city.trim().slice(0, 80) : undefined;
  const state = typeof obj.state === 'string' && obj.state.trim() ? obj.state.trim().slice(0, 80) : undefined;
  const country = typeof obj.country === 'string' && obj.country.trim() ? obj.country.trim().slice(0, 80) : undefined;
  const lat =
    typeof obj.lat === 'number' && Number.isFinite(obj.lat) && Math.abs(obj.lat) <= 90
      ? obj.lat
      : undefined;
  const lng =
    typeof obj.lng === 'number' && Number.isFinite(obj.lng) && Math.abs(obj.lng) <= 180
      ? obj.lng
      : undefined;

  return { placeId, displayName, city, state, country, lat, lng };
}

const itinerarySchema = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Editorial trip title such as "Coorg Coffee & Misty Hills".',
    },
    subtitleRegion: {
      type: 'string',
      description: 'Short subtitle like "Curated Journey · Karnataka, India".',
    },
    tripSummary: {
      type: 'string',
      description: 'Concise 1-2 sentence editorial overview of the trip pacing and highlights.',
    },
    distanceLabel: {
      type: 'string',
      description: 'Origin and approximate transit info, e.g. "From Bengaluru (265 km)".',
    },
    localDistanceLabel: {
      type: 'string',
      description: 'Approximate local travel distance, e.g. "~145 km local".',
    },
    waypoints: {
      type: 'array',
      items: { type: 'string' },
      description: 'Exactly 4 concise place names along the route for the schematic map.',
    },
    days: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          dayNumber: { type: 'integer' },
          tabLabel: { type: 'string', description: 'Short tab label like "Day 1 · Arrival & Estates".' },
          dateLabel: { type: 'string', description: 'Formatted date like "Day 1 · Thu, 14 Jan".' },
          title: { type: 'string', description: 'Editorial day headline.' },
          locationLabel: { type: 'string', description: 'Primary neighborhood or region for the day.' },
          stops: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                period: { type: 'string', enum: ['Morning', 'Afternoon', 'Evening'] },
                time: { type: 'string', description: '24h start time e.g. "09:30".' },
                durationOrTransit: {
                  type: 'string',
                  description: 'Activity duration plus transportation suggestion, e.g. "2h · 15 min cab".',
                },
                title: { type: 'string' },
                description: { type: 'string', description: 'Concise 1-sentence editorial description.' },
                costLabel: {
                  type: 'string',
                  description: 'Illustrative cost estimate e.g. "Est. ₹1,200 / person" or "Free entry".',
                },
              },
              required: ['period', 'time', 'durationOrTransit', 'title', 'description', 'costLabel'],
            },
          },
          dailyBudget: {
            type: 'object',
            description: 'Illustrative daily budget breakdown across all travellers for this day.',
            properties: {
              totalLabel: { type: 'string', description: 'e.g. "Est. ₹12,400"' },
              staysLabel: { type: 'string', description: 'e.g. "₹6,000"' },
              transitLabel: { type: 'string', description: 'e.g. "₹2,400"' },
              diningLabel: { type: 'string', description: 'e.g. "₹2,500"' },
              activitiesLabel: { type: 'string', description: 'e.g. "₹1,500"' },
            },
            required: ['totalLabel', 'staysLabel', 'transitLabel', 'diningLabel', 'activitiesLabel'],
          },
        },
        required: ['dayNumber', 'tabLabel', 'dateLabel', 'title', 'locationLabel', 'stops', 'dailyBudget'],
      },
    },
    budget: {
      type: 'object',
      properties: {
        totalLabel: { type: 'string', description: 'Total illustrative estimate e.g. "Est. ₹34,500".' },
        staysLabel: { type: 'string' },
        staysPct: { type: 'integer' },
        transitLabel: { type: 'string' },
        transitPct: { type: 'integer' },
        diningLabel: { type: 'string' },
        diningPct: { type: 'integer' },
        activitiesLabel: { type: 'string' },
        activitiesPct: { type: 'integer' },
      },
      required: [
        'totalLabel',
        'staysLabel',
        'staysPct',
        'transitLabel',
        'transitPct',
        'diningLabel',
        'diningPct',
        'activitiesLabel',
        'activitiesPct',
      ],
    },
    suggestedStay: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        details: { type: 'string', description: 'Nights, stay style, and illustrative nightly estimate (not live pricing).' },
      },
      required: ['name', 'details'],
    },
    transportation: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Recommended primary & local transport mode.' },
        details: { type: 'string', description: 'Practical routing, transit time, and illustrative transit tips.' },
      },
      required: ['title', 'details'],
    },
  },
  required: [
    'title',
    'subtitleRegion',
    'tripSummary',
    'distanceLabel',
    'localDistanceLabel',
    'waypoints',
    'days',
    'budget',
    'suggestedStay',
    'transportation',
  ],
};

function parseIsoDateUTC(dateStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d);
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return utc;
}

function validateGenerateRequest(
  rawBody: unknown
): { ok: true; data: ValidatedTripRequest } | { ok: false; error: string } {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return { ok: false, error: 'Invalid request payload.' };
  }

  const body = rawBody as GenerateRequestBody;

  const originLocation = sanitizeLocation(body.originLocation);
  const destinationLocation = sanitizeLocation(body.destinationLocation);

  const origin =
    typeof body.origin === 'string' && body.origin.trim()
      ? body.origin.trim()
      : originLocation?.displayName || '';
  if (origin.length < 2 || origin.length > 160) {
    return { ok: false, error: 'Starting location must be between 2 and 160 characters.' };
  }

  const destination =
    typeof body.destination === 'string' && body.destination.trim()
      ? body.destination.trim()
      : destinationLocation?.displayName || '';
  if (destination.length < 2 || destination.length > 160) {
    return { ok: false, error: 'Destination must be between 2 and 160 characters.' };
  }

  if (
    (originLocation && destinationLocation && originLocation.placeId === destinationLocation.placeId) ||
    origin.toLowerCase() === destination.toLowerCase()
  ) {
    return { ok: false, error: 'Starting location and destination cannot be the same.' };
  }

  const departDate = typeof body.departDate === 'string' ? body.departDate.trim() : '';
  const returnDate = typeof body.returnDate === 'string' ? body.returnDate.trim() : '';
  const departMs = parseIsoDateUTC(departDate);
  const returnMs = parseIsoDateUTC(returnDate);
  if (departMs === null || returnMs === null) {
    return { ok: false, error: 'Please provide valid departure and return dates (YYYY-MM-DD).' };
  }
  if (returnMs < departMs) {
    return { ok: false, error: 'Return date must be on or after the departure date.' };
  }
  const diffDays = Math.round((returnMs - departMs) / (1000 * 60 * 60 * 24));
  const daysCount = diffDays === 0 ? 1 : diffDays;
  if (daysCount > 7) {
    return { ok: false, error: 'Trips are currently limited to 7 days. Please adjust your return date.' };
  }

  const travelersNum = Number(body.travelers);
  if (!Number.isInteger(travelersNum) || travelersNum < 1 || travelersNum > 12) {
    return { ok: false, error: 'Number of travellers must be a whole number between 1 and 12.' };
  }

  const totalBudgetNum = Number(body.totalBudget);
  if (!Number.isFinite(totalBudgetNum) || totalBudgetNum < 5000 || totalBudgetNum > 5000000) {
    return { ok: false, error: 'Total budget must be between ₹5,000 and ₹50,00,000.' };
  }

  const styleRaw = typeof body.style === 'string' ? body.style.trim() : '';
  if (!ALLOWED_STYLES.includes(styleRaw as AllowedStyle)) {
    return { ok: false, error: 'Please select a valid travel style (Budget, Comfort, Premium, or Luxury).' };
  }

  if (!Array.isArray(body.interests) || body.interests.length === 0) {
    return { ok: false, error: 'Please select at least one travel interest.' };
  }
  const interests = body.interests
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item.length <= 40)
    .slice(0, 10);
  if (interests.length === 0) {
    return { ok: false, error: 'Please provide valid travel interests.' };
  }

  const transport = typeof body.transport === 'string' ? body.transport.trim() : '';
  if (transport.length < 2 || transport.length > 100) {
    return { ok: false, error: 'Please select a valid transportation preference.' };
  }

  const accommodation = typeof body.accommodation === 'string' ? body.accommodation.trim() : '';
  if (accommodation.length < 2 || accommodation.length > 100) {
    return { ok: false, error: 'Please select a valid accommodation preference.' };
  }

  const variationHint =
    typeof body.variationHint === 'string' ? body.variationHint.trim().slice(0, 300) : '';

  return {
    ok: true,
    data: {
      origin,
      destination,
      originLocation,
      destinationLocation,
      departDate,
      returnDate,
      daysCount,
      travelers: travelersNum,
      totalBudget: Math.round(totalBudgetNum),
      style: styleRaw as AllowedStyle,
      interests,
      transport,
      accommodation,
      variationHint,
    },
  };
}

function normalizeBudgetPercentages(budget: Record<string, unknown>): void {
  const keys = ['staysPct', 'transitPct', 'diningPct', 'activitiesPct'] as const;
  const raw = keys.map((k) => Math.max(0, Math.round(Number(budget[k]) || 0)));
  const sum = raw.reduce((acc, n) => acc + n, 0);
  if (sum <= 0) {
    budget.staysPct = 45;
    budget.transitPct = 20;
    budget.diningPct = 20;
    budget.activitiesPct = 15;
    return;
  }
  const scaled = raw.map((val) => Math.round((val / sum) * 100));
  const scaledSum = scaled.reduce((acc, n) => acc + n, 0);
  scaled[0] += 100 - scaledSum;
  keys.forEach((k, idx) => {
    budget[k] = Math.max(0, scaled[idx]);
  });
}

function validateAndNormalizeItinerary(
  parsed: unknown,
  trip: ValidatedTripRequest
): { ok: true; data: Record<string, unknown> } | { ok: false; error: string } {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'The generated itinerary format was invalid. Please try again.' };
  }

  const obj = parsed as Record<string, unknown>;
  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  const days = Array.isArray(obj.days) ? obj.days : [];
  const budget = obj.budget && typeof obj.budget === 'object' ? (obj.budget as Record<string, unknown>) : null;
  const stay = obj.suggestedStay && typeof obj.suggestedStay === 'object' ? (obj.suggestedStay as Record<string, unknown>) : null;
  const transport = obj.transportation && typeof obj.transportation === 'object' ? (obj.transportation as Record<string, unknown>) : null;

  if (!title || days.length === 0 || !budget || !stay || !transport) {
    return { ok: false, error: 'The AI planner returned an incomplete itinerary. Please try again.' };
  }

  const validDays = days.filter((day): day is Record<string, unknown> => {
    if (!day || typeof day !== 'object' || Array.isArray(day)) return false;
    const d = day as Record<string, unknown>;
    const stops = Array.isArray(d.stops) ? d.stops : [];
    const hasValidStops =
      stops.length > 0 &&
      stops.every((stop) => {
        if (!stop || typeof stop !== 'object' || Array.isArray(stop)) return false;
        const s = stop as Record<string, unknown>;
        return (
          typeof s.title === 'string' &&
          s.title.trim().length > 0 &&
          typeof s.description === 'string' &&
          s.description.trim().length > 0
        );
      });
    return typeof d.title === 'string' && d.title.trim().length > 0 && hasValidStops;
  });

  if (validDays.length === 0) {
    return { ok: false, error: 'The AI planner returned empty daily activities. Please try again.' };
  }

  if (
    typeof budget.totalLabel !== 'string' ||
    !budget.totalLabel.trim() ||
    typeof stay.name !== 'string' ||
    !stay.name.trim() ||
    typeof transport.title !== 'string' ||
    !transport.title.trim()
  ) {
    return { ok: false, error: 'Budget or logistics details were missing from the itinerary. Please try again.' };
  }

  normalizeBudgetPercentages(budget);

  if (typeof obj.tripSummary !== 'string' || !obj.tripSummary.trim()) {
    obj.tripSummary = `A ${trip.daysCount}-day ${trip.style.toLowerCase()} journey from ${trip.origin} to ${trip.destination}.`;
  }

  obj.days = validDays;
  return { ok: true, data: obj };
}

function classifyGeminiError(err: unknown): {
  statusCode: number;
  retryable: boolean;
  clientMessage: string;
} {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();

  if (err instanceof Error && err.name === 'AbortError') {
    return {
      statusCode: 408,
      retryable: true,
      clientMessage: 'Trip generation timed out before completion. Please try again.',
    };
  }
  if (lower.includes('400') || lower.includes('invalid_argument') || lower.includes('api_key_invalid')) {
    return {
      statusCode: 400,
      retryable: false,
      clientMessage: 'The trip request could not be processed by Gemini. Please verify your inputs and API key.',
    };
  }
  if (lower.includes('401') || lower.includes('403') || lower.includes('permission_denied') || lower.includes('api key')) {
    return {
      statusCode: 403,
      retryable: false,
      clientMessage: 'Gemini API authentication failed. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('404') || lower.includes('not_found')) {
    return {
      statusCode: 404,
      retryable: false,
      clientMessage: `Model ${TRIPORA_GEMINI_MODEL} was not found for this endpoint.`,
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('rate limit')) {
    return {
      statusCode: 429,
      retryable: true,
      clientMessage: 'The AI trip planner is temporarily busy (rate limit reached). Please wait a moment and retry.',
    };
  }
  if (
    lower.includes('408') ||
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('500') ||
    lower.includes('502') ||
    lower.includes('503') ||
    lower.includes('504') ||
    lower.includes('unavailable') ||
    lower.includes('econnreset') ||
    lower.includes('etimedout') ||
    lower.includes('fetch failed')
  ) {
    return {
      statusCode: 503,
      retryable: true,
      clientMessage: 'The AI trip service is temporarily unavailable. Please try again shortly.',
    };
  }

  return {
    statusCode: 502,
    retryable: false,
    clientMessage: msg || 'Unable to generate itinerary. Please try again.',
  };
}

function extractCompletedDaysFromStreamBuffer(
  buffer: string,
  alreadyEmittedCount: number
): Array<{ dayNumber: number; title: string; locationLabel: string; stopsCount: number }> {
  const daysKeyIdx = buffer.indexOf('"days"');
  if (daysKeyIdx === -1) return [];
  const arrayStart = buffer.indexOf('[', daysKeyIdx);
  if (arrayStart === -1) return [];

  const extracted: Array<{ dayNumber: number; title: string; locationLabel: string; stopsCount: number }> = [];
  let inString = false;
  let escapeNext = false;
  let depth = 0;
  let objectStart = -1;
  let foundIndex = 0;

  for (let i = arrayStart + 1; i < buffer.length; i += 1) {
    const ch = buffer[i];
    if (escapeNext) {
      escapeNext = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escapeNext = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === '{') {
      if (depth === 0) {
        objectStart = i;
      }
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0 && objectStart !== -1) {
        if (foundIndex >= alreadyEmittedCount) {
          const slice = buffer.slice(objectStart, i + 1);
          try {
            const parsedDay = JSON.parse(slice) as Record<string, unknown>;
            const dayNumber = Number(parsedDay.dayNumber) || foundIndex + 1;
            const title = typeof parsedDay.title === 'string' ? parsedDay.title.trim() : `Day ${dayNumber}`;
            const locationLabel = typeof parsedDay.locationLabel === 'string' ? parsedDay.locationLabel.trim() : '';
            const stopsCount = Array.isArray(parsedDay.stops) ? parsedDay.stops.length : 0;
            extracted.push({ dayNumber, title, locationLabel, stopsCount });
          } catch {
            // Incomplete or malformed fragment; skip cleanly
          }
        }
        foundIndex += 1;
        objectStart = -1;
      }
    } else if (ch === ']' && depth === 0) {
      break;
    }
  }

  return extracted;
}

function formatLocationContext(label: string, loc?: SanitizedLocation): string {
  if (!loc) return label;
  const parts = [loc.city, loc.state, loc.country].filter(Boolean);
  const geo = parts.length > 0 ? parts.join(', ') : '';
  const coords =
    typeof loc.lat === 'number' && typeof loc.lng === 'number'
      ? ` (${loc.lat.toFixed(3)}, ${loc.lng.toFixed(3)})`
      : '';
  return geo ? `${loc.displayName} [${geo}${coords}]` : `${loc.displayName}${coords}`;
}

function buildGeminiPrompt(trip: ValidatedTripRequest): {
  systemInstruction: string;
  prompt: string;
  maxOutputTokens: number;
} {
  const destCountry = trip.destinationLocation?.country?.trim().toLowerCase();
  const isInternational = destCountry
    ? destCountry !== 'india'
    : !/india|coorg|kodagu|munnar|jaipur|goa|udaipur|ladakh|leh|kerala|karnataka|rajasthan|bengaluru|bangalore|mangalore|mangaluru|puttur|mumbai|delhi|chennai|kolkata|hyderabad|pune|shimla|manali|rishikesh|varanasi|andaman/i.test(
        trip.destination
      );
  const currencyHint = isInternational ? 'USD ($) or INR (₹)' : 'INR (₹)';
  // Use ~2,500 output tokens initially for 1–4 day trips; expand only for 5–7 day itineraries so JSON never truncates.
  const maxOutputTokens = trip.daysCount <= 4 ? 2500 : 4200;

  const systemInstruction =
    'You are Tripora, an editorial travel planner. Keep descriptions concise (1 crisp sentence per stop, under 18 words). All costs, stays, and transit tips are illustrative estimates—never claim verified live prices. Return valid JSON matching the schema.';

  const originDetail = formatLocationContext(trip.origin, trip.originLocation);
  const destDetail = formatLocationContext(trip.destination, trip.destinationLocation);

  const prompt = [
    `Plan a realistic ${trip.daysCount}-day trip from ${originDetail} to ${destDetail} (${trip.departDate} to ${trip.returnDate}).`,
    `Travellers: ${trip.travelers}. Style: ${trip.style}. Total budget target (all travellers): ₹${trip.totalBudget.toLocaleString('en-IN')} (show estimates in ${currencyHint}).`,
    `Interests: ${trip.interests.join(', ')}. Transport: ${trip.transport}. Stay: ${trip.accommodation}.`,
    trip.variationHint ? `Pacing note: ${trip.variationHint}` : '',
    `Rules:`,
    `- Exactly ${trip.daysCount} days; 3 stops/day across Morning, Afternoon, Evening (arrival/departure days may have 2–3 stops).`,
    `- Each stop needs realistic time, duration+transport note in durationOrTransit, 1-sentence description, and costLabel prefixed with "Est." (or "Free entry").`,
    `- Each day needs dailyBudget (totalLabel, staysLabel, transitLabel, diningLabel, activitiesLabel) aligned with budget.totalLabel.`,
    `- budget.staysPct + transitPct + diningPct + activitiesPct must equal 100.`,
    `- Provide 4 concise place names for waypoints.`,
  ]
    .filter(Boolean)
    .join('\n');

  return { systemInstruction, prompt, maxOutputTokens };
}

function sendSse(res: Response, event: string, data: unknown): void {
  if (res.writableEnded) return;
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: TRIPORA_GEMINI_MODEL });
  });

  registerExploreRoutes(app);

  app.post('/api/itinerary/generate', async (req: Request, res: Response) => {
    const wantsStream = Boolean(req.headers.accept?.includes('text/event-stream'));
    const validation = validateGenerateRequest(req.body);

    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
      });
      return;
    }

    const trip = validation.data;
    const { systemInstruction, prompt, maxOutputTokens } = buildGeminiPrompt(trip);
    const startTimeMs = Date.now();

    const clientAbort = new AbortController();
    res.on('close', () => {
      if (!res.writableFinished) {
        clientAbort.abort(new Error('Client cancelled request'));
      }
    });

    if (wantsStream) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();
      sendSse(res, 'progress', {
        stage: 'understanding',
        message: 'Understanding your travel preferences...',
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: GEMINI_TIMEOUT_MS,
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });

    const backoffDelays = [600, 1800];
    let lastError: unknown = null;

    for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt += 1) {
      if (clientAbort.signal.aborted) {
        if (!res.writableEnded) res.end();
        return;
      }

      const attemptController = new AbortController();
      const onClientAbort = () => attemptController.abort(clientAbort.signal.reason);
      clientAbort.signal.addEventListener('abort', onClientAbort, { once: true });
      const timeoutHandle = setTimeout(() => {
        const timeoutErr = new Error(`Request exceeded ${GEMINI_TIMEOUT_MS / 1000}s limit`);
        timeoutErr.name = 'AbortError';
        attemptController.abort(timeoutErr);
      }, GEMINI_TIMEOUT_MS);

      let chunksReceived = 0;

      try {
        let rawText = '';

        if (wantsStream) {
          const stream = await ai.interactions.create(
            {
              model: TRIPORA_GEMINI_MODEL,
              input: prompt,
              system_instruction: systemInstruction,
              generation_config: {
                thinking_level: 'low',
                max_output_tokens: maxOutputTokens,
              },
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: itinerarySchema,
              },
              stream: true,
              store: false,
            },
            { signal: attemptController.signal, maxRetries: 0 }
          );

          let sentCreating = false;
          let sentOrganizing = false;
          let sentOverview = false;
          let emittedDaysCount = 0;
          let emittedTitle = '';

          for await (const ev of stream) {
            if (clientAbort.signal.aborted) {
              break;
            }
            if (ev.event_type === 'step.delta' && ev.delta?.type === 'text' && ev.delta.text) {
              chunksReceived += 1;
              rawText += ev.delta.text;

              if (!sentCreating) {
                sentCreating = true;
                sendSse(res, 'progress', {
                  stage: 'creating',
                  message: 'Creating your itinerary...',
                });
              }

              if (!emittedTitle) {
                const titleMatch = rawText.match(/"title"\s*:\s*"([^"\\]{3,80})"/);
                if (titleMatch) {
                  emittedTitle = titleMatch[1];
                  sendSse(res, 'partial', { title: emittedTitle });
                }
              }

              if (!sentOrganizing && rawText.includes('"days"')) {
                sentOrganizing = true;
                sendSse(res, 'progress', {
                  stage: 'organizing',
                  message: 'Organizing your destinations...',
                });
              }

              if (sentOrganizing) {
                const newlyParsedDays = extractCompletedDaysFromStreamBuffer(rawText, emittedDaysCount);
                for (const dayPreview of newlyParsedDays) {
                  emittedDaysCount += 1;
                  sendSse(res, 'partial', { day: dayPreview });
                }
              }

              if (
                !sentOverview &&
                (rawText.includes('"budget"') ||
                  rawText.includes('"suggestedStay"') ||
                  emittedDaysCount >= trip.daysCount)
              ) {
                sentOverview = true;
                sendSse(res, 'progress', {
                  stage: 'overview',
                  message: 'Preparing your trip overview...',
                });
              }
            }
          }
        } else {
          const interaction = await ai.interactions.create(
            {
              model: TRIPORA_GEMINI_MODEL,
              input: prompt,
              system_instruction: systemInstruction,
              generation_config: {
                thinking_level: 'low',
                max_output_tokens: maxOutputTokens,
              },
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: itinerarySchema,
              },
              store: false,
            },
            { signal: attemptController.signal, maxRetries: 0 }
          );
          rawText = interaction.output_text?.trim() || '';
        }

        clearTimeout(timeoutHandle);
        clientAbort.signal.removeEventListener('abort', onClientAbort);

        if (clientAbort.signal.aborted) {
          if (!res.writableEnded) res.end();
          return;
        }

        const trimmed = rawText.trim();
        if (!trimmed) {
          const emptyErr = new Error('The AI trip planner returned an empty response. Please try again.');
          lastError = emptyErr;
          if (attempt < MAX_TRANSIENT_RETRIES) {
            await new Promise((resolve) => setTimeout(resolve, backoffDelays[attempt]));
            continue;
          }
          if (wantsStream) {
            sendSse(res, 'error', { error: emptyErr.message, statusCode: 502 });
            res.end();
          } else {
            res.status(502).json({ error: emptyErr.message });
          }
          return;
        }

        let parsed: unknown;
        try {
          parsed = JSON.parse(trimmed);
        } catch {
          const parseErr = new Error('The AI trip planner returned an unreadable JSON format. Please try again.');
          lastError = parseErr;
          if (attempt < MAX_TRANSIENT_RETRIES && chunksReceived === 0) {
            await new Promise((resolve) => setTimeout(resolve, backoffDelays[attempt]));
            continue;
          }
          if (wantsStream) {
            sendSse(res, 'error', { error: parseErr.message, statusCode: 502 });
            res.end();
          } else {
            res.status(502).json({ error: parseErr.message });
          }
          return;
        }

        const checked = validateAndNormalizeItinerary(parsed, trip);
        if (!checked.ok) {
          if (wantsStream) {
            sendSse(res, 'error', { error: checked.error, statusCode: 502 });
            res.end();
          } else {
            res.status(502).json({ error: checked.error });
          }
          return;
        }

        const durationMs = Date.now() - startTimeMs;
        if (wantsStream) {
          sendSse(res, 'complete', {
            itinerary: checked.data,
            daysCount: trip.daysCount,
            durationMs,
          });
          res.end();
        } else {
          res.json({
            itinerary: checked.data,
            daysCount: trip.daysCount,
            durationMs,
          });
        }
        return;
      } catch (err: unknown) {
        clearTimeout(timeoutHandle);
        clientAbort.signal.removeEventListener('abort', onClientAbort);

        if (clientAbort.signal.aborted) {
          if (!res.writableEnded) res.end();
          return;
        }

        lastError = err;
        const classified = classifyGeminiError(err);

        // Retry only temporary errors (408, 429, 5xx) before any partial tokens have been sent.
        if (classified.retryable && attempt < MAX_TRANSIENT_RETRIES && chunksReceived === 0) {
          await new Promise((resolve) => setTimeout(resolve, backoffDelays[attempt]));
          continue;
        }

        if (wantsStream) {
          sendSse(res, 'error', {
            error: classified.clientMessage,
            statusCode: classified.statusCode,
          });
          res.end();
        } else {
          res.status(classified.statusCode).json({ error: classified.clientMessage });
        }
        return;
      }
    }

    const finalErr = classifyGeminiError(lastError);
    if (wantsStream) {
      sendSse(res, 'error', { error: finalErr.clientMessage, statusCode: finalErr.statusCode });
      res.end();
    } else {
      res.status(finalErr.statusCode).json({ error: finalErr.clientMessage });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tripora server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Tripora server:', err);
  process.exit(1);
});
