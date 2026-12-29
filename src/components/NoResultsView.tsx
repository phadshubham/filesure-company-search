import { Building2, SearchX, X } from 'lucide-react';

interface NoResultsViewProps {
  query: string;
  totalCompanies: number;
  onClearSearch: () => void;
  onBrowseAllCompanies: () => void;
  onTrySuggestion: (sampleQuery: string) => void;
}

const SUGGESTIONS = [
  { label: 'Manthan Logistics', hint: 'Partial Name' },
  { label: 'U63241UP2023PTC100000', hint: 'Company Number (CIN)' },
  { label: 'Everline Foods Pvt Ltd', hint: 'Former Name' },
];

export function NoResultsView({
  query,
  totalCompanies,
  onClearSearch,
  onBrowseAllCompanies,
  onTrySuggestion,
}: NoResultsViewProps) {
  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center shadow-sm sm:p-8">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          <SearchX className="h-6 w-6" />
        </span>

        <h2 className="font-display mt-4 text-2xl font-semibold text-[var(--text-ink)]">
          No companies matched &ldquo;{query}&rdquo;
        </h2>

        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-muted)]">
          Double-check the 21-character CIN, try a shorter partial name, or
          search by a company&rsquo;s former name.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onClearSearch}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-4 py-2 text-xs font-semibold text-[var(--text-ink)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)] sm:text-sm"
          >
            <X className="h-4 w-4" />
            <span>Clear Search</span>
          </button>

          <button
            type="button"
            onClick={onBrowseAllCompanies}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] sm:text-sm"
          >
            <Building2 className="h-4 w-4" />
            <span>Browse All Companies ({totalCompanies})</span>
          </button>
        </div>

        <div className="mt-7 border-t border-[var(--border-hairline)] pt-5">
          <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Try a sample search
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
            {SUGGESTIONS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => onTrySuggestion(s.label)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-3 py-1 text-[var(--text-ink)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
              >
                <span className="font-medium">{s.label}</span>
                <span className="text-[10px] text-[var(--text-muted)]">
                  {s.hint}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
