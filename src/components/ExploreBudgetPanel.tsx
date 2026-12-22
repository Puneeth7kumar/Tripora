import { useMemo, useState } from 'react';
import type {
  ExploreBudgetCategoryKey,
  ExploreFuelConfig,
  ExploreSearchRequest,
  FuelType,
} from '../types/explore';
import { formatInr, type ComputedExploreBudget } from '../utils/exploreBudget';
import { Button } from './ui';

interface ExploreBudgetPanelProps {
  request: ExploreSearchRequest;
  budget: ComputedExploreBudget;
  fuelConfig: ExploreFuelConfig;
  showFuelControls: boolean;
  onFuelTypeChange: (fuelType: FuelType) => void;
  onFuelConfigChange: (updater: (prev: ExploreFuelConfig) => ExploreFuelConfig) => void;
  onOverrideAmount: (key: ExploreBudgetCategoryKey, rawVal: string) => void;
  onToggleConfirmed: (key: ExploreBudgetCategoryKey, currentConfirmed: boolean) => void;
  onResetCategory: (key: ExploreBudgetCategoryKey) => void;
  onResetAllOverrides: () => void;
}

type LedgerFilter = 'all' | 'confirmed' | 'estimated' | 'edited';

export function ExploreBudgetPanel({
  request,
  budget,
  fuelConfig,
  showFuelControls,
  onFuelTypeChange,
  onFuelConfigChange,
  onOverrideAmount,
  onToggleConfirmed,
  onResetCategory,
  onResetAllOverrides,
}: ExploreBudgetPanelProps) {
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('all');

  const hasAnyEdits = budget.categories.some((c) => c.isEdited);

  const groupedBreakdown = useMemo(() => {
    const byKey = new Map(budget.categories.map((c) => [c.key, c.amountInr]));
    const transport =
      (byKey.get('fuelOrTransport') || 0) +
      (byKey.get('tolls') || 0) +
      (byKey.get('parking') || 0);
    const dining =
      (byKey.get('breakfast') || 0) +
      (byKey.get('lunch') || 0) +
      (byKey.get('dinner') || 0) +
      (byKey.get('snacks') || 0);
    const stays = byKey.get('accommodation') || 0;
    const activitiesAndBuffer = (byKey.get('tickets') || 0) + (byKey.get('misc') || 0);

    const safeTotal = Math.max(1, budget.totalInr);
    return [
      {
        id: 'transport',
        label: 'Transit, Fuel & Tolls',
        amountInr: transport,
        pct: Math.round((transport / safeTotal) * 100),
        barClass: 'bg-accent',
        dotClass: 'bg-accent',
      },
      {
        id: 'dining',
        label: 'Meals & Cafes',
        amountInr: dining,
        pct: Math.round((dining / safeTotal) * 100),
        barClass: 'bg-brass',
        dotClass: 'bg-brass',
      },
      {
        id: 'stays',
        label: 'Accommodation',
        amountInr: stays,
        pct: Math.round((stays / safeTotal) * 100),
        barClass: 'bg-accent/55',
        dotClass: 'bg-accent/55',
      },
      {
        id: 'activities',
        label: 'Entry Tickets & Buffer',
        amountInr: activitiesAndBuffer,
        pct: Math.max(0, 100 - Math.round((transport / safeTotal) * 100) - Math.round((dining / safeTotal) * 100) - Math.round((stays / safeTotal) * 100)),
        barClass: 'bg-border-strong',
        dotClass: 'bg-border-strong',
      },
    ];
  }, [budget]);

  const confirmedPct =
    budget.totalInr > 0
      ? Math.min(100, Math.round((budget.confirmedTotalInr / budget.totalInr) * 100))
      : 0;

  const perDayInr = Math.round(budget.totalInr / Math.max(1, request.durationDays));

  const filteredCategories = useMemo(() => {
    if (ledgerFilter === 'confirmed') return budget.categories.filter((c) => c.confirmed);
    if (ledgerFilter === 'estimated') return budget.categories.filter((c) => !c.confirmed);
    if (ledgerFilter === 'edited') return budget.categories.filter((c) => c.isEdited);
    return budget.categories;
  }, [budget.categories, ledgerFilter]);

  const counts = useMemo(
    () => ({
      all: budget.categories.length,
      confirmed: budget.categories.filter((c) => c.confirmed).length,
      estimated: budget.categories.filter((c) => !c.confirmed).length,
      edited: budget.categories.filter((c) => c.isEdited).length,
    }),
    [budget.categories]
  );

  return (
    <section
      id="explore-budget-breakdown"
      aria-labelledby="explore-budget-heading"
      className="bg-surface border border-hairline rounded-2xl p-6 sm:p-8 lg:p-10 shadow-sm"
    >
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-7 border-b border-hairline">
        <div className="flex flex-col gap-1.5 max-w-2xl">
          <span className="font-label text-label-sm uppercase tracking-[0.16em] text-accent">
            Interactive Cost Planner
          </span>
          <h3
            id="explore-budget-heading"
            className="font-display text-display-md-mobile md:text-[32px] md:leading-[38px] tracking-[-0.018em] text-ink text-balance"
          >
            Budget &amp; Cost Breakdown
          </h3>
          <p className="font-body text-body-md text-ink-secondary text-pretty">
            Adjust vehicle fuel assumptions, override any line item, or mark expenses as confirmed as you lock in bookings.
          </p>
        </div>

        {hasAnyEdits && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetAllOverrides}
            leftIcon={
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                restart_alt
              </span>
            }
          >
            Reset all custom edits
          </Button>
        )}
      </div>

      {/* 12-Column Budget Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pt-8 items-start">
        {/* Left 5 Columns: Cost Summary & Allocation Dossier */}
        <div className="lg:col-span-5 flex flex-col gap-6 lg:sticky lg:top-24">
          {/* Primary Totals */}
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm uppercase tracking-[0.12em] text-ink-muted">
              Total Estimated Trip Spend
            </span>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="font-display text-[36px] leading-[42px] md:text-[42px] md:leading-[48px] text-accent tabular-nums">
                {formatInr(budget.totalInr)}
              </span>
              <span className="font-mono text-label-md text-ink-secondary tabular-nums">
                Target {formatInr(budget.targetBudgetInr)}
                {request.budgetFlexible ? ` (flex up to ${formatInr(budget.effectiveMaxBudgetInr)})` : ''}
              </span>
            </div>

            {/* Per-person & Per-day unboxed ledger */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 font-mono text-mono-md text-ink tabular-nums">
              <span>
                {formatInr(budget.perPersonInr)}{' '}
                <span className="font-body text-body-sm text-ink-secondary">/ person</span>
              </span>
              <span className="text-ink-muted" aria-hidden="true">
                ·
              </span>
              <span>
                {formatInr(perDayInr)}{' '}
                <span className="font-body text-body-sm text-ink-secondary">/ day</span>
              </span>
              <span className="text-ink-muted" aria-hidden="true">
                ·
              </span>
              <span className="font-body text-body-sm text-ink-secondary">
                {request.totalTravellers} {request.totalTravellers === 1 ? 'traveller' : 'travellers'}
              </span>
            </div>
          </div>

          {/* Target Budget Status Row */}
          <div
            className={`px-4 py-3 rounded-xl border flex items-center gap-2.5 ${
              budget.status === 'over'
                ? 'bg-status-warning-soft border-status-warning/30 text-status-warning'
                : 'bg-status-success-soft border-status-success/25 text-status-success'
            }`}
          >
            <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
              {budget.status === 'over' ? 'warning' : 'check_circle'}
            </span>
            <span className="font-label text-label-md">{budget.statusLabel}</span>
          </div>

          {/* 4-Group Proportional Allocation Bar */}
          <div className="pt-5 border-t border-hairline flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm uppercase tracking-[0.1em] text-ink-secondary">
                Cost Allocation
              </span>
              <span className="font-mono text-label-sm text-ink-muted tabular-nums">
                100% total share
              </span>
            </div>

            <div
              className="w-full h-2.5 rounded-full bg-subtle overflow-hidden flex gap-0.5"
              aria-hidden="true"
            >
              {groupedBreakdown.map((group) => (
                <div
                  key={group.id}
                  className={`h-full transition-all duration-300 ${group.barClass}`}
                  style={{ width: `${Math.max(group.amountInr > 0 ? 3 : 0, group.pct)}%` }}
                />
              ))}
            </div>

            <div className="flex flex-col divide-y divide-hairline">
              {groupedBreakdown.map((group) => (
                <div key={group.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${group.dotClass}`} aria-hidden="true" />
                    <span className="font-body text-body-sm text-ink truncate">{group.label}</span>
                  </div>
                  <div className="flex items-baseline gap-3 shrink-0 font-mono tabular-nums">
                    <span className="text-label-sm text-ink-muted">{group.pct}%</span>
                    <span className="text-mono-md text-ink font-medium min-w-[76px] text-right">
                      {formatInr(group.amountInr)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Confirmed vs Estimated Lock-In Meter */}
          <div className="pt-5 border-t border-hairline flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm uppercase tracking-[0.1em] text-ink-secondary">
                Confirmed vs. Estimated
              </span>
              <span className="font-mono text-label-md text-accent tabular-nums">
                {confirmedPct}% locked in
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-subtle overflow-hidden" aria-hidden="true">
              <div
                className="h-full bg-accent transition-all duration-300 ease-out"
                style={{ width: `${confirmedPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-4 font-mono text-label-md tabular-nums">
              <span className="text-ink">
                Confirmed: <span className="text-accent">{formatInr(budget.confirmedTotalInr)}</span>
              </span>
              <span className="text-ink-secondary">
                Remaining est.: {formatInr(budget.estimatedTotalInr)}
              </span>
            </div>
          </div>
        </div>

        {/* Right 7 Columns: Fuel Assumptions & 10-Row Cost Ledger */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Vehicle Fuel Configurator */}
          {showFuelControls && (
            <div className="p-4 sm:p-5 rounded-xl bg-subtle border border-hairline flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-ink">
                  <span className="material-symbols-outlined text-[18px] text-accent" aria-hidden="true">
                    local_gas_station
                  </span>
                  <span className="font-label text-label-md font-semibold">
                    Vehicle fuel assumptions ({request.transport})
                  </span>
                </div>
                <span className="font-mono text-label-sm text-ink-muted">
                  Auto-updates fuel line item
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="fuel-type-select"
                    className="font-label text-label-sm text-ink-secondary block mb-1"
                  >
                    Fuel type
                  </label>
                  <select
                    id="fuel-type-select"
                    value={fuelConfig.fuelType}
                    onChange={(e) => onFuelTypeChange(e.target.value as FuelType)}
                    className="w-full min-h-[38px] rounded-DEFAULT border border-hairline bg-surface px-3 py-1.5 font-body text-body-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  >
                    <option className="bg-surface text-ink" value="Petrol">
                      Petrol
                    </option>
                    <option className="bg-surface text-ink" value="Diesel">
                      Diesel
                    </option>
                    <option className="bg-surface text-ink" value="CNG">
                      CNG
                    </option>
                    <option className="bg-surface text-ink" value="EV">
                      EV
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="fuel-mileage-input"
                    className="font-label text-label-sm text-ink-secondary block mb-1"
                  >
                    Mileage ({fuelConfig.fuelType === 'EV' ? 'km/kWh' : 'km/L'})
                  </label>
                  <input
                    id="fuel-mileage-input"
                    type="number"
                    min={1}
                    max={150}
                    value={fuelConfig.mileageKmPerUnit}
                    onChange={(e) =>
                      onFuelConfigChange((prev) => ({
                        ...prev,
                        mileageKmPerUnit: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="w-full min-h-[38px] rounded-DEFAULT border border-hairline bg-surface px-3 py-1.5 font-mono text-body-sm text-ink tabular-nums focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="fuel-price-input"
                    className="font-label text-label-sm text-ink-secondary block mb-1"
                  >
                    Price (₹)
                  </label>
                  <input
                    id="fuel-price-input"
                    type="number"
                    min={1}
                    max={500}
                    value={fuelConfig.fuelPriceInrPerUnit}
                    onChange={(e) =>
                      onFuelConfigChange((prev) => ({
                        ...prev,
                        fuelPriceInrPerUnit: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="w-full min-h-[38px] rounded-DEFAULT border border-hairline bg-surface px-3 py-1.5 font-mono text-body-sm text-ink tabular-nums focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              </div>

              <p className="font-body text-body-sm text-ink-secondary">
                {budget.fuelSummaryNote}
              </p>
            </div>
          )}

          {/* Ledger Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter cost line items"
              className="inline-flex flex-wrap items-center gap-1.5"
            >
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'confirmed', label: `Confirmed (${counts.confirmed})` },
                  { id: 'estimated', label: `Estimated (${counts.estimated})` },
                  ...(counts.edited > 0 ? [{ id: 'edited', label: `Edited (${counts.edited})` }] : []),
                ] as Array<{ id: LedgerFilter; label: string }>
              ).map((tab) => {
                const active = ledgerFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLedgerFilter(tab.id)}
                    className={`rounded-full px-3 py-1.5 font-label text-label-md transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-accent text-accent-ink'
                        : 'bg-subtle text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <span className="font-body text-body-sm text-ink-muted">
              Illustrative INR estimates
            </span>
          </div>

          {/* Interactive 10-Category Ledger */}
          {filteredCategories.length === 0 ? (
            <div className="py-10 px-6 rounded-xl bg-subtle/60 border border-hairline text-center flex flex-col items-center gap-3">
              <p className="font-body text-body-md text-ink-secondary">
                No cost items currently match this filter.
              </p>
              <Button type="button" variant="outline" size="sm" onClick={() => setLedgerFilter('all')}>
                Show all items
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-hairline border-t border-b border-hairline">
              {filteredCategories.map((cat) => {
                const sharePct =
                  budget.totalInr > 0
                    ? Math.round((cat.amountInr / budget.totalInr) * 100)
                    : 0;

                return (
                  <div
                    key={cat.key}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-5"
                  >
                    <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="font-title text-title-md font-semibold text-ink">
                          {cat.label}
                        </span>
                        <span className="font-mono text-label-sm text-ink-muted tabular-nums">
                          {sharePct}% share
                        </span>
                        {cat.isEdited && (
                          <span className="font-label text-label-sm text-brass">
                            Custom
                          </span>
                        )}
                      </div>
                      <p className="font-body text-body-sm text-ink-secondary text-pretty">
                        {cat.note}
                      </p>
                      <div
                        className="w-full max-w-[180px] h-1 rounded-full bg-subtle overflow-hidden mt-0.5"
                        aria-hidden="true"
                      >
                        <div
                          className={`h-full transition-all duration-300 ${
                            cat.confirmed ? 'bg-accent' : 'bg-border-strong'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(cat.amountInr > 0 ? 4 : 0, sharePct))}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                      <button
                        type="button"
                        aria-pressed={cat.confirmed}
                        onClick={() => onToggleConfirmed(cat.key, cat.confirmed)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-label text-label-md border transition-colors whitespace-nowrap cursor-pointer ${
                          cat.confirmed
                            ? 'border-accent/40 bg-accent-soft text-accent-soft-ink font-semibold'
                            : 'border-hairline bg-subtle text-ink-secondary hover:text-ink hover:border-border-strong'
                        }`}
                      >
                        <span
                          className="material-symbols-outlined text-[15px]"
                          aria-hidden="true"
                          style={{
                            fontVariationSettings: cat.confirmed ? "'FILL' 1" : "'FILL' 0",
                          }}
                        >
                          {cat.confirmed ? 'check_circle' : 'schedule'}
                        </span>
                        <span>{cat.confirmed ? 'Confirmed' : 'Estimated'}</span>
                      </button>

                      <div className="relative flex items-center">
                        <span className="font-mono text-mono-md text-ink-muted mr-1.5">₹</span>
                        <input
                          type="number"
                          aria-label={`${cat.label} cost in INR`}
                          min={0}
                          value={cat.amountInr}
                          onChange={(e) => onOverrideAmount(cat.key, e.target.value)}
                          className="w-24 min-h-[36px] rounded-DEFAULT border border-hairline bg-subtle px-2.5 py-1 font-mono text-mono-md text-ink text-right tabular-nums focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20"
                        />
                      </div>

                      {cat.isEdited && (
                        <button
                          type="button"
                          title="Reset to calculated estimate"
                          onClick={() => onResetCategory(cat.key)}
                          className="font-label text-label-md text-accent hover:underline whitespace-nowrap cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
