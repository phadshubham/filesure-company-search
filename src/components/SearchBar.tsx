import { ArrowRight, History, Search, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { CompanyRecord, SearchResult } from '../engine/index.ts';
import { getStatusBadgeClasses } from '../lib/formatters.ts';
import { HighlightedText } from './HighlightedText.tsx';

interface SearchBarProps {
  query: string;
  suggestions: SearchResult[];
  variant: 'hero' | 'docked';
  placeholder?: string;
  onQueryChange: (value: string) => void;
  onSubmit: (value?: string) => void;
  onSelectCompany: (company: CompanyRecord) => void;
  onClear: () => void;
}

export function SearchBar({
  query,
  suggestions,
  variant,
  placeholder,
  onQueryChange,
  onSubmit,
  onSelectCompany,
  onClear,
}: SearchBarProps) {
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [hoverIndex, setHoverIndex] = useState(-1);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(max-width: 639px)').matches
      : false
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedPlaceholder =
    placeholder ??
    (isMobile
      ? 'Company name or CIN'
      : 'Search company name, former name, or CIN');

  const showDropdown = focused && query.trim().length > 0 && suggestions.length > 0;

  useEffect(() => {
    setActiveIndex(-1);
    setHoverIndex(-1);
  }, [query, suggestions.length]);

  useEffect(() => {
    function handleGlobalKey(e: KeyboardEvent) {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setFocused(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      if (!showDropdown) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      if (!showDropdown) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Escape') {
      setFocused(false);
      setActiveIndex(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showDropdown && activeIndex >= 0 && suggestions[activeIndex]) {
        setFocused(false);
        onSelectCompany(suggestions[activeIndex].company);
      } else {
        setFocused(false);
        onSubmit(inputRef.current?.value ?? query);
      }
    }
  }

  const isHero = variant === 'hero';

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${isHero ? 'max-w-2xl' : 'max-w-3xl'}`}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setFocused(false);
          onSubmit(inputRef.current?.value ?? query);
        }}
        className={`flex items-center rounded-xl border bg-[var(--bg-surface)] transition-all ${
          focused
            ? 'border-[var(--accent-primary)] ring-3 ring-[var(--accent-primary)]/15'
            : 'border-[var(--border-hairline)] hover:border-[var(--text-muted)]/40'
        } ${isHero ? 'h-14 md:h-16 px-3 sm:px-4 shadow-sm' : 'h-11 md:h-12 px-3'}`}
      >
        <Search
          className={`shrink-0 text-[var(--text-muted)] ${
            isHero ? 'h-5 w-5 mr-3' : 'h-4 w-4 mr-2.5'
          }`}
        />

        <input
          ref={inputRef}
          type="text"
          value={query}
          maxLength={200}
          onFocus={() => {
            setFocused(true);
            setActiveIndex(-1);
          }}
          onChange={(e) => {
            setActiveIndex(-1);
            onQueryChange(e.target.value);
            setFocused(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={resolvedPlaceholder}
          role="combobox"
          aria-label="Search companies by name, former name, or CIN"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={showDropdown ? listboxId : undefined}
          aria-activedescendant={
            showDropdown && activeIndex >= 0
              ? `${listboxId}-opt-${activeIndex}`
              : undefined
          }
          className={`w-full bg-transparent text-[var(--text-ink)] placeholder:text-[var(--text-muted)]/75 focus:outline-none ${
            isHero ? 'text-base md:text-lg' : 'text-sm md:text-base'
          }`}
        />

        {query.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              onClear();
              inputRef.current?.focus();
            }}
            className="mr-1.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-ink)]"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          isHero && (
            <kbd className="mr-2 hidden shrink-0 rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)] sm:inline-block">
              /
            </kbd>
          )
        )}

        <button
          type="submit"
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] font-medium text-white transition-colors hover:bg-[var(--accent-hover)] ${
            isHero
              ? 'h-10 px-4 text-sm md:px-5'
              : 'h-8 px-3 text-xs sm:text-sm'
          }`}
        >
          <span>Search</span>
          <ArrowRight className="h-3.5 w-3.5 hidden sm:inline" />
        </button>
      </form>

      {showDropdown && (
        <div className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xl">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)]/60 px-3.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            <span>Top matching entities (press Enter to view all)</span>
            <span className="hidden sm:inline">↑↓ to navigate</span>
          </div>

          <div
            id={listboxId}
            role="listbox"
            aria-label="Company suggestions"
            className="max-h-[22rem] divide-y divide-[var(--border-hairline)] overflow-y-auto"
          >
            {suggestions.map((res, idx) => {
              const isSelected = idx === activeIndex || idx === hoverIndex;
              const isOldNameMatch = res.matchedField === 'old_name';
              const isCinMatch = res.matchedField === 'company_number';

              return (
                <button
                  key={res.company.company_number}
                  id={`${listboxId}-opt-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={idx === activeIndex}
                  onMouseEnter={() => setHoverIndex(idx)}
                  onMouseLeave={() => setHoverIndex(-1)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setFocused(false);
                    onSelectCompany(res.company);
                  }}
                  className={`flex w-full flex-col gap-1 px-3.5 py-2.5 text-left transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent-soft)]'
                      : 'hover:bg-[var(--bg-elevated)]/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      {isOldNameMatch ? (
                        <>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                              <History className="h-2.5 w-2.5" />
                              Former Name
                            </span>
                            <HighlightedText
                              text={res.company.old_name}
                              ranges={res.highlights.old_name}
                              className="text-sm font-semibold text-[var(--text-ink)]"
                            />
                          </div>
                          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                            Currently known as{' '}
                            <span className="font-semibold text-[var(--text-ink)]">
                              {res.company.name}
                            </span>
                          </p>
                        </>
                      ) : (
                        <HighlightedText
                          text={res.company.name}
                          ranges={res.highlights.name}
                          className="block truncate text-sm font-semibold text-[var(--text-ink)]"
                        />
                      )}
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${getStatusBadgeClasses(
                        res.company.status
                      )}`}
                    >
                      {res.company.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--text-muted)]">
                    <span className="tabular-nums font-mono text-[11px]">
                      {isCinMatch ? (
                        <HighlightedText
                          text={res.company.company_number}
                          ranges={res.highlights.company_number}
                        />
                      ) : (
                        res.company.company_number
                      )}
                    </span>
                    <span>·</span>
                    <span>{res.company.state}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
