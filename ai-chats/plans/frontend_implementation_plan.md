# FileSure Frontend — Implementation Plan

## Goal Description
Design and build the responsive **React + Tailwind CSS** web application for **FileSure**, tailored for **chartered accountants, lawyers, and business owners**, powered by the locked-in search engine in `src/engine/`.

> [!IMPORTANT]
> **Search Engine Lock-In:** All files in `src/engine/` remain **untouched**. The frontend consumes `createSearchEngine`, `parseCompaniesCsv`, and types strictly through `src/engine/index.ts`.

---

## User Experience & View Architecture

```mermaid
flowchart TD
    H["Header: FileSure Logo | Search | All Companies | Light/Dark Toggle"]
    HOME["Home View: Upper-Center Search Bar + Live Keystroke Dropdown"]
    DROP["Live Dropdown: Highlighted Matches + 'Currently known as ...' + CIN/State/Status"]
    TILES["Multi-Result View: Top-Docked Search + Same-Name Banner + State/Status Chips + 2-3 Col Tiles"]
    KPI["Single-Company KPI Card View: Top-Docked Search + Full 7-Field Registry Dossier"]
    ALL["All Companies Directory: Independent & Combined State + Status Filters + Pagination"]

    HOME -->|Keystroke| DROP
    DROP -->|Select Item| KPI
    HOME -->|Submit = 1 Match| KPI
    HOME -->|Submit > 1 Matches| TILES
    TILES -->|Click Tile| KPI
    H -->|All Companies Tab| ALL
    ALL -->|Click Company| KPI
```

### 1. Aesthetic & Typography Direction
- **Theme:** Light mode default with warm archival paper (`#F7F6F2`), deep ink typography (`#0F172A`), crisp hairline borders (`#E2DFD7`), and institutional forest-emerald / navy accents; includes a **Light/Dark mode toggle** (`#0E1117` dark surface, `#EDECE8` text) persisted in `localStorage`.
- **Typography:** Editorial display heading (`Newsreader` / `Fraunces` via Google Fonts) paired with crisp humanist sans-serif (`Plus Jakarta Sans`) for UI & `tabular-nums` for CINs, incorporation dates, and ₹ Paid-Up Capital.
- **Status Badges:** Semantic, accessible pill badges for `Active` (emerald), `Amalgamated` (indigo), `Strike Off` (rose), and `Under Liquidation` (amber).

---

## Proposed Changes

### Tooling & Dependencies
#### [MODIFY] [package.json](file:///c:/Defy%20Limits/filesure%20searchengine/package.json)
- Add `react`, `react-dom`, `lucide-react` (crisp 1.5px stroke icons), and devDependencies `vite`, `@vitejs/plugin-react`, `@types/react`, `@types/react-dom`, `tailwindcss`, `@tailwindcss/vite`.
- Add `"dev": "vite"`, `"build": "vite build"`, and `"preview": "vite preview"` scripts while preserving `"test"` and `"benchmark"`.

#### [NEW] [vite.config.ts](file:///c:/Defy%20Limits/filesure%20searchengine/vite.config.ts) & [index.html](file:///c:/Defy%20Limits/filesure%20searchengine/index.html)
- Configure Vite with `@vitejs/plugin-react` and `@tailwindcss/vite`.
- Load Google Fonts (`Newsreader` + `Plus Jakarta Sans`) and set page title `"FileSure — Corporate Registry & CIN Search"`.

#### [NEW] [src/index.css](file:///c:/Defy%20Limits/filesure%20searchengine/src/index.css)
- Tailwind v4 `@import "tailwindcss";`, custom CSS variables for light/dark surfaces, smooth transitions, and `<mark>` highlight styling.

---

### Frontend Utilities (`src/lib/`)
#### [NEW] [formatters.ts](file:///c:/Defy%20Limits/filesure%20searchengine/src/lib/formatters.ts)
- `formatInr(amount)`: Indian numbering format (`₹1,42,00,000`) + readable Lakhs/Crores helper (`₹1.42 Cr`).
- `formatDate(iso)`: `22 Jul 2023` + company age calculation.
- `decodeCinMeta(cin)`: Extracts entity type (`Private Limited (PTC)` / `Public Limited (PLC)`) and listing status (`Unlisted (U)`).
- `getStatusStyles(status)`: Consistent light/dark badge classes.

---

### UI Components (`src/components/`)

#### [NEW] [Header.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/Header.tsx)
- **FileSure** brand mark (resets to Home view on click), **Search** & **All Companies (600)** navigation tabs, **Recent History** popover button (showing saved query history + recently viewed companies with `"Clear"`), and **Light/Dark** theme toggle.

#### [NEW] [HomeHero.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/HomeHero.tsx)
- **Upper-Center Composition (`pt-14 md:pt-24`):**
  - **Eyebrow:** `INDIAN CORPORATE REGISTRY · 600 VERIFIED ENTITIES`
  - **Main Heading (`<h1>`):** Editorial `Newsreader` serif (`clamp(2rem, 4vw, 3rem)`): *"Verify any company by name, former name, or CIN."*
  - **Subheading:** *"Instant lookup across active, amalgamated, strike-off, and liquidation records."*
  - **Search Bar Sizing:** `max-w-2xl w-full`, `h-14 md:h-16` (`56px–64px`), `text-base md:text-lg`, leading search icon, `/` keyboard shortcut badge, clear button, and primary `"Search"` submit button.
  - **Intentional Use of Empty Space:**
    1. **Example Query Chips:** 3 clickable sample queries demonstrating current name (`Manthan Logistics`), CIN (`U63241UP2023PTC100000`), and old name (`Everline Foods Pvt Ltd`).
    2. **Recent Searches & Viewed Companies Strip:** Rendered from `localStorage` (`filesure_history_v1`) when history exists—clicking a past query restores its exact results view; clicking a recently viewed company opens its KPI Card.
    3. **Minimal Registry Summary Strip:** Hairline-divided footer stats (`600 Entities` · `10 States` · `90 Name Changes Tracked` · `Browse All Companies →`).

