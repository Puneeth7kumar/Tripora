import type { Express, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const EXPLORE_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const EXPLORE_TIMEOUT_MS = 35_000;

interface DiscoverBody {
  origin?: unknown;
  originCity?: unknown;
  originState?: unknown;
  originCountry?: unknown;
  originLat?: unknown;
  originLng?: unknown;
  durationDays?: unknown;
  travelDate?: unknown;
  adults?: unknown;
  children?: unknown;
  groupType?: unknown;
  transport?: unknown;
  budgetInr?: unknown;
  budgetFlexible?: unknown;
  flexibleRangePct?: unknown;
  interests?: unknown;
  preferences?: unknown;
}

interface ValidatedDiscoverParams {
  origin: string;
  originState?: string;
  originCountry?: string;
  originLat: number;
  originLng: number;
  durationDays: number;
  travelDate: string;
  adults: number;
  children: number;
  totalTravellers: number;
  groupType: string;
  transport: string;
  budgetInr: number;
  budgetFlexible: boolean;
  flexibleRangePct: number;
  interests: string[];
  preferences: string[];
}

function sanitizeStringArray(raw: unknown, maxItems = 15): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, maxItems);
}

function validateDiscoverBody(
  raw: unknown
): { ok: true; data: ValidatedDiscoverParams } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Invalid discovery request payload.' };
  }
  const b = raw as DiscoverBody;
  const origin = typeof b.origin === 'string' ? b.origin.trim().slice(0, 160) : '';
  if (origin.length < 2) {
    return { ok: false, error: 'Please select a valid starting location.' };
  }

  const originLat = Number(b.originLat);
  const originLng = Number(b.originLng);
  if (
    !Number.isFinite(originLat) ||
    !Number.isFinite(originLng) ||
    Math.abs(originLat) > 90 ||
    Math.abs(originLng) > 180
  ) {
    return { ok: false, error: 'Starting location coordinates are missing. Please re-select from autocomplete.' };
  }

  const durationDays = Number(b.durationDays);
  if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 7) {
    return { ok: false, error: 'Trip duration must be between 1 and 7 days.' };
  }

  const travelDate = typeof b.travelDate === 'string' ? b.travelDate.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) {
    return { ok: false, error: 'Please select a valid travel date (YYYY-MM-DD).' };
  }

  const adults = Number(b.adults);
  const children = Number(b.children);
  if (!Number.isInteger(adults) || adults < 1 || adults > 12) {
    return { ok: false, error: 'Adults must be between 1 and 12.' };
  }
  if (!Number.isInteger(children) || children < 0 || children > 8) {
    return { ok: false, error: 'Children must be between 0 and 8.' };
  }

  const groupType = typeof b.groupType === 'string' ? b.groupType.trim().slice(0, 40) : '';
  const transport = typeof b.transport === 'string' ? b.transport.trim().slice(0, 40) : '';
  if (!groupType || !transport) {
    return { ok: false, error: 'Please select travel group type and transportation mode.' };
  }

  const budgetInr = Number(b.budgetInr);
  if (!Number.isFinite(budgetInr) || budgetInr < 500 || budgetInr > 1_000_000) {
    return { ok: false, error: 'Please provide a realistic total trip budget in INR.' };
  }

  const interests = sanitizeStringArray(b.interests, 13);
  if (interests.length === 0) {
    return { ok: false, error: 'Please select at least one travel interest.' };
  }
  const preferences = sanitizeStringArray(b.preferences, 8);

  return {
    ok: true,
    data: {
      origin,
      originState: typeof b.originState === 'string' ? b.originState.trim().slice(0, 80) : undefined,
      originCountry:
        typeof b.originCountry === 'string' ? b.originCountry.trim().slice(0, 80) : undefined,
      originLat,
      originLng,
      durationDays,
      travelDate,
      adults,
      children,
      totalTravellers: adults + children,
      groupType,
      transport,
      budgetInr: Math.round(budgetInr),
      budgetFlexible: Boolean(b.budgetFlexible),
      flexibleRangePct: Math.min(50, Math.max(0, Number(b.flexibleRangePct) || 20)),
      interests,
      preferences,
    },
  };
}

