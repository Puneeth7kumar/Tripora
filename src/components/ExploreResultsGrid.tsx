import { useState } from 'react';
import type { ExploreDestinationCandidate, ExploreSearchRequest } from '../types/explore';
import { formatInr } from '../utils/exploreBudget';
import { SafeImage } from './SafeImage';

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
    <div className="flex flex-col gap-gutter-lg">
      {/* Results Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div>
          <span className="font-label text-label-md uppercase tracking-widest text-light-primary block">
            Verified Nearby Getaways
          </span>
          <h2 className="font-display text-display-md-mobile md:text-headline-lg text-light-on-surface">
            Recommended trips from {request.originLocation.mainText}
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
            {request.durationDays} {request.durationDays === 1 ? 'day' : 'days'} ·{' '}
            {request.totalTravellers} travellers ({request.groupType}) · {request.transport} · Target{' '}
            {formatInr(request.budgetInr)}
          </p>
        </div>

        {compareIds.length >= 2 && (
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-light-primary bg-light-primary-container text-light-on-primary-container px-4 py-2 font-label text-label-md hover:bg-light-primary hover:text-light-on-primary transition-colors self-start md:self-auto whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              compare_arrows
            </span>
            <span>Compare Destinations ({compareIds.length})</span>
          </button>
        )}
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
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
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl overflow-hidden shadow-sm flex flex-col justify-between transition-colors hover:border-light-primary/60"
            >
              <div>
                {/* Destination Image + Attribution */}
                <div className="relative aspect-[16/10] bg-light-surface-container overflow-hidden">
                  <SafeImage
                    src={dest.photo?.url || ''}
                    alt={`${dest.name} — ${dest.category}`}
                    fallbackLabel={dest.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-deep-charcoal/70 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3">
                    <span className="inline-flex items-center rounded-full bg-light-surface-container-lowest/95 backdrop-blur-sm border border-light-outline-variant px-3 py-1 font-label text-label-sm text-light-primary">
                      {dest.recommendationLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label={isSaved ? `Remove ${dest.name} from saved` : `Save ${dest.name}`}
                    onClick={() => onToggleSave(dest)}
                    className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                      isSaved
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'bg-light-surface-container-lowest/95 text-light-on-surface border-light-outline-variant hover:bg-light-primary-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {isSaved ? 'bookmark' : 'bookmark_border'}
                    </span>
                  </button>

                  {dest.photo && dest.photo.attributions.length > 0 && (
                    <div className="absolute bottom-2 right-2.5 text-[10px] text-pure-white/90 bg-deep-charcoal/60 px-2 py-0.5 rounded">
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
                <div className="p-gutter-lg flex flex-col gap-gutter-sm">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-sm uppercase tracking-wider text-light-primary">
                      {dest.category}
                    </span>
                    <h3 className="font-display text-headline-md text-light-on-surface leading-snug">
                      {dest.name}
                    </h3>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {dest.stateOrRegion}
                    </span>
                  </div>

                  <p className="font-body text-body-sm text-light-on-surface leading-relaxed">
                    {dest.shortDescription}
                  </p>

                  {/* Unboxed Telemetry / Route Facts */}
                  <div className="pt-gutter-sm border-t border-light-outline-variant grid grid-cols-2 gap-y-2 gap-x-3 font-mono text-mono-md">
                    <div>
                      <span className="font-label text-label-sm text-light-on-surface-variant block">
                        Distance (road)
                      </span>
                      <span className="text-light-on-surface tabular-nums">
                        {dest.distanceKm} km one-way
                      </span>
                    </div>
                    <div>
                      <span className="font-label text-label-sm text-light-on-surface-variant block">
                        Drive time ({dest.trafficAware ? 'est.' : 'std'})
                      </span>
                      <span className="text-light-on-surface tabular-nums">
                        {formatDurationMinutes(dest.oneWayDurationMin)}
                      </span>
                    </div>
                    <div>
                      <span className="font-label text-label-sm text-light-on-surface-variant block">
                        Nearby spots
                      </span>
                      <span className="text-light-on-surface tabular-nums">
                        {dest.attractionsCount > 0
                          ? `${dest.attractionsCount} verified`
                          : 'Verified on open'}{' '}
                        · {dest.suggestedDurationDays}d
                      </span>
                    </div>
                    <div>
                      <span className="font-label text-label-sm text-light-on-surface-variant block">
                        Total est. trip
                      </span>
                      <span
                        className={`tabular-nums font-medium ${
                          budgetWithinTarget ? 'text-light-primary' : 'text-warning'
                        }`}
                      >
                        Est. {formatInr(dest.estimatedTotalBudgetInr)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-1.5">
                    <div className="font-body text-body-sm text-light-on-surface">
                      <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wide mr-1.5">
                        Best suited for:
                      </span>
                      <span>{dest.bestSuitedFor}</span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      <span className="font-medium text-light-on-surface">Why Tripora recommends it: </span>
                      {dest.whyRecommended}
                    </p>
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              <div className="px-gutter-lg pb-gutter-lg pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleCompare(dest.placeId)}
                  aria-pressed={isCompared}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 border font-label text-label-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isCompared
                      ? 'border-light-primary bg-light-primary-container text-light-on-primary-container'
                      : 'border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {isCompared ? 'check_box' : 'check_box_outline_blank'}
                  </span>
                  <span>Compare</span>
                </button>

                <button
                  type="button"
                  disabled={Boolean(loadingDestinationId)}
                  onClick={() => onOpenDetails(dest)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md hover:bg-light-on-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <span
                    className={`material-symbols-outlined text-[16px] ${isOpening ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  >
                    {isOpening ? 'progress_activity' : 'arrow_forward'}
                  </span>
                  <span>{isOpening ? 'Building Plan...' : 'Open Trip Details'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Comparison Modal */}
      {compareOpen && comparedItems.length >= 2 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Compare destinations"
          className="fixed inset-0 z-50 bg-deep-charcoal/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-gutter-lg md:p-gutter-xl shadow-xl flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-4">
              <div>
                <h3 className="font-display text-headline-md text-light-on-surface">
                  Compare Nearby Trips
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Side-by-side verified route metrics and illustrative cost estimates.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close comparison"
                onClick={() => setCompareOpen(false)}
                className="w-9 h-9 rounded-full border border-light-outline-variant flex items-center justify-center hover:bg-light-surface-container-low cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant">
                    <th className="py-3 pr-4 font-label text-label-md text-light-on-surface-variant">
                      Attribute
                    </th>
                    {comparedItems.map((item) => (
                      <th
                        key={item.placeId}
                        className="py-3 px-4 font-headline text-title-md text-light-on-surface"
                      >
                        {item.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/60 font-body text-body-sm">
                  <tr>
                    <td className="py-3 pr-4 font-label text-light-on-surface-variant">Tag</td>
                    {comparedItems.map((item) => (
                      <td key={item.placeId} className="py-3 px-4 text-light-primary font-medium">
                        {item.recommendationLabel}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-label text-light-on-surface-variant">
                      One-way distance
                    </td>
                    {comparedItems.map((item) => (
                      <td key={item.placeId} className="py-3 px-4 font-mono tabular-nums">
                        {item.distanceKm} km
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-label text-light-on-surface-variant">
                      One-way drive time
                    </td>
                    {comparedItems.map((item) => (
                      <td key={item.placeId} className="py-3 px-4 font-mono tabular-nums">
                        {formatDurationMinutes(item.oneWayDurationMin)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-label text-light-on-surface-variant">
                      Verified spots nearby
                    </td>
                    {comparedItems.map((item) => (
                      <td key={item.placeId} className="py-3 px-4 font-mono tabular-nums">
                        {item.attractionsCount}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-label text-light-on-surface-variant">
                      Estimated total cost
                    </td>
                    {comparedItems.map((item) => (
                      <td key={item.placeId} className="py-3 px-4 font-mono tabular-nums font-medium">
                        Est. {formatInr(item.estimatedTotalBudgetInr)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-label text-light-on-surface-variant">
                      Per person (est.)
                    </td>
                    {comparedItems.map((item) => (
                      <td key={item.placeId} className="py-3 px-4 font-mono tabular-nums">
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
                    <td className="py-3 pr-4 font-label text-light-on-surface-variant">
                      Best suited for
                    </td>
                    {comparedItems.map((item) => (
                      <td key={item.placeId} className="py-3 px-4">
                        {item.bestSuitedFor}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4" />
                    {comparedItems.map((item) => (
                      <td key={item.placeId} className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            setCompareOpen(false);
                            onOpenDetails(item);
                          }}
                          className="rounded-full bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-md hover:bg-light-on-primary-container cursor-pointer whitespace-nowrap"
                        >
                          Open Trip Details
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
