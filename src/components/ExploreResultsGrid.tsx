import { useState } from 'react';
import exploreHighwayImg from '../assets/images/explore_scenic_coastal_highway_1797826620674.jpg';
import type { ExploreDestinationCandidate, ExploreSearchRequest } from '../types/explore';
import { formatInr } from '../utils/exploreBudget';
import { SafeImage } from './SafeImage';
import { Button, Modal } from './ui';

interface ExploreResultsGridProps {
  request: ExploreSearchRequest;
  results: ExploreDestinationCandidate[];
  savedPlaceIds: string[];
  loadingDestinationId: string | null;
  onToggleSave: (candidate: ExploreDestinationCandidate) => void;
  onOpenDetails: (candidate: ExploreDestinationCandidate) => void;
}

function formatDurationMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function ExploreResultsGrid({
  request,
  results,
  savedPlaceIds,
  loadingDestinationId,
  onToggleSave,
  onOpenDetails,
}: ExploreResultsGridProps) {
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const toggleCompare = (placeId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(placeId)) {
        return prev.filter((id) => id !== placeId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), placeId];
      }
      return [...prev, placeId];
    });
  };

  const comparedItems = results.filter((r) => compareIds.includes(r.placeId));

  if (results.length === 0) {
    return null;
  }

  return (
    <div className="animate-tripora-fade-up flex flex-col gap-8">
      {/* Results Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-hairline">
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-sm uppercase tracking-[0.18em] text-accent">
            Verified Nearby Getaways
          </span>
          <h2 className="font-display text-[28px] leading-[34px] md:text-[36px] md:leading-[42px] tracking-[-0.02em] text-ink">
            Recommended trips from {request.originLocation.mainText}
          </h2>
          <p className="font-body text-body-md text-ink-secondary">
            {request.durationDays} {request.durationDays === 1 ? 'day' : 'days'} ·{' '}
            {request.totalTravellers} travellers ({request.groupType}) · {request.transport} · Target{' '}
            <span className="font-mono text-ink tabular-nums">
              {formatInr(request.budgetInr)}
            </span>
          </p>
        </div>

        {compareIds.length >= 2 && (
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => setCompareOpen(true)}
            className="self-start md:self-auto"
            leftIcon={
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                compare_arrows
              </span>
            }
          >
            Compare Destinations ({compareIds.length})
          </Button>
        )}
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {results.map((dest) => {
          const isSaved = savedPlaceIds.includes(dest.placeId);
          const isCompared = compareIds.includes(dest.placeId);
          const isOpening = loadingDestinationId === dest.placeId;
          const budgetWithinTarget =
            dest.estimatedTotalBudgetInr <=
            (request.budgetFlexible
              ? request.budgetInr * (1 + request.flexibleRangePct / 100)
              : request.budgetInr);

          return (
            <article
              key={dest.placeId}
              className="group bg-surface border border-hairline rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between transition-all duration-200 ease-state-change hover:shadow-md hover:border-border-strong"
            >
              <div>
                {/* Destination Image + Save + Attribution */}
                <div className="relative aspect-[16/10] bg-muted overflow-hidden">
                  <SafeImage
                    src={dest.photo?.url || ''}
                    alt={`${dest.name} — ${dest.category}`}
                    fallbackLabel={dest.name}
                    fallbackSrc={exploreHighwayImg}
                    className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#080D0B]/70 via-transparent to-transparent pointer-events-none" />

                  <button
                    type="button"
                    aria-label={isSaved ? `Remove ${dest.name} from saved` : `Save ${dest.name}`}
                    aria-pressed={isSaved}
                    onClick={() => onToggleSave(dest)}
                    className={`absolute top-3.5 right-3.5 w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center border transition-all duration-150 hover:scale-105 cursor-pointer ${
                      isSaved
                        ? 'bg-pure-white text-deep-charcoal border-pure-white shadow-xs'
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

                  {dest.photo && dest.photo.attributions.length > 0 && (
                    <div className="absolute bottom-2.5 right-3 text-[10px] text-pure-white/90 bg-[#080D0B]/60 backdrop-blur-xs px-2 py-0.5 rounded">
                      Photo:{' '}
                      {dest.photo.attributions[0].uri ? (
                        <a
                          href={dest.photo.attributions[0].uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline hover:text-pure-white"
                        >
                          {dest.photo.attributions[0].displayName}
                        </a>
                      ) : (
                        <span>{dest.photo.attributions[0].displayName}</span>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Copy */}
                <div className="p-6 flex flex-col gap-4">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 font-label text-[11px] uppercase tracking-[0.14em] text-accent">
                      <span>{dest.recommendationLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-ink-muted">{dest.category}</span>
                    </div>
                    <h3 className="font-display text-[24px] leading-[30px] text-ink group-hover:text-accent transition-colors">
                      {dest.name}
                    </h3>
                    <span className="font-body text-body-sm text-ink-secondary">
                      {dest.stateOrRegion}
                    </span>
                  </div>

                  <p className="font-body text-body-sm text-ink-secondary leading-relaxed">
                    {dest.shortDescription}
                  </p>

                  {/* Unboxed Route Telemetry */}
                  <div className="pt-4 border-t border-hairline grid grid-cols-2 gap-y-3 gap-x-4">
                    <div>
                      <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted block">
                        Distance (road)
                      </span>
                      <span className="font-mono text-mono-md text-ink tabular-nums">
                        {dest.distanceKm} km one-way
                      </span>
                    </div>
                    <div>
                      <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted block">
                        Drive time ({dest.trafficAware ? 'est.' : 'std'})
                      </span>
                      <span className="font-mono text-mono-md text-ink tabular-nums">
                        {formatDurationMinutes(dest.oneWayDurationMin)}
                      </span>
                    </div>
                    <div>
                      <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted block">
                        Nearby spots
                      </span>
                      <span className="font-mono text-mono-md text-ink tabular-nums">
                        {dest.attractionsCount > 0
                          ? `${dest.attractionsCount} verified`
                          : 'Verified on open'}{' '}
                        · {dest.suggestedDurationDays}d
                      </span>
                    </div>
                    <div>
                      <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted block">
                        Total est. trip
                      </span>
                      <span
                        className={`font-mono text-mono-md tabular-nums font-semibold ${
                          budgetWithinTarget ? 'text-accent' : 'text-status-warning'
                        }`}
                      >
                        Est. {formatInr(dest.estimatedTotalBudgetInr)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-hairline flex flex-col gap-1.5">
                    <p className="font-body text-body-sm text-ink">
                      <span className="font-label text-[11px] uppercase tracking-wider text-ink-muted mr-1.5">
                        Best suited for:
                      </span>
                      <span>{dest.bestSuitedFor}</span>
                    </p>
                    <p className="font-body text-body-sm text-ink-secondary">
                      <span className="font-medium text-ink">Why Tripora recommends it: </span>
                      {dest.whyRecommended}
                    </p>
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              <div className="px-6 pb-6 pt-4 border-t border-hairline flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => toggleCompare(dest.placeId)}
                  aria-pressed={isCompared}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 border font-label text-label-md transition-all duration-state-change whitespace-nowrap shrink-0 cursor-pointer ${
                    isCompared
                      ? 'border-accent bg-accent-soft text-accent-soft-ink font-semibold'
                      : 'border-hairline bg-surface text-ink-secondary hover:text-ink hover:border-border-strong'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {isCompared ? 'check_box' : 'check_box_outline_blank'}
                  </span>
                  <span>Compare</span>
                </button>

                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  loading={isOpening}
                  disabled={Boolean(loadingDestinationId)}
                  onClick={() => onOpenDetails(dest)}
                  rightIcon={
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  }
                >
                  {isOpening ? 'Building Plan...' : 'Open Trip Details'}
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Side-by-Side Comparison Modal */}
      <Modal
        open={compareOpen && comparedItems.length >= 2}
        onClose={() => setCompareOpen(false)}
        eyebrow="Side-by-Side Comparison"
        title="Compare Nearby Trips"
        maxWidthClass="max-w-4xl"
      >
        <p className="font-body text-body-sm text-ink-secondary -mt-2">
          Verified road distances, drive durations, and illustrative total trip estimates.
        </p>

        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline">
                <th className="py-3 pr-4 font-label text-label-md text-ink-muted">
                  Attribute
                </th>
                {comparedItems.map((item) => (
                  <th
                    key={item.placeId}
                    className="py-3 px-4 font-display text-[18px] text-ink"
                  >
                    {item.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/70 font-body text-body-sm">
              <tr>
                <td className="py-3 pr-4 font-label text-ink-secondary">Category match</td>
                {comparedItems.map((item) => (
                  <td key={item.placeId} className="py-3 px-4 text-accent font-medium">
                    {item.recommendationLabel} · {item.category}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-label text-ink-secondary">One-way distance</td>
                {comparedItems.map((item) => (
                  <td key={item.placeId} className="py-3 px-4 font-mono text-ink tabular-nums">
                    {item.distanceKm} km
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-label text-ink-secondary">One-way drive time</td>
                {comparedItems.map((item) => (
                  <td key={item.placeId} className="py-3 px-4 font-mono text-ink tabular-nums">
                    {formatDurationMinutes(item.oneWayDurationMin)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-label text-ink-secondary">
                  Verified spots nearby
                </td>
                {comparedItems.map((item) => (
                  <td key={item.placeId} className="py-3 px-4 font-mono text-ink tabular-nums">
                    {item.attractionsCount}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-label text-ink-secondary">
                  Estimated total cost
                </td>
                {comparedItems.map((item) => (
                  <td
                    key={item.placeId}
                    className="py-3 px-4 font-mono text-accent tabular-nums font-semibold"
                  >
                    Est. {formatInr(item.estimatedTotalBudgetInr)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-label text-ink-secondary">
                  Per person (est.)
                </td>
                {comparedItems.map((item) => (
                  <td key={item.placeId} className="py-3 px-4 font-mono text-ink tabular-nums">
                    Est.{' '}
                    {formatInr(
                      Math.round(
                        item.estimatedTotalBudgetInr / Math.max(1, request.totalTravellers)
                      )
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-label text-ink-secondary">Best suited for</td>
                {comparedItems.map((item) => (
                  <td key={item.placeId} className="py-3 px-4 text-ink">
                    {item.bestSuitedFor}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4" />
                {comparedItems.map((item) => (
                  <td key={item.placeId} className="py-4 px-4">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setCompareOpen(false);
                        onOpenDetails(item);
                      }}
                    >
                      Open Trip Details
                    </Button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
}
