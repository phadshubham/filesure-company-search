import type { CompanyRecord } from '../engine/index.ts';

export interface QueryHistoryItem {
  query: string;
  timestamp: number;
  totalMatches: number;
  singleMatchCin?: string;
  singleMatchName?: string;
}

export interface ViewedCompanyItem {
  company_number: string;
  name: string;
  status: string;
  state: string;
  viewedAt: number;
}

export interface SearchHistoryState {
  queries: QueryHistoryItem[];
  companies: ViewedCompanyItem[];
}

const STORAGE_KEY = 'filesure_search_history_v1';
const MAX_QUERIES = 12;
const MAX_COMPANIES = 10;

export function loadSearchHistory(): SearchHistoryState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { queries: [], companies: [] };
    const parsed = JSON.parse(raw) as Partial<SearchHistoryState>;
    return {
      queries: Array.isArray(parsed.queries) ? parsed.queries : [],
      companies: Array.isArray(parsed.companies) ? parsed.companies : [],
    };
  } catch {
    return { queries: [], companies: [] };
  }
}

function saveSearchHistory(state: SearchHistoryState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function addQueryToHistory(
  current: SearchHistoryState,
  item: QueryHistoryItem
): SearchHistoryState {
  const trimmed = item.query.trim();
  if (!trimmed) return current;

  const filtered = current.queries.filter(
    (q) => q.query.toLowerCase() !== trimmed.toLowerCase()
  );
  const next: SearchHistoryState = {
    ...current,
    queries: [{ ...item, query: trimmed }, ...filtered].slice(0, MAX_QUERIES),
  };
  saveSearchHistory(next);
  return next;
}

export function addCompanyToHistory(
  current: SearchHistoryState,
  company: CompanyRecord
): SearchHistoryState {
  const filtered = current.companies.filter(
    (c) => c.company_number !== company.company_number
  );
  const next: SearchHistoryState = {
    ...current,
    companies: [
      {
        company_number: company.company_number,
        name: company.name,
        status: company.status,
        state: company.state,
        viewedAt: Date.now(),
      },
      ...filtered,
    ].slice(0, MAX_COMPANIES),
  };
  saveSearchHistory(next);
  return next;
}

export function clearAllSearchHistory(): SearchHistoryState {
  const empty: SearchHistoryState = { queries: [], companies: [] };
  saveSearchHistory(empty);
  return empty;
}
