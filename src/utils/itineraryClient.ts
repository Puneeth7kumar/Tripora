import type { SelectedLocation, TravelStyle } from '../types/tripora';

export interface StreamDayPreview {
  dayNumber: number;
  title: string;
  locationLabel: string;
  stopsCount: number;
}

export interface StreamProgressCallbacks {
  onProgress?: (message: string, stage: string) => void;
  onPartialTitle?: (title: string) => void;
  onPartialDay?: (day: StreamDayPreview) => void;
}

export interface GenerateTripPayload {
  origin: string;
  destination: string;
  originLocation?: SelectedLocation | null;
  destinationLocation?: SelectedLocation | null;
  departDate: string;
  returnDate: string;
  travelers: number;
  totalBudget: number;
  style: TravelStyle;
  interests: string[];
  transport: string;
  accommodation: string;
  variationHint?: string;
}

export class RequestCancelledError extends Error {
  constructor(message = 'Trip generation was cancelled.') {
    super(message);
    this.name = 'RequestCancelledError';
  }
}

const CLIENT_TIMEOUT_MS = 55_000;

function assertValidGeneratedResponse(raw: unknown): {
  itinerary: Record<string, any>;
  daysCount: number;
  durationMs?: number;
} {
  if (!raw || typeof raw !== 'object') {
    throw new Error('The AI trip planner returned an empty response. Please try again.');
  }
  const obj = raw as Record<string, any>;
  const it = obj.itinerary;
  if (!it || typeof it !== 'object') {
    throw new Error('The generated itinerary data was missing. Please try again.');
  }
  if (typeof it.title !== 'string' || !it.title.trim()) {
    throw new Error('The generated itinerary is missing a trip title. Please try again.');
  }
  if (!Array.isArray(it.days) || it.days.length === 0) {
    throw new Error('The generated itinerary has no daily schedule. Please try again.');
  }
  const validDays = it.days.every(
    (d: any) =>
      d &&
      typeof d.title === 'string' &&
      d.title.trim() &&
      Array.isArray(d.stops) &&
      d.stops.length > 0 &&
      d.stops.every(
        (s: any) =>
          s &&
          typeof s.title === 'string' &&
          s.title.trim() &&
          typeof s.description === 'string' &&
          s.description.trim()
      )
  );
  if (!validDays) {
    throw new Error('Some generated daily activities were incomplete. Please retry.');
  }
  if (!it.budget?.totalLabel || !it.suggestedStay?.name || !it.transportation?.title) {
    throw new Error('Budget or stay/transit details were incomplete. Please retry.');
  }

  return {
    itinerary: it,
    daysCount: Number(obj.daysCount) || it.days.length,
    durationMs: typeof obj.durationMs === 'number' ? obj.durationMs : undefined,
  };
}

export async function generateItineraryStream(
  payload: GenerateTripPayload,
  externalSignal: AbortSignal,
  callbacks: StreamProgressCallbacks = {}
): Promise<{ itinerary: Record<string, any>; daysCount: number; durationMs?: number }> {
  const combinedController = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => combinedController.abort(externalSignal.reason);
  if (externalSignal.aborted) {
    throw new RequestCancelledError();
  }
  externalSignal.addEventListener('abort', onExternalAbort, { once: true });

  const timeoutHandle = window.setTimeout(() => {
    timedOut = true;
    combinedController.abort(new Error('Client timeout'));
  }, CLIENT_TIMEOUT_MS);

  try {
    const response = await fetch('/api/itinerary/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify(payload),
      signal: combinedController.signal,
    });

    const contentType = response.headers.get('content-type') || '';

    // Immediate validation / config JSON errors (400 / 503) or non-streaming JSON
    if (!contentType.includes('text/event-stream')) {
      let json: Record<string, any> | null = null;
      try {
        json = await response.json();
      } catch {
        json = null;
      }
      if (!response.ok) {
        throw new Error(
          json?.error || `Could not generate itinerary (status ${response.status}). Please try again.`
        );
      }
      return assertValidGeneratedResponse(json);
    }

    if (!response.body) {
      throw new Error('Streaming response body is unavailable. Please try again.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let completedPayload: unknown = null;
    let streamError: string | null = null;

    const processEventBlock = (block: string) => {
      const lines = block.split('\n');
      let eventName = 'message';
      const dataLines: string[] = [];
      for (const rawLine of lines) {
        const line = rawLine.replace(/\r$/, '');
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataLines.push(line.slice(5).trim());
        }
      }
      if (dataLines.length === 0) return;

      let parsedData: any = null;
      try {
        parsedData = JSON.parse(dataLines.join('\n'));
      } catch {
        return;
      }

      if (eventName === 'progress' && parsedData?.message) {
        callbacks.onProgress?.(String(parsedData.message), String(parsedData.stage || ''));
      } else if (eventName === 'partial') {
        if (typeof parsedData?.title === 'string') {
          callbacks.onPartialTitle?.(parsedData.title);
        }
        if (parsedData?.day) {
          callbacks.onPartialDay?.(parsedData.day as StreamDayPreview);
        }
      } else if (eventName === 'complete') {
        completedPayload = parsedData;
      } else if (eventName === 'error') {
        streamError = parsedData?.error || 'Unable to generate itinerary. Please try again.';
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let sepIndex = buffer.indexOf('\n\n');
      while (sepIndex !== -1) {
        const block = buffer.slice(0, sepIndex).trim();
        buffer = buffer.slice(sepIndex + 2);
        if (block) {
          processEventBlock(block);
        }
        sepIndex = buffer.indexOf('\n\n');
      }
    }

    if (buffer.trim()) {
      processEventBlock(buffer.trim());
    }

    if (streamError) {
      throw new Error(streamError);
    }

    if (!completedPayload) {
      throw new Error('The itinerary stream ended unexpectedly before finishing. Please retry.');
    }

    return assertValidGeneratedResponse(completedPayload);
  } catch (err: unknown) {
    if (externalSignal.aborted) {
      throw new RequestCancelledError();
    }
    if (timedOut || (err instanceof Error && err.name === 'AbortError')) {
      throw new Error(
        'Trip generation timed out after 55 seconds. Please try again or shorten the trip range.'
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutHandle);
    externalSignal.removeEventListener('abort', onExternalAbort);
  }
}
