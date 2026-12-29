import {
  Building2,
  Clock,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatRelativeTime, getStatusBadgeClasses } from '../lib/formatters.ts';
import type { SearchHistoryState } from '../lib/searchHistory.ts';

interface HeaderProps {
  activeSection: 'search' | 'all';
  totalCompanies: number;
  darkMode: boolean;
  history: SearchHistoryState;
  onToggleDark: () => void;
  onGoHome: () => void;
  onOpenAllCompanies: () => void;
  onReplayQuery: (query: string) => void;
  onOpenCompanyByCin: (cin: string) => void;
  onClearHistory: () => void;
}

export function Header({
  activeSection,
  totalCompanies,
  darkMode,
  history,
  onToggleDark,
  onGoHome,
  onOpenAllCompanies,
  onReplayQuery,
  onOpenCompanyByCin,
  onClearHistory,
}: HeaderProps) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setHistoryOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setHistoryOpen(false);
      }
    }
    if (historyOpen) {
      document.addEventListener('mousedown', handleOutside);
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [historyOpen]);

  const historyCount = history.queries.length + history.companies.length;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-paper)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="group flex shrink-0 items-center gap-2 text-left focus:outline-none sm:gap-2.5"
          aria-label="FileSure Home"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white transition-transform group-hover:scale-105 sm:h-8 sm:w-8">
            <ShieldCheck className="h-4 w-4 sm:h-4.5 sm:w-4.5" strokeWidth={1.75} />
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-lg font-semibold tracking-tight text-[var(--text-ink)] sm:text-xl">
              FileSure
            </span>
            <span className="hidden text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] md:inline">
              Corporate Registry
            </span>
          </div>
        </button>

        <nav className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={onGoHome}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors sm:gap-1.5 sm:px-3 sm:text-sm ${
              activeSection === 'search'
                ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-ink)]'
            }`}
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={onOpenAllCompanies}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors sm:gap-1.5 sm:px-3 sm:text-sm ${
              activeSection === 'all'
                ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-ink)]'
            }`}
          >
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">All Companies</span>
            <span className="sm:hidden">All</span>
            <span className="tabular-nums rounded-full bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)] sm:text-[11px]">
              {totalCompanies}
            </span>
          </button>

          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setHistoryOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-ink)] sm:gap-1.5 sm:px-3 sm:text-sm"
              aria-label="Search History"
              aria-expanded={historyOpen}
            >
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden md:inline">History</span>
              {historyCount > 0 && (
                <span className="tabular-nums rounded-full bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-ink)] sm:text-[11px]">
                  {historyCount}
                </span>
              )}
            </button>

            {historyOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 shadow-lg">
                <div className="mb-2 flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Recent Searches &amp; Profiles
                  </span>
                  {historyCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onClearHistory();
                        setHistoryOpen(false);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline dark:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                      Clear
                    </button>
                  )}
                </div>

                {historyCount === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                    Your recent searches and viewed company profiles will appear here.
                  </p>
                ) : (
                  <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                    {history.queries.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          Queries
                        </p>
                        <div className="space-y-1">
                          {history.queries.map((q) => (
                            <button
                              key={`${q.query}-${q.timestamp}`}
                              type="button"
                              onClick={() => {
                                onReplayQuery(q.query);
                                setHistoryOpen(false);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-[var(--bg-elevated)]"
                            >
                              <span className="truncate font-medium text-[var(--text-ink)]">
                                {q.query}
                              </span>
                              <span className="ml-2 shrink-0 tabular-nums text-[11px] text-[var(--text-muted)]">
                                {q.totalMatches} {q.totalMatches === 1 ? 'match' : 'matches'} ·{' '}
                                {formatRelativeTime(q.timestamp)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {history.companies.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          Viewed Profiles
                        </p>
                        <div className="space-y-1">
                          {history.companies.map((c) => (
                            <button
                              key={c.company_number}
                              type="button"
                              onClick={() => {
                                onOpenCompanyByCin(c.company_number);
                                setHistoryOpen(false);
                              }}
                              className="flex w-full flex-col rounded-lg px-2.5 py-1.5 text-left transition-colors hover:bg-[var(--bg-elevated)]"
                            >
                              <span className="truncate text-xs font-medium text-[var(--text-ink)]">
                                {c.name}
                              </span>
                              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                                <span className="tabular-nums font-mono">
                                  {c.company_number}
                                </span>
                                <span
                                  className={`rounded-full border px-1.5 py-0 text-[10px] font-medium ${getStatusBadgeClasses(c.status)}`}
                                >
                                  {c.status}
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleDark}
            className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-ink)]"
            aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={darkMode ? 'Light Mode' : 'Dark Mode'}
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </nav>
      </div>
    </header>
  );
}
