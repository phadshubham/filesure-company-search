import type { DirectorySort } from '../components/AllCompaniesView.tsx';

export type AppView = 'home' | 'results' | 'kpi' | 'all' | 'no_results';

export interface UrlAppState {
  cin?: string;
  q?: string;
  view?: 'all';
  from?: 'home' | 'results' | 'all';
  states: string[];
  statuses: string[];
  sort: DirectorySort;
  page: number;
}

const VALID_SORTS = new Set<DirectorySort>([
  'name_asc',
  'inc_desc',
  'inc_asc',
  'cap_desc',
]);

function splitParam(val: string | null): string[] {
  if (!val) return [];
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseUrlState(searchStr = window.location.search): UrlAppState {
  const params = new URLSearchParams(searchStr);
  const cin = params.get('cin')?.trim().toUpperCase() || undefined;
  const q = params.get('q')?.trim() || undefined;
  const viewParam = params.get('view');
  const fromParam = params.get('from');
  const sortParam = params.get('sort') as DirectorySort | null;
  const pageParam = Number(params.get('page'));

  return {
    cin,
    q,
    view: viewParam === 'all' ? 'all' : undefined,
    from:
      fromParam === 'results' || fromParam === 'all' || fromParam === 'home'
        ? fromParam
        : undefined,
    states: splitParam(params.get('states')),
    statuses: splitParam(params.get('statuses')),
    sort: sortParam && VALID_SORTS.has(sortParam) ? sortParam : 'name_asc',
    page: Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1,
  };
}

export function buildUrlSearch(state: UrlAppState): string {
  const params = new URLSearchParams();

  if (state.cin) {
    params.set('cin', state.cin);
    if (state.q) params.set('q', state.q);
    if (state.from && state.from !== 'home') params.set('from', state.from);
    if (state.states.length > 0) params.set('states', state.states.join(','));
    if (state.statuses.length > 0) {
      params.set('statuses', state.statuses.join(','));
    }
    if (state.from === 'all') {
      if (state.sort !== 'name_asc') params.set('sort', state.sort);
      if (state.page > 1) params.set('page', String(state.page));
    }
  } else if (state.view === 'all') {
    params.set('view', 'all');
    if (state.states.length > 0) params.set('states', state.states.join(','));
    if (state.statuses.length > 0) {
      params.set('statuses', state.statuses.join(','));
    }
    if (state.sort !== 'name_asc') params.set('sort', state.sort);
    if (state.page > 1) params.set('page', String(state.page));
  } else if (state.q) {
    params.set('q', state.q);
    if (state.states.length > 0) params.set('states', state.states.join(','));
    if (state.statuses.length > 0) {
      params.set('statuses', state.statuses.join(','));
    }
  }

  const qs = params.toString();
  return qs ? `?${qs}` : window.location.pathname;
}

export function syncBrowserUrl(state: UrlAppState, replace = false): void {
  const nextUrl = buildUrlSearch(state);
  const currentUrl = window.location.search || window.location.pathname;
  if (nextUrl === currentUrl) return;
  if (replace) {
    window.history.replaceState(null, '', nextUrl);
  } else {
    window.history.pushState(null, '', nextUrl);
  }
}
