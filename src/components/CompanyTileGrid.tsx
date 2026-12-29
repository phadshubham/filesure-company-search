import { AlertTriangle, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CompanyRecord, SearchResponse } from '../engine/index.ts';
import { CompanyTile } from './CompanyTile.tsx';
import { DesktopFilterBar } from './DesktopFilterBar.tsx';
import { FilterBottomSheet } from './FilterBottomSheet.tsx';

interface CompanyTileGridProps {
  response: SearchResponse;
  allStates: string[];
  allStatuses: string[];
  selectedStates: string[];
  selectedStatuses: string[];
  onToggleState: (state: string) => void;
  onToggleStatus: (status: string) => void;
  onApplyFilters: (statuses: string[], states: string[]) => void;
  onClearFilters: () => void;
  onSelectCompany: (company: CompanyRecord) => void;
}

export function CompanyTileGrid({
  response,
  allStates,
  allStatuses,
  selectedStates,
  selectedStatuses,
  onToggleState,
  onToggleStatus,
  onApplyFilters,
  onClearFilters,
  onSelectCompany,
}: CompanyTileGridProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const activeFilterCount = selectedStates.length + selectedStatuses.length;
  const hasActiveFilters = activeFilterCount > 0;
  const filtersEliminatedAll =
    response.totalBeforeFilters > 0 && response.results.length === 0;

  const sameNameNotice = useMemo(() => {
    if (!response.hasSameNameDuplicates) return null;
    const counts = new Map<string, number>();
    for (const r of response.results) {
      counts.set(r.company.name, (counts.get(r.company.name) ?? 0) + 1);
    }
    const groups = Array.from(counts.entries())
      .filter(([, count]) => count > 1)
      .sort((a, b) => b[1] - a[1]);
    if (groups.length === 0) return null;
    const [topName, topCount] = groups[0];
    return groups.length === 1
      ? `${topCount} companies share the name "${topName}"`
      : `${topCount} companies share "${topName}" (+${groups.length - 1} other duplicate name${groups.length - 1 > 1 ? 's' : ''})`;
  }, [response.hasSameNameDuplicates, response.results]);

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
      {sameNameNotice && (
        <div className="mb-3.5 flex items-center gap-2 rounded-xl border border-amber-300/80 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200 sm:text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            <strong>{sameNameNotice}</strong> &mdash; compare CIN, state, and
            date.
          </span>
        </div>
      )}

      <div className="mb-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 sm:mb-5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-1.5 text-sm">
            <span className="tabular-nums font-semibold text-[var(--text-ink)]">
              {response.totalMatches}{' '}
              {response.totalMatches === 1 ? 'company' : 'companies'}
            </span>
            <span className="text-[var(--text-muted)]">
              for &ldquo;{response.query}&rdquo;
            </span>
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onClearFilters}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
              >
                <X className="h-3 w-3" />
                Clear
              </button>
            )}

            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-3 py-1.5 text-xs font-semibold text-[var(--text-ink)] md:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="tabular-nums rounded-full bg-[var(--accent-primary)] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <DesktopFilterBar
          allStatuses={allStatuses}
          allStates={allStates}
          selectedStatuses={selectedStatuses}
          selectedStates={selectedStates}
          onToggleStatus={onToggleStatus}
          onToggleState={onToggleState}
        />
      </div>

      {filtersEliminatedAll ? (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-sm font-medium text-[var(--text-ink)]">
            No results match the active State/Status filters &mdash;{' '}
            <span className="tabular-nums font-semibold">
              {response.totalBeforeFilters}
            </span>{' '}
            matching{' '}
            {response.totalBeforeFilters === 1 ? 'company' : 'companies'} found
            without filters.
          </p>
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {response.results.map((res) => (
            <CompanyTile
              key={res.company.company_number}
              company={res.company}
              matchedField={res.matchedField}
              highlights={res.highlights}
              onSelect={onSelectCompany}
            />
          ))}
        </div>
      )}

      <FilterBottomSheet
        open={sheetOpen}
        allStatuses={allStatuses}
        allStates={allStates}
        selectedStatuses={selectedStatuses}
        selectedStates={selectedStates}
        onClose={() => setSheetOpen(false)}
        onApply={onApplyFilters}
      />
    </section>
  );
}
