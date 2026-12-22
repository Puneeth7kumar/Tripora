import { useEffect, useState } from 'react';
import type { TripItinerary } from '../types/tripora';
import { Button } from './ui';

interface ItineraryBudgetBreakdownProps {
  itinerary: TripItinerary;
  onBackToTimeline: () => void;
  onJumpToDay: (dayNumber: number) => void;
}

function parseCurrencyTotal(label: string, fallbackNumeric?: number): {
  symbol: string;
  amount: number;
  isUsd: boolean;
} {
  const isUsd = label.includes('$');
  const symbol = isUsd ? '$' : '₹';
  const digits = label.replace(/[^0-9.]/g, '');
  const parsed = Number(digits);
  if (Number.isFinite(parsed) && parsed > 0) {
    return { symbol, amount: Math.round(parsed), isUsd };
  }
  return {
    symbol,
    amount: Math.max(0, Math.round(fallbackNumeric || 0)),
    isUsd,
  };
}

function formatAmount(amount: number, symbol: string, isUsd: boolean): string {
  const locale = isUsd ? 'en-US' : 'en-IN';
  return `${symbol}${Math.round(Math.max(0, amount)).toLocaleString(locale)}`;
}

export function ItineraryBudgetBreakdown({
  itinerary,
  onBackToTimeline,
  onJumpToDay,
}: ItineraryBudgetBreakdownProps) {
  const [splitTravelers, setSplitTravelers] = useState<number>(
    Math.max(1, itinerary.travelers || 1)
  );

  useEffect(() => {
    setSplitTravelers(Math.max(1, itinerary.travelers || 1));
  }, [itinerary.id, itinerary.travelers]);

  const parsedTotal = parseCurrencyTotal(itinerary.budget.totalLabel, itinerary.totalBudget);
  const perPersonAmount =
    parsedTotal.amount > 0 ? Math.round(parsedTotal.amount / Math.max(1, splitTravelers)) : 0;
  const perDayAmount =
    parsedTotal.amount > 0
      ? Math.round(parsedTotal.amount / Math.max(1, itinerary.daysCount || 1))
      : 0;

  const pillars = [
    {
      id: 'stays',
      label: 'Stays & Lodging',
      amountLabel: itinerary.budget.staysLabel,
      pct: itinerary.budget.staysPct,
      icon: 'hotel',
      barClass: 'bg-accent',
      dotClass: 'bg-accent',
      context: itinerary.suggestedStay.name,
    },
    {
      id: 'transit',
      label: 'Transit & Transfers',
      amountLabel: itinerary.budget.transitLabel,
      pct: itinerary.budget.transitPct,
      icon: 'directions_car',
      barClass: 'bg-brass',
      dotClass: 'bg-brass',
      context: itinerary.transportation.title,
    },
    {
      id: 'dining',
      label: 'Dining & Cafes',
      amountLabel: itinerary.budget.diningLabel,
      pct: itinerary.budget.diningPct,
      icon: 'restaurant',
      barClass: 'bg-accent/55',
      dotClass: 'bg-accent/55',
      context: `Estimated across ${itinerary.daysCount} days`,
    },
    {
      id: 'activities',
      label: 'Activities & Entry',
      amountLabel: itinerary.budget.activitiesLabel,
      pct: itinerary.budget.activitiesPct,
      icon: 'confirmation_number',
      barClass: 'bg-border-strong',
      dotClass: 'bg-border-strong',
      context: 'Guided walks, sights & local experiences',
    },
  ];

  return (
    <div className="animate-tripora-fade-up flex flex-col gap-10">
      {/* Executive Cost Summary Card */}
      <section className="bg-surface border border-hairline rounded-2xl p-6 sm:p-8 lg:p-10 shadow-sm flex flex-col gap-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-7 border-b border-hairline">
          <div className="flex flex-col gap-2 max-w-2xl">
            <span className="font-label text-label-sm uppercase tracking-[0.14em] text-accent">
              Financial Itinerary Ledger
            </span>
            <h2 className="font-display text-display-md-mobile md:text-[36px] md:leading-[42px] tracking-[-0.02em] text-ink text-balance">
              Budget &amp; Cost Breakdown
            </h2>
            <p className="font-body text-body-md text-ink-secondary text-pretty">
              Illustrative cost distribution for {itinerary.title} ({itinerary.dateRangeLabel}) ·{' '}
              {itinerary.style} pace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onBackToTimeline}
              leftIcon={
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  view_agenda
                </span>
              }
            >
              Back to Day Timeline
            </Button>
          </div>
        </div>

        {/* 3-Column KPI Strip + Group Split Control */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm uppercase tracking-[0.1em] text-ink-muted">
              Estimated Trip Total
            </span>
            <span className="font-display text-[36px] leading-[42px] text-accent tabular-nums">
              {itinerary.budget.totalLabel}
            </span>
            <span className="font-body text-body-sm text-ink-secondary">
              Illustrative estimate · not live booking prices
            </span>
          </div>

          <div className="flex flex-col gap-1.5 md:border-l md:border-hairline md:pl-6">
            <span className="font-label text-label-sm uppercase tracking-[0.1em] text-ink-muted">
              Daily Pace Average
            </span>
            <span className="font-display text-[32px] leading-[38px] text-ink tabular-nums">
              {perDayAmount > 0
                ? formatAmount(perDayAmount, parsedTotal.symbol, parsedTotal.isUsd)
                : itinerary.budget.totalLabel}
            </span>
            <span className="font-body text-body-sm text-ink-secondary">
              Across {itinerary.daysCount} {itinerary.daysCount === 1 ? 'day' : 'days'} ·{' '}
              {itinerary.localDistanceLabel}
            </span>
          </div>

          <div className="flex flex-col gap-2 md:border-l md:border-hairline md:pl-6">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm uppercase tracking-[0.1em] text-ink-muted">
                Per Traveler Split
              </span>
              {splitTravelers !== itinerary.travelers && (
                <button
                  type="button"
                  onClick={() => setSplitTravelers(Math.max(1, itinerary.travelers || 1))}
                  className="font-label text-label-sm text-accent hover:underline cursor-pointer"
                >
                  Reset ({itinerary.travelers})
                </button>
              )}
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-display text-[32px] leading-[38px] text-ink tabular-nums">
                {perPersonAmount > 0
                  ? formatAmount(perPersonAmount, parsedTotal.symbol, parsedTotal.isUsd)
                  : itinerary.budget.totalLabel}
              </span>

              <div
                className="inline-flex items-center rounded-full border border-hairline bg-subtle p-0.5"
                role="group"
                aria-label="Simulate traveler split count"
              >
                <button
                  type="button"
                  aria-label="Decrease traveler split"
                  onClick={() => setSplitTravelers((prev) => Math.max(1, prev - 1))}
                  className="w-7 h-7 rounded-full inline-flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-surface transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    remove
                  </span>
                </button>
                <span className="px-2 font-mono text-label-md text-ink tabular-nums">
                  {splitTravelers}
                </span>
                <button
                  type="button"
                  aria-label="Increase traveler split"
                  onClick={() => setSplitTravelers((prev) => Math.min(12, prev + 1))}
                  className="w-7 h-7 rounded-full inline-flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-surface transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    add
                  </span>
                </button>
              </div>
            </div>
            <span className="font-body text-body-sm text-ink-secondary">
              Split across {splitTravelers} {splitTravelers === 1 ? 'traveler' : 'travelers'}
            </span>
          </div>
        </div>

        {/* Category Proportional Allocation Matrix */}
        <div className="pt-7 border-t border-hairline flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4">
            <span className="font-label text-label-sm uppercase tracking-[0.12em] text-ink-secondary">
              Category Share Overview
            </span>
            <span className="font-mono text-label-sm text-ink-muted tabular-nums">
              Stays · Transit · Dining · Activities
            </span>
          </div>

          <div
            className="w-full h-3 rounded-full bg-subtle overflow-hidden flex gap-0.5"
            aria-hidden="true"
          >
            {pillars.map((pillar) => (
              <div
                key={pillar.id}
                className={`h-full transition-all duration-300 ${pillar.barClass}`}
                style={{ width: `${pillar.pct}%` }}
              />
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 pt-2">
            {pillars.map((pillar) => (
              <div
                key={pillar.id}
                className="flex flex-col gap-2 pt-3 border-t border-hairline"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${pillar.dotClass}`} aria-hidden="true" />
                    <span className="font-label text-label-md text-ink truncate">
                      {pillar.label}
                    </span>
                  </div>
                  <span className="font-mono text-label-sm text-ink-muted tabular-nums shrink-0">
                    {pillar.pct}%
                  </span>
                </div>
                <span className="font-mono text-headline-sm text-ink tabular-nums">
                  {pillar.amountLabel}
                </span>
                <p className="font-body text-body-sm text-ink-secondary line-clamp-2">
                  {pillar.context}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Day-by-Day Cost Ledger */}
      <section className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm uppercase tracking-[0.14em] text-accent">
              Daily Cost Schedule
            </span>
            <h3 className="font-display text-display-md-mobile md:text-[30px] md:leading-[36px] text-ink">
              Day-by-day expense ledger
            </h3>
          </div>
          <span className="font-mono text-label-md text-ink-muted tabular-nums">
            {itinerary.days.length} scheduled {itinerary.days.length === 1 ? 'day' : 'days'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {itinerary.days.map((day) => (
            <article
              key={day.dayNumber}
              className="bg-surface border border-hairline rounded-2xl p-6 sm:p-7 shadow-xs flex flex-col gap-5"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-hairline">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm uppercase tracking-[0.12em] text-accent">
                    {day.dateLabel} · {day.locationLabel}
                  </span>
                  <h4 className="font-display text-[22px] leading-[28px] text-ink">
                    {day.title}
                  </h4>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  {day.dailyBudget && (
                    <span className="font-mono text-title-lg text-accent tabular-nums">
                      {day.dailyBudget.totalLabel}
                    </span>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onJumpToDay(day.dayNumber)}
                    rightIcon={
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    }
                  >
                    Inspect Day {day.dayNumber}
                  </Button>
                </div>
              </div>

              {day.dailyBudget && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-hairline">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-sm uppercase tracking-wider text-ink-muted">
                      Stays
                    </span>
                    <span className="font-mono text-mono-md text-ink tabular-nums">
                      {day.dailyBudget.staysLabel}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-sm uppercase tracking-wider text-ink-muted">
                      Transit
                    </span>
                    <span className="font-mono text-mono-md text-ink tabular-nums">
                      {day.dailyBudget.transitLabel}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-sm uppercase tracking-wider text-ink-muted">
                      Dining
                    </span>
                    <span className="font-mono text-mono-md text-ink tabular-nums">
                      {day.dailyBudget.diningLabel}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-sm uppercase tracking-wider text-ink-muted">
                      Activities
                    </span>
                    <span className="font-mono text-mono-md text-ink tabular-nums">
                      {day.dailyBudget.activitiesLabel}
                    </span>
                  </div>
                </div>
              )}

              {/* Itemized Stop Cost Rows */}
              <div className="divide-y divide-hairline">
                {day.stops.map((stop) => (
                  <div
                    key={stop.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span className="font-mono text-label-md text-ink-muted tabular-nums shrink-0">
                        {stop.time}
                      </span>
                      <span className="font-body text-body-md text-ink truncate">
                        {stop.title}
                      </span>
                    </div>
                    <span className="font-mono text-mono-md text-ink-secondary tabular-nums shrink-0">
                      {stop.costLabel}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Stay & Transit Reference Notes */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface border border-hairline rounded-2xl p-6 shadow-xs flex flex-col gap-2">
          <div className="flex items-center gap-2 text-accent">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              hotel
            </span>
            <span className="font-label text-label-sm uppercase tracking-[0.1em]">
              Suggested Stay Basis
            </span>
          </div>
          <h4 className="font-display text-title-lg text-ink">{itinerary.suggestedStay.name}</h4>
          <p className="font-body text-body-sm text-ink-secondary text-pretty">
            {itinerary.suggestedStay.details}
          </p>
        </div>

        <div className="bg-surface border border-hairline rounded-2xl p-6 shadow-xs flex flex-col gap-2">
          <div className="flex items-center gap-2 text-accent">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              directions_car
            </span>
            <span className="font-label text-label-sm uppercase tracking-[0.1em]">
              Transportation Basis
            </span>
          </div>
          <h4 className="font-display text-title-lg text-ink">{itinerary.transportation.title}</h4>
          <p className="font-body text-body-sm text-ink-secondary text-pretty">
            {itinerary.transportation.details}
          </p>
        </div>
      </section>
    </div>
  );
}