#### [NEW] [NoResultsView.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/NoResultsView.tsx)
- Shown when a submitted query returns `0` matches:
  - **Top-Docked Search Bar** stays at the top for instant query editing, paired with a **`"← Back to Home"`** button.
  - **No Results Notice Banner:** Echoes the query (`No companies matched "xyz"`), offers 1-line search tips, and provides **"Back to Home"** and **"Recent Searches"** quick actions.
  - **All Companies Directory Below:** Directly below the No Results banner, embeds `AllCompaniesView` (*"No matches for 'xyz' — Browse all 600 registered companies below"*) with full **State** and **Status** filters so the user never hits a dead end.

#### [NEW] [searchHistory.ts](file:///c:/Defy%20Limits/filesure%20searchengine/src/lib/searchHistory.ts)
- Persists up to `15` recent search queries (`{ query, timestamp, totalMatches, singleMatchCin? }`) and up to `10` recently viewed companies (`{ company_number, name, status, state, viewedAt }`) in `localStorage`, with safe JSON parsing and a `clearHistory()` helper.

#### [NEW] [HighlightedText.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/HighlightedText.tsx)
- Renders any string with `<mark>` spans using exact `HighlightRange[]` returned by `src/engine/`.

#### [NEW] [SearchBar.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/SearchBar.tsx)
- **Positioning:** Upper-center hero placement on Home view; docks cleanly to a compact top bar on Results, KPI Card, and All Companies views, preserving the user's original search query.
- **Dynamic Live Suggestions:** Updates on every keystroke (`limit: 8`), supports `ArrowUp`/`ArrowDown`/`Enter`/`Escape`, and clearly differentiates:
  - **Current Name match:** Highlighted `name`, `company_number`, `state`, `status`.
  - **Previous Name (`old_name`) match:** Highlighted `old_name` as the matched line with explicit **`Currently known as <current name>`** right below it and a `Former Name` tag.
  - **CIN match:** Highlighted `company_number` alongside `name`, `state`, and `status`.

#### [NEW] [CompanyTileGrid.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/CompanyTileGrid.tsx)
- **Same-Name Disambiguation Banner:** Rendered right below the search bar whenever `response.hasSameNameDuplicates` is true, explaining that companies sharing a name are differentiated by CIN, incorporation date, state, and status.
- **State & Status Filter Chips:** Quick filter pills above the grid, plus a **filter-elimination recovery banner** (*"No results match the active filters — X matches found without filters"* + 1-click **"Clear filters"**).
- **2–3 Column Tile Grid:** `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`. Shows the **current `name`** as the primary heading, and when `old_name` is present (or matched), displays **`Formerly known as <old_name>`** (highlighted) right below it, alongside `company_number`, `state`, `incorporated`, `paid_up_capital_inr`, and `status`. Clicking any tile saves scroll position and opens the KPI Card view.

#### [NEW] [CompanyKpiCard.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/CompanyKpiCard.tsx)
- Dedicated single-company KPI dossier view (identical whether reached via 1-match submit, suggestion click, tile click, or All Companies directory):
  - **Header:** Current company `name`, `status` badge, `company_number` with 1-click copy-to-clipboard, and **`Formerly known as <old_name>`** banner below the current name when present.
  - **KPI Cards Grid:**
    1. **Paid-Up Capital (INR)** (`₹1,42,00,000` + Cr/Lakhs)
    2. **Incorporation Date** (`22 Jul 2023` + **`X years since incorporation`**)
    3. **Registered State** (`Uttar Pradesh`, etc.)
    4. **Company Status & Type** (`Active` / `Strike Off` / `Amalgamated` / `Under Liquidation` + `Private Limited (PTC)` / `Limited (PLC)`)
  - **`"← Back to results"`** button that restores the exact **search query**, **active filters**, and **scroll position**.

#### [NEW] [AllCompaniesView.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/AllCompaniesView.tsx)
- Directory of all `600` companies with **State** and **Status** filters working **separately or together**, sort controls (`Name A–Z`, `Newest/Oldest Incorporated`, `Highest Capital`), result count, and pagination (`24` per page). Clicking any company opens `CompanyKpiCard`.

#### [NEW] [App.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/App.tsx)
- Loads `data/companies.csv?raw` via `parseCompaniesCsv` with a defensive error state if CSV parsing fails, initializes `createSearchEngine` once via `useMemo`, and coordinates Home / Multi-Result Tiles / Single KPI Card / All Companies views.

---

## Verification Plan

### Automated Checks
- `npx tsc --noEmit` — zero TypeScript errors.
- `npm test` — all `13` existing engine unit tests still pass untouched.
- `npm run build` — production Vite bundle builds cleanly.

### Browser & Responsive Verification
- Start `npm run dev` and verify in Chrome on both **desktop (`1280×800`)** and **mobile (`390×844`)**:
  - Home upper-center search bar, dynamic keystroke dropdown, match highlighting, and `"Currently known as …"` display on `old_name` matches.
  - 1-match submit → top-docked search bar + KPI Card.
  - Multi-match submit (`"Indrayani Chemicals Private Limited"`) → top-docked search bar + same-name disambiguation banner + 2–3 column tile grid → tile click → KPI Card.
  - **All Companies** directory → State-only, Status-only, and combined State + Status filtering.
  - Light/Dark mode toggle.
