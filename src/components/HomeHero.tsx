import { ArrowRight, Building2, Clock, History } from 'lucide-react';
import type { CompanyRecord, SearchResult } from '../engine/index.ts';
import { getStatusBadgeClasses } from '../lib/formatters.ts';
import type { SearchHistoryState } from '../lib/searchHistory.ts';
import { SearchBar } from './SearchBar.tsx';

interface HomeHeroProps {
  query: string;
  suggestions: SearchResult[];
  totalCompanies: number;
  totalStates: number;
  oldNameCount: number;
  history: SearchHistoryState;
  onQueryChange: (value: string) => void;
  onSubmit: (value?: string) => void;
  onSelectCompany: (company: CompanyRecord) => void;
  onClear: () => void;
  onQuickSearch: (sampleQuery: string) => void;
  onOpenAllCompanies: () => void;
  onOpenCompanyByCin: (cin: string) => void;
}

const EXAMPLE_QUERIES: Array<{ label: string; tag?: string }> = [
  { label: 'Manthan Logistics' },
  { label: 'U63241UP2023PTC100000', tag: 'CIN' },
  { label: 'Everline Foods Pvt Ltd', tag: 'Former Name' },
];

export function HomeHero({
  query,
  suggestions,
  totalCompanies,
  totalStates,
  oldNameCount,
  history,
  onQueryChange,
  onSubmit,
  onSelectCompany,
  onClear,
  onQuickSearch,
  onOpenAllCompanies,
  onOpenCompanyByCin,
}: HomeHeroProps) {
  const hasHistory =
    history.queries.length > 0 || history.companies.length > 0;

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col items-center px-4 pt-12 pb-16 sm:px-6 sm:pt-16 md:pt-22">
      {/* Eyebrow */}
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]" />
        <span>Indian Corporate Registry · {totalCompanies} Records</span>
      </div>

      {/* Main Heading */}
      <h1 className="font-display max-w-2xl text-center text-3xl font-semibold tracking-tight text-[var(--text-ink)] sm:text-4xl md:text-[2.85rem] md:leading-[1.12]">
        Find the right company
      </h1>

      <p className="mt-3 max-w-xl text-center text-sm text-[var(--text-muted)] sm:text-base">
        Search by registered name, former name, or CIN.
      </p>

      {/* Upper-Center Search Bar */}
      <div className="mt-7 flex w-full justify-center">
        <SearchBar
          query={query}
          suggestions={suggestions}
          variant="hero"
          onQueryChange={onQueryChange}
          onSubmit={onSubmit}
          onSelectCompany={onSelectCompany}
          onClear={onClear}
        />
      </div>

      {/* Quick Try Chips */}
      <div className="mt-5 flex w-full max-w-2xl flex-wrap items-center justify-center gap-2 text-xs">
        <span className="text-[var(--text-muted)]">Try:</span>
        {EXAMPLE_QUERIES.map((ex) => (
          <button
            key={ex.label}
            type="button"
            onClick={() => onQuickSearch(ex.label)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-[var(--text-ink)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
          >
            <span className="font-medium">{ex.label}</span>
            {ex.tag && (
              <span className="text-[10px] text-[var(--text-muted)]">
                {ex.tag}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Recent Searches & Viewed Profiles */}
      {hasHistory && (
        <section className="mt-10 w-full max-w-2xl rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          {history.queries.length > 0 && (
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <Clock className="h-3.5 w-3.5" />
                <span>Recent Searches</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {history.queries.slice(0, 5).map((item) => (
                  <button
                    key={`${item.query}-${item.timestamp}`}
                    type="button"
                    onClick={() => onQuickSearch(item.query)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/60 px-2.5 py-1 text-xs text-[var(--text-ink)] transition-colors hover:border-[var(--accent-primary)]"
                  >
                    <History className="h-3 w-3 text-[var(--text-muted)]" />
                    <span className="max-w-[180px] truncate font-medium">
                      {item.query}
                    </span>
                    <span className="tabular-nums text-[10px] text-[var(--text-muted)]">
                      ({item.totalMatches})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {history.companies.length > 0 && (
            <div className={history.queries.length > 0 ? 'mt-4 pt-3 border-t border-[var(--border-hairline)]' : ''}>
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <Building2 className="h-3.5 w-3.5" />
                <span>Recently Viewed Profiles</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {history.companies.slice(0, 4).map((c) => (
                  <button
                    key={c.company_number}
                    type="button"
                    onClick={() => onOpenCompanyByCin(c.company_number)}
                    className="flex flex-col rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)]/60 px-3 py-2 text-left transition-colors hover:border-[var(--accent-primary)]"
                  >
                    <span className="truncate text-xs font-semibold text-[var(--text-ink)]">
                      {c.name}
                    </span>
                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                      <span className="tabular-nums font-mono">
                        {c.company_number}
                      </span>
                      <span
                        className={`rounded-full border px-1.5 py-0 text-[10px] font-medium ${getStatusBadgeClasses(
                          c.status
                        )}`}
                      >
                        {c.status}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Registry Summary Strip */}
      <div className="mt-12 flex w-full max-w-2xl flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-5 text-xs text-[var(--text-muted)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            <strong className="tabular-nums font-semibold text-[var(--text-ink)]">
              {totalCompanies}
            </strong>{' '}
            Entities
          </span>
          <span>·</span>
          <span>
            <strong className="tabular-nums font-semibold text-[var(--text-ink)]">
              {totalStates}
            </strong>{' '}
            States
          </span>
          <span>·</span>
          <span>
            <strong className="tabular-nums font-semibold text-[var(--text-ink)]">
              {oldNameCount}
            </strong>{' '}
            Name Changes Tracked
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenAllCompanies}
          className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <span>Browse All Companies</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </main>
  );
}
