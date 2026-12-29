# FileSure Company Search Engine — Walkthrough

## What Was Built

### 1. Standalone Search Engine (`src/engine/` — Locked In)
- **[csvParser.ts](file:///c:/Defy%20Limits/filesure%20searchengine/src/engine/csvParser.ts):** Defensive CSV loader for all `600` companies with header/row validation and `CsvLoadError` handling.
- **[normalizer.ts](file:///c:/Defy%20Limits/filesure%20searchengine/src/engine/normalizer.ts) & [fuzzy.ts](file:///c:/Defy%20Limits/filesure%20searchengine/src/engine/fuzzy.ts):** Parentheses normalization (`(India)` → `India` while preserving `India` as a differentiating token), `Pvt Ltd` ↔ `Private Limited` aliasing, Damerau-Levenshtein typo tolerance, and a dedicated CIN pipeline (exact, lowercase/space-insensitive, partial segments, and fuzzy matching only on full/near-full CINs).
- **[searchEngine.ts](file:///c:/Defy%20Limits/filesure%20searchengine/src/engine/searchEngine.ts):** Status-neutral ranking hierarchy (`Exact CIN` → `Exact Name` → `Exact Old Name` → `Prefix/Partial Name` → `Prefix/Partial Old Name` → `Fuzzy Name` → `Fuzzy Old Name`) with legal-form/token-count alignment and exact highlight ranges.

### 2. React + Tailwind CSS Frontend (`src/`)
- **[HomeHero.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/HomeHero.tsx) & [SearchBar.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/SearchBar.tsx):** Upper-center hero search bar (`/` shortcut, `↑↓` keyboard navigation), dynamic keystroke suggestions with `<mark>` highlighting, and **`Former Name` + `Currently known as <current name>`** display on `old_name` matches.
- **[CompanyTileGrid.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/CompanyTileGrid.tsx):** Top-docked search bar, **Same-Name Disambiguation Banner**, State & Status filter chips (with filter-elimination recovery), and a 2–3 column responsive tile grid showing current `name` and **`Formerly known as <old_name>`**.
- **[CompanyKpiCard.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/CompanyKpiCard.tsx):** Full 7-field KPI dossier with 1-click CIN copy, `Formerly known as` banner, INR Paid-Up Capital, `years since incorporation`, State, and decoded `PTC`/`PLC` entity type.
- **[AllCompaniesView.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/AllCompaniesView.tsx) & [NoResultsView.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/NoResultsView.tsx):** Full 600-company directory with independent and combined **State** + **Status** filters, sorting, and pagination—also embedded below the No Results banner with a `"Back to Home"` action.
- **[searchHistory.ts](file:///c:/Defy%20Limits/filesure%20searchengine/src/lib/searchHistory.ts) & [App.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/App.tsx):** `localStorage` persistence for recent queries and viewed profiles, Light/Dark mode toggle, and preservation of query, filters, and scroll position on `"← Back to results"`.

---

## Verification Results
- **Engine Unit Tests (`npm test`):** `13/13` passed (`src/engine/__tests__/searchEngine.test.ts`).
- **TypeScript & Production Build (`npm run build`):** `tsc --noEmit && vite build` passed with `0` errors (`dist/` built in `1.50s`).
- **Dev Server:** Running at `http://localhost:5173`.
- **Automated Chrome Inspection:** Blocked because Chrome remote debugging (`DevToolsActivePort`) is not enabled on the host machine; manual verification in your browser at `http://localhost:5173` is recommended.

---

## Playwright Desktop (`1280×800`) & Mobile (`390×844`) Verification

- **Functional E2E Checks:** **32 / 32 passed** (`0` failures) across Desktop & Mobile.
- **Layout / Overflow / Clipping / Overlap Audit:** **0** issues across all views.
- **Console / Page Errors:** **0** errors.

### Desktop & Mobile Screenshots

````carousel
![Desktop Home](/C:/Users/Space/.gemini/antigravity/brain/c80c7941-7646-4965-b464-69c38e629ca6/desktop_home.png)
<!-- slide -->
![Desktop Live Suggestions](/C:/Users/Space/.gemini/antigravity/brain/c80c7941-7646-4965-b464-69c38e629ca6/desktop_suggestions.png)
<!-- slide -->
![Desktop Multi-Match Results Grid](/C:/Users/Space/.gemini/antigravity/brain/c80c7941-7646-4965-b464-69c38e629ca6/desktop_results_grid.png)
<!-- slide -->
![Desktop Single KPI Card](/C:/Users/Space/.gemini/antigravity/brain/c80c7941-7646-4965-b464-69c38e629ca6/desktop_kpi_card.png)
<!-- slide -->
![Desktop No Results View](/C:/Users/Space/.gemini/antigravity/brain/c80c7941-7646-4965-b464-69c38e629ca6/desktop_no_results.png)
<!-- slide -->
![Mobile Home](/C:/Users/Space/.gemini/antigravity/brain/c80c7941-7646-4965-b464-69c38e629ca6/mobile_home.png)
<!-- slide -->
![Mobile Results Grid](/C:/Users/Space/.gemini/antigravity/brain/c80c7941-7646-4965-b464-69c38e629ca6/mobile_results_grid.png)
<!-- slide -->
![Mobile All Companies](/C:/Users/Space/.gemini/antigravity/brain/c80c7941-7646-4965-b464-69c38e629ca6/mobile_all_companies.png)
````