const discoverCandidatesSchema = {
  type: 'object',
  properties: {
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          searchQuery: {
            type: 'string',
            description:
              'Specific real geographic destination query for Google Places Text Search, e.g. "Kudremukh, Karnataka" or "Bekal Fort, Kerala".',
          },
          displayHint: {
            type: 'string',
            description: 'Short readable destination title.',
          },
          category: {
            type: 'string',
            description: 'Primary trip theme such as "Waterfalls & Rainforest" or "Coastal & Beaches".',
          },
          attractionKeywords: {
            type: 'array',
            items: { type: 'string' },
            description: '2 short Places search keywords for key attractions at this destination.',
          },
          roadTripNote: {
            type: 'string',
            description:
              '1 concise sentence on road scenery or getaway vibe. Do NOT include invented km, minutes, or prices.',
          },
          highlights: {
            type: 'array',
            items: { type: 'string' },
            description: '2 to 3 brief highlight themes.',
          },
        },
        required: [
          'searchQuery',
          'displayHint',
          'category',
          'attractionKeywords',
          'roadTripNote',
          'highlights',
        ],
      },
    },
  },
  required: ['candidates'],
};

const curateSchema = {
  type: 'object',
  properties: {
    curations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          placeId: { type: 'string' },
          recommendationLabel: {
            type: 'string',
            description:
              'Short badge label such as "Best for Families", "Best One-Day Trip", "Best Nature Experience", "Best Scenic Drive", or "Best Budget Trip".',
          },
          bestSuitedFor: {
            type: 'string',
            description: 'Concise audience fit label, e.g. "Families & nature seekers".',
          },
          shortDescription: {
            type: 'string',
            description: '1 crisp editorial sentence under 20 words.',
          },
          whyRecommended: {
            type: 'string',
            description:
              '1-2 grounded sentences explaining why this destination fits the travellers, duration, budget, and interests.',
          },
          recommendedDepartureTime: {
            type: 'string',
            description: 'Recommended departure window e.g. "06:30 AM".',
          },
        },
        required: [
          'placeId',
          'recommendationLabel',
          'bestSuitedFor',
          'shortDescription',
          'whyRecommended',
          'recommendedDepartureTime',
        ],
      },
    },
  },
  required: ['curations'],
};

const enrichStopsSchema = {
  type: 'object',
  properties: {
    stops: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          placeId: { type: 'string' },
          whyRecommended: {
            type: 'string',
            description: '1 concise sentence grounded in place category & user interests.',
          },
          recommendedDurationMin: {
            type: 'integer',
            description: 'Realistic visit duration in minutes (between 30 and 150).',
          },
          entryFeeNote: {
            type: 'string',
            description:
              'Transparent fee note such as "Fee unverified — check on site" or "Typically free public spot (unverified)". Never claim live verified ticket prices.',
          },
          estimatedTicketPerPersonInr: {
            type: 'integer',
            description: 'Conservative illustrative INR ticket estimate per person (0 if typically free).',
          },
        },
        required: [
          'placeId',
          'whyRecommended',
          'recommendedDurationMin',
          'entryFeeNote',
          'estimatedTicketPerPersonInr',
        ],
      },
    },
  },
  required: ['stops'],
};

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: EXPLORE_TIMEOUT_MS,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function mapExploreGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();
  if (lower.includes('429') || lower.includes('resource_exhausted')) {
    return {
      status: 429,
      message: 'AI discovery is temporarily busy (rate limit reached). Please wait a moment and retry.',
    };
  }
  if (lower.includes('401') || lower.includes('403') || lower.includes('api key')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('timeout') || lower.includes('aborted')) {
    return { status: 408, message: 'Discovery request timed out. Please try again.' };
  }
  return { status: 502, message: 'Unable to complete AI trip discovery right now. Please try again.' };
}

