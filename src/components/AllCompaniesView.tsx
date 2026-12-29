import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CompanyRecord } from '../engine/index.ts';
import { CompanyTile } from './CompanyTile.tsx';
import { DesktopFilterBar } from './DesktopFilterBar.tsx';
import { FilterBottomSheet } from './FilterBottomSheet.tsx';

export type DirectorySort =
  | 'name_asc'
  | 'inc_desc'
  | 'inc_asc'
  | 'cap_desc';

interface AllCompaniesViewProps {
  companies: CompanyRecord[];
  allStates: string[];
  allStatuses: string[];
  selectedStates: string[];
  selectedStatuses: string[];
  sortBy: DirectorySort;
  page: number;
  title?: string;
  subtitle?: string;
  onToggleState: (state: string) => void;
  onToggleStatus: (status: string) => void;
  onApplyFilters: (statuses: string[], states: string[]) => void;
  onClearFilters: () => void;
  onSortChange: (sort: DirectorySort) => void;
  onPageChange: (page: number) => void;
  onSelectCompany: (company: CompanyRecord) => void;
}

const PAGE_SIZE = 24;

export function AllCompaniesView({
  companies,
  allStates,
  allStatuses,
  selectedStates,
  selectedStatuses,
  sortBy,
  page,
  title = 'All Registered Companies',
  subtitle = 'Filter by State and Status independently or combined across all 600 records.',
  onToggleState,
  onToggleStatus,
  onApplyFilters,
  onClearFilters,
  onSortChange,
  onPageChange,
  onSelectCompany,
}: AllCompaniesViewProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const filteredAndSorted = useMemo(() => {
    const stateSet = selectedStates.length ? new Set(selectedStates) : null;
    const statusSet = selectedStatuses.length
      ? new Set(selectedStatuses)
      : null;

    const filtered = companies.filter((c) => {
      if (stateSet && !stateSet.has(c.state)) return false;
      if (statusSet && !statusSet.has(c.status)) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'inc_desc':
          return b.incorporated.localeCompare(a.incorporated);
        case 'inc_asc':
          return a.incorporated.localeCompare(b.incorporated);
        case 'cap_desc':
          return b.paid_up_capital_inr - a.paid_up_capital_inr;
        case 'name_asc':
        default: {
          const cmp = a.name.localeCompare(b.name);
          return cmp !== 0
            ? cmp
            : a.company_number.localeCompare(b.company_number);
        }
      }
    });
  }, [companies, selectedStates, selectedStatuses, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSorted.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredAndSorted.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const activeFilterCount = selectedStates.length + selectedStatuses.length;
  const hasFilters = activeFilterCount > 0;

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--text-ink)]">
            {title}
          </h2>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as DirectorySort)}
            aria-label="Sort companies"
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-ink)] focus:border-[var(--accent-primary)] focus:outline-none"
          >
            <option value="name_asc">Name (A &ndash; Z)</option>
            <option value="inc_desc">Newest Incorporated</option>
            <option value="inc_asc">Oldest Incorporated</option>
            <option value="cap_desc">Highest Paid-Up Capital</option>
          </select>
        </div>
      </div>

      <div className="mb-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 sm:mb-5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="tabular-nums text-xs font-semibold text-[var(--text-ink)]">
            Showing {filteredAndSorted.length} of {companies.length} companies
          </span>

          <div className="flex items-center gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={onClearFilters}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
              >
                <X className="h-3 w-3" />
                Clear filters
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

      {pageItems.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-sm font-medium text-[var(--text-ink)]">
            No companies match the selected State and Status combination.
          </p>
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-3 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pageItems.map((company) => (
              <CompanyTile
                key={company.company_number}
                company={company}
                onSelect={onSelectCompany}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between border-t border-[var(--border-hairline)] pt-4 text-xs text-[var(--text-muted)]">
              <span className="tabular-nums">
                Page {safePage} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => onPageChange(safePage - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 font-medium text-[var(--text-ink)] disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => onPageChange(safePage + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 font-medium text-[var(--text-ink)] disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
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
