import { AlertCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import companiesCsvRaw from '../data/companies.csv?raw';
import {
  AllCompaniesView,
  type DirectorySort,
} from './components/AllCompaniesView.tsx';
import { CompanyKpiCard } from './components/CompanyKpiCard.tsx';
import { CompanyTileGrid } from './components/CompanyTileGrid.tsx';
import { Header } from './components/Header.tsx';
import { HomeHero } from './components/HomeHero.tsx';
import { NoResultsView } from './components/NoResultsView.tsx';
import { SearchBar } from './components/SearchBar.tsx';
import {
  createSearchEngine,
  parseCompaniesCsv,
  type CompanyRecord,
} from './engine/index.ts';
import {
  addCompanyToHistory,
  addQueryToHistory,
  clearAllSearchHistory,
  loadSearchHistory,
  type SearchHistoryState,
} from './lib/searchHistory.ts';
import {
  parseUrlState,
  syncBrowserUrl,
  type AppView,
  type UrlAppState,
} from './lib/urlState.ts';

function toggleInList(list: string[], value: string): string[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

export function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('filesure_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('filesure_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  const parsedData = useMemo(() => {
    try {
      const result = parseCompaniesCsv(companiesCsvRaw);
      return {
        engine: createSearchEngine(result.records),
        error: null as string | null,
      };
    } catch (err) {
      return {
        engine: null,
        error:
          err instanceof Error ? err.message : 'Failed to load company dataset.',
      };
    }
  }, []);

  const engine = parsedData.engine;
  const allCompanies = useMemo(() => engine?.getAll() ?? [], [engine]);
  const allStates = useMemo(() => engine?.getStates() ?? [], [engine]);
  const allStatuses = useMemo(() => engine?.getStatuses() ?? [], [engine]);
  const oldNameCount = useMemo(
    () => allCompanies.filter((c) => Boolean(c.old_name)).length,
    [allCompanies]
  );

  const [view, setView] = useState<AppView>('home');
  const [previousView, setPreviousView] = useState<AppView>('home');
  const savedScrollYRef = useRef<number>(0);

  // Search state
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [searchStates, setSearchStates] = useState<string[]>([]);
  const [searchStatuses, setSearchStatuses] = useState<string[]>([]);

  // Directory (All Companies) state
  const [dirStates, setDirStates] = useState<string[]>([]);
  const [dirStatuses, setDirStatuses] = useState<string[]>([]);
  const [dirSort, setDirSort] = useState<DirectorySort>('name_asc');
  const [dirPage, setDirPage] = useState<number>(1);

  // Selected company for KPI card
  const [selectedCompany, setSelectedCompany] = useState<CompanyRecord | null>(
    null
  );
  const [correctedFromCin, setCorrectedFromCin] = useState<string | undefined>(
    undefined
  );

  // Persistent search & viewed company history
  const [history, setHistory] = useState<SearchHistoryState>(() =>
    loadSearchHistory()
  );

  const applyUrlState = useCallback(
    (urlState: UrlAppState) => {
      if (!engine) return;

      if (urlState.cin) {
        const found = allCompanies.find(
          (c) => c.company_number === urlState.cin
        );
        if (found) {
          setSelectedCompany(found);
          setCorrectedFromCin(undefined);
          if (urlState.q) {
            setQuery(urlState.q);
            setSubmittedQuery(urlState.q);
          } else {
            setQuery('');
            setSubmittedQuery('');
          }
          if (urlState.from === 'all') {
            setDirStates(urlState.states);
            setDirStatuses(urlState.statuses);
            setDirSort(urlState.sort);
            setDirPage(urlState.page);
          } else {
            setSearchStates(urlState.states);
            setSearchStatuses(urlState.statuses);
          }
          setPreviousView(urlState.from ?? 'home');
          setView('kpi');
          return;
        }
      }

      if (urlState.view === 'all') {
        setQuery('');
        setSubmittedQuery('');
        setSearchStates([]);
        setSearchStatuses([]);
        setSelectedCompany(null);
        setDirStates(urlState.states);
        setDirStatuses(urlState.statuses);
        setDirSort(urlState.sort);
        setDirPage(urlState.page);
        setView('all');
        return;
      }

      if (urlState.q) {
        const res = engine.search(urlState.q, {
          states: urlState.states,
          statuses: urlState.statuses,
        });
        setQuery(urlState.q);
        setSubmittedQuery(urlState.q);
        setSearchStates(urlState.states);
        setSearchStatuses(urlState.statuses);

        if (res.totalBeforeFilters === 0) {
          setSelectedCompany(null);
          setView('no_results');
        } else if (res.totalMatches === 1 && urlState.states.length === 0 && urlState.statuses.length === 0) {
          const onlyMatch = res.results[0];
          setSelectedCompany(onlyMatch.company);
          setCorrectedFromCin(
            onlyMatch.matchKind === 'fuzzy_cin'
              ? urlState.q.toUpperCase()
              : undefined
          );
          setPreviousView('home');
          setView('kpi');
        } else {
          setSelectedCompany(null);
          setView('results');
        }
        return;
      }

      // Default: Home
      setView('home');
      setQuery('');
      setSubmittedQuery('');
      setSearchStates([]);
      setSearchStatuses([]);
      setSelectedCompany(null);
      setCorrectedFromCin(undefined);
    },
    [engine, allCompanies]
  );

  // Hydrate initial state from URL on mount + listen for browser Back/Forward
  useEffect(() => {
    applyUrlState(parseUrlState());
    function handlePopState() {
      applyUrlState(parseUrlState());
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [applyUrlState]);

  // Dynamic live suggestions on every keystroke
  const liveSuggestions = useMemo(() => {
    if (!engine || !query.trim()) return [];
    return engine.search(query, { limit: 8 }).results;
  }, [engine, query]);

  // Submitted search results (with active State/Status filters)
  const searchResponse = useMemo(() => {
    if (!engine || !submittedQuery.trim()) return null;
    return engine.search(submittedQuery, {
      states: searchStates,
      statuses: searchStatuses,
    });
  }, [engine, submittedQuery, searchStates, searchStatuses]);

  function openCompanyProfile(
    company: CompanyRecord,
    fromView: AppView,
    correctedCin?: string,
    activeQueryOverride?: string
  ) {
    savedScrollYRef.current = window.scrollY;
    setPreviousView(fromView);
    setSelectedCompany(company);
    setCorrectedFromCin(correctedCin);
    setView('kpi');
    setHistory((prev) => addCompanyToHistory(prev, company));

    const qForUrl =
      activeQueryOverride ??
      (fromView === 'results' ? submittedQuery : query.trim() || undefined);

    syncBrowserUrl({
      cin: company.company_number,
      q: qForUrl || undefined,
      from:
        fromView === 'results' || fromView === 'all' ? fromView : 'home',
      states: fromView === 'all' ? dirStates : searchStates,
      statuses: fromView === 'all' ? dirStatuses : searchStatuses,
      sort: dirSort,
      page: dirPage,
    });

    window.scrollTo(0, 0);
  }

  function runSearch(rawQuery: string) {
    if (!engine) return;
    const trimmed = rawQuery.trim();
    if (!trimmed) return;

    setQuery(rawQuery);
    setSubmittedQuery(trimmed);
    setSearchStates([]);
    setSearchStatuses([]);

    const res = engine.search(trimmed);
    setHistory((prev) =>
      addQueryToHistory(prev, {
        query: trimmed,
        timestamp: Date.now(),
        totalMatches: res.totalMatches,
        singleMatchCin:
          res.results.length === 1
            ? res.results[0].company.company_number
            : undefined,
        singleMatchName:
          res.results.length === 1 ? res.results[0].company.name : undefined,
      })
    );

    if (res.totalMatches === 0) {
      setView('no_results');
      syncBrowserUrl({
        q: trimmed,
        states: [],
        statuses: [],
        sort: 'name_asc',
        page: 1,
      });
      window.scrollTo(0, 0);
    } else if (res.totalMatches === 1) {
      const onlyMatch = res.results[0];
      const corrected =
        onlyMatch.matchKind === 'fuzzy_cin' ? trimmed.toUpperCase() : undefined;
      openCompanyProfile(onlyMatch.company, 'home', corrected, trimmed);
    } else {
      setView('results');
      syncBrowserUrl({
        q: trimmed,
        states: [],
        statuses: [],
        sort: 'name_asc',
        page: 1,
      });
      window.scrollTo(0, 0);
    }
  }

  function handleBackFromKpi() {
    const target =
      previousView === 'results' ||
      previousView === 'all' ||
      previousView === 'no_results'
        ? previousView
        : 'home';
    setView(target);

    if (target === 'all') {
      syncBrowserUrl({
        view: 'all',
        states: dirStates,
        statuses: dirStatuses,
        sort: dirSort,
        page: dirPage,
      });
    } else if (target === 'results' || target === 'no_results') {
      syncBrowserUrl({
        q: submittedQuery,
        states: searchStates,
        statuses: searchStatuses,
        sort: 'name_asc',
        page: 1,
      });
    } else {
      syncBrowserUrl({ states: [], statuses: [], sort: 'name_asc', page: 1 });
    }

    const scrollY = savedScrollYRef.current;
    requestAnimationFrame(() => {
      window.scrollTo(0, scrollY);
    });
  }

  function handleGoHome() {
    setView('home');
    setQuery('');
    setSubmittedQuery('');
    setSearchStates([]);
    setSearchStatuses([]);
    setSelectedCompany(null);
    setCorrectedFromCin(undefined);
    syncBrowserUrl({ states: [], statuses: [], sort: 'name_asc', page: 1 });
    window.scrollTo(0, 0);
  }

  function handleOpenAllCompanies() {
    setQuery('');
    setSubmittedQuery('');
    setSearchStates([]);
    setSearchStatuses([]);
    setSelectedCompany(null);
    setView('all');
    syncBrowserUrl({
      view: 'all',
      states: dirStates,
      statuses: dirStatuses,
      sort: dirSort,
      page: dirPage,
    });
    window.scrollTo(0, 0);
  }

  function handleOpenCompanyByCin(cin: string) {
    const found = allCompanies.find((c) => c.company_number === cin);
    if (found) {
      openCompanyProfile(found, view === 'kpi' ? previousView : view);
    }
  }

  function updateSearchFilters(nextStates: string[], nextStatuses: string[]) {
    setSearchStates(nextStates);
    setSearchStatuses(nextStatuses);
    syncBrowserUrl(
      {
        q: submittedQuery,
        states: nextStates,
        statuses: nextStatuses,
        sort: 'name_asc',
        page: 1,
      },
      true
    );
  }

  function updateDirectoryParams(
    nextStates: string[],
    nextStatuses: string[],
    nextSort: DirectorySort,
    nextPage: number
  ) {
    setDirStates(nextStates);
    setDirStatuses(nextStatuses);
    setDirSort(nextSort);
    setDirPage(nextPage);
    syncBrowserUrl(
      {
        view: 'all',
        states: nextStates,
        statuses: nextStatuses,
        sort: nextSort,
        page: nextPage,
      },
      true
    );
  }

  if (parsedData.error || !engine) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-paper)] p-6">
        <div className="max-w-md rounded-2xl border border-rose-300 bg-[var(--bg-surface)] p-6 text-center shadow-sm">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
          <h1 className="mt-3 text-lg font-semibold text-[var(--text-ink)]">
            Unable to Load Company Registry
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            {parsedData.error}
          </p>
        </div>
      </div>
    );
  }

  const showDockedSearch = view !== 'home';

  return (
    <div className="min-h-screen bg-[var(--bg-paper)] text-[var(--text-ink)]">
      <Header
        activeSection={view === 'all' ? 'all' : 'search'}
        totalCompanies={allCompanies.length}
        darkMode={darkMode}
        history={history}
        onToggleDark={() => setDarkMode((d) => !d)}
        onGoHome={handleGoHome}
        onOpenAllCompanies={handleOpenAllCompanies}
        onReplayQuery={(q) => runSearch(q)}
        onOpenCompanyByCin={handleOpenCompanyByCin}
        onClearHistory={() => setHistory(clearAllSearchHistory())}
      />

      {showDockedSearch && (
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)]/45 py-3">
          <div className="mx-auto flex max-w-6xl justify-center px-4 sm:px-6">
            <SearchBar
              query={query}
              suggestions={liveSuggestions}
              variant="docked"
              onQueryChange={setQuery}
              onSubmit={(val) => runSearch(val ?? query)}
              onSelectCompany={(company) => {
                openCompanyProfile(company, view === 'kpi' ? previousView : view);
              }}
              onClear={() => setQuery('')}
            />
          </div>
        </div>
      )}

      {view === 'home' && (
        <HomeHero
          query={query}
          suggestions={liveSuggestions}
          totalCompanies={allCompanies.length}
          totalStates={allStates.length}
          oldNameCount={oldNameCount}
          history={history}
          onQueryChange={setQuery}
          onSubmit={(val) => runSearch(val ?? query)}
          onSelectCompany={(company) => {
            openCompanyProfile(company, 'home');
          }}
          onClear={() => setQuery('')}
          onQuickSearch={(sample) => runSearch(sample)}
          onOpenAllCompanies={handleOpenAllCompanies}
          onOpenCompanyByCin={handleOpenCompanyByCin}
        />
      )}

      {view === 'results' && searchResponse && (
        <CompanyTileGrid
          response={searchResponse}
          allStates={allStates}
          allStatuses={allStatuses}
          selectedStates={searchStates}
          selectedStatuses={searchStatuses}
          onToggleState={(st) =>
            updateSearchFilters(toggleInList(searchStates, st), searchStatuses)
          }
          onToggleStatus={(st) =>
            updateSearchFilters(searchStates, toggleInList(searchStatuses, st))
          }
          onApplyFilters={(statuses, states) =>
            updateSearchFilters(states, statuses)
          }
          onClearFilters={() => updateSearchFilters([], [])}
          onSelectCompany={(company) => openCompanyProfile(company, 'results')}
        />
      )}

      {view === 'kpi' && selectedCompany && (
        <CompanyKpiCard
          company={selectedCompany}
          correctedFromCin={correctedFromCin}
          backLabel={
            previousView === 'all'
              ? 'Back to All Companies'
              : previousView === 'results' || previousView === 'no_results'
                ? 'Back to results'
                : undefined
          }
          onBack={previousView !== 'home' ? handleBackFromKpi : undefined}
          onGoHome={handleGoHome}
        />
      )}

      {view === 'all' && (
        <AllCompaniesView
          companies={allCompanies}
          allStates={allStates}
          allStatuses={allStatuses}
          selectedStates={dirStates}
          selectedStatuses={dirStatuses}
          sortBy={dirSort}
          page={dirPage}
          onToggleState={(st) =>
            updateDirectoryParams(
              toggleInList(dirStates, st),
              dirStatuses,
              dirSort,
              1
            )
          }
          onToggleStatus={(st) =>
            updateDirectoryParams(
              dirStates,
              toggleInList(dirStatuses, st),
              dirSort,
              1
            )
          }
          onApplyFilters={(statuses, states) =>
            updateDirectoryParams(states, statuses, dirSort, 1)
          }
          onClearFilters={() => updateDirectoryParams([], [], dirSort, 1)}
          onSortChange={(s) =>
            updateDirectoryParams(dirStates, dirStatuses, s, 1)
          }
          onPageChange={(p) =>
            updateDirectoryParams(dirStates, dirStatuses, dirSort, p)
          }
          onSelectCompany={(company) => openCompanyProfile(company, 'all')}
        />
      )}

      {view === 'no_results' && (
        <NoResultsView
          query={submittedQuery}
          totalCompanies={allCompanies.length}
          onClearSearch={handleGoHome}
          onBrowseAllCompanies={handleOpenAllCompanies}
          onTrySuggestion={(sample) => runSearch(sample)}
        />
      )}
    </div>
  );
}

export default App;