export function registerExploreRoutes(app: Express): void {
  // Stage 1: Generate diverse candidate search queries near the starting location
  app.post('/api/explore/discover', async (req: Request, res: Response) => {
    const validation = validateDiscoverBody(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets.',
      });
      return;
    }

    const p = validation.data;
    const radiusGuidance =
      p.durationDays === 1
        ? p.preferences.includes('Less driving')
          ? 'within ~25 to 120 km (~1 to 2.5 hours one-way)'
          : 'within ~40 to 180 km (~1.2 to 4 hours one-way)'
        : p.durationDays === 2
          ? 'within ~80 to 300 km (~2 to 6 hours one-way)'
          : 'within ~100 to 420 km (~2.5 to 8 hours one-way)';

    const systemInstruction =
      'You are Tripora Explore, a regional road-trip strategist. Suggest real nearby destinations matching geography, travel duration, transport mode, group type, and interests. NEVER fabricate coordinates, exact km distances, travel minutes, opening hours, ratings, or prices. Return valid JSON only.';

    const prompt = [
      `Propose 5 diverse, real road-trip/getaway destinations starting from ${p.origin} (${p.originLat.toFixed(3)}, ${p.originLng.toFixed(3)}).`,
      `Target driving range for ${p.durationDays} day(s): ${radiusGuidance}.`,
      `Travel date: ${p.travelDate}. Group: ${p.groupType} (${p.adults} adults, ${p.children} children).`,
      `Transport: ${p.transport}. Budget target: ₹${p.budgetInr.toLocaleString('en-IN')}${p.budgetFlexible ? ` (flexible +${p.flexibleRangePct}%)` : ''}.`,
      `Interests: ${p.interests.join(', ')}. Preferences: ${p.preferences.join(', ') || 'Balanced'}.`,
      `Rules:`,
      `- Exclude ${p.origin} itself; each destination must be a distinct nearby town, hill station, waterfall region, beach town, heritage town, or wildlife reserve.`,
      `- Include a thoughtful mix of well-known favorites and scenic lesser-crowded spots.`,
      `- "searchQuery" must resolve cleanly in Google Places Text Search (e.g. "Place Name, State/Region").`,
    ].join('\n');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('Timeout')), EXPLORE_TIMEOUT_MS);

    try {
      const interaction = await ai.interactions.create(
        {
          model: EXPLORE_GEMINI_MODEL,
          input: prompt,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: 'low',
            max_output_tokens: 1400,
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: discoverCandidatesSchema,
          },
          store: false,
        },
        { signal: controller.signal, maxRetries: 1 }
      );
      clearTimeout(timer);

      const rawText = interaction.output_text?.trim() || '';
      const parsed = JSON.parse(rawText) as { candidates?: unknown[] };
      const candidates = Array.isArray(parsed.candidates) ? parsed.candidates.slice(0, 6) : [];
      if (candidates.length === 0) {
        res.status(502).json({ error: 'No destination ideas were generated. Please try again.' });
        return;
      }

      res.json({ candidates });
    } catch (err) {
      clearTimeout(timer);
      const mapped = mapExploreGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Stage 2: Rank & curate verified Google Maps destinations (strictly grounded)
  app.post('/api/explore/curate', async (req: Request, res: Response) => {
    const body = req.body as {
      request?: unknown;
      verifiedDestinations?: unknown;
    };

    const validation = validateDiscoverBody(body?.request);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const verified = Array.isArray(body?.verifiedDestinations)
      ? body.verifiedDestinations.slice(0, 8)
      : [];
    if (verified.length === 0) {
      res.status(400).json({ error: 'No verified destinations provided for curation.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured.' });
      return;
    }

    const p = validation.data;
    const compactPlaces = verified.map((item) => {
      const rec = item as Record<string, unknown>;
      return {
        placeId: String(rec.placeId || ''),
        name: String(rec.name || ''),
        shortAddress: String(rec.shortAddress || ''),
        category: String(rec.category || ''),
        distanceKm: Number(rec.distanceKm || 0),
        oneWayDurationMin: Number(rec.oneWayDurationMin || 0),
        attractionsCount: Number(rec.attractionsCount || 0),
        estimatedTotalBudgetInr: Number(rec.estimatedTotalBudgetInr || 0),
      };
    });

    const systemInstruction =
      'You are Tripora Explore. Write grounded recommendations strictly using the verified distances, travel times, and places provided. NEVER invent ratings, popularity scores, exact ticket prices, or live weather.';

    const prompt = [
      `Travellers: ${p.groupType} (${p.adults} adults, ${p.children} children), ${p.durationDays} day(s) on ${p.travelDate}, via ${p.transport}.`,
      `Budget target: ₹${p.budgetInr.toLocaleString('en-IN')}. Interests: ${p.interests.join(', ')}. Preferences: ${p.preferences.join(', ') || 'Balanced'}.`,
      `Verified destinations from Google Maps:`,
      JSON.stringify(compactPlaces),
      `Order them from best fit to least fit and return one curation entry per placeId.`,
    ].join('\n');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('Timeout')), EXPLORE_TIMEOUT_MS);

    try {
      const interaction = await ai.interactions.create(
        {
          model: EXPLORE_GEMINI_MODEL,
          input: prompt,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: 'low',
            max_output_tokens: 1500,
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: curateSchema,
          },
          store: false,
        },
        { signal: controller.signal, maxRetries: 1 }
      );
      clearTimeout(timer);

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
        curations?: unknown[];
      };
      res.json({ curations: Array.isArray(parsed.curations) ? parsed.curations : [] });
    } catch (err) {
      clearTimeout(timer);
      const mapped = mapExploreGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Stage 3: Enrich verified Trip Details stops with realistic visit durations & editorial notes
  app.post('/api/explore/enrich-stops', async (req: Request, res: Response) => {
    const body = req.body as {
      destinationName?: unknown;
      groupType?: unknown;
      interests?: unknown;
      stops?: unknown;
    };

    const destinationName =
      typeof body?.destinationName === 'string' ? body.destinationName.trim().slice(0, 120) : '';
    const stops = Array.isArray(body?.stops) ? body.stops.slice(0, 18) : [];
    if (!destinationName || stops.length === 0) {
      res.status(400).json({ error: 'Destination and verified stops are required.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured.' });
      return;
    }

    const compactStops = stops.map((s) => {
      const r = s as Record<string, unknown>;
      return {
        placeId: String(r.placeId || ''),
        name: String(r.name || ''),
        kind: String(r.kind || ''),
        categoryLabel: String(r.categoryLabel || ''),
      };
    });

    const systemInstruction =
      'You are Tripora Explore. For each verified Google Place stop, suggest a realistic visit duration (minutes) and 1 concise reason to visit. NEVER claim live verified ticket prices; label entryFeeNote as unverified/illustrative.';

    const prompt = [
      `Destination: ${destinationName}. Group: ${String(body?.groupType || 'Travellers')}.`,
      `Interests: ${sanitizeStringArray(body?.interests, 13).join(', ') || 'General sightseeing'}.`,
      `Verified places: ${JSON.stringify(compactStops)}`,
    ].join('\n');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('Timeout')), EXPLORE_TIMEOUT_MS);

    try {
      const interaction = await ai.interactions.create(
        {
          model: EXPLORE_GEMINI_MODEL,
          input: prompt,
          system_instruction: systemInstruction,
          generation_config: {
            thinking_level: 'low',
            max_output_tokens: 1800,
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: enrichStopsSchema,
          },
          store: false,
        },
        { signal: controller.signal, maxRetries: 1 }
      );
      clearTimeout(timer);

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
        stops?: unknown[];
      };
      res.json({ stops: Array.isArray(parsed.stops) ? parsed.stops : [] });
    } catch (err) {
      clearTimeout(timer);
      const mapped = mapExploreGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });
}
