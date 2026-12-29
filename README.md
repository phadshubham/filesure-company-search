# FileSure — Corporate Registry & CIN Search Engine

**Live Demo:** https://filesure-company-search-three-orcin.vercel.app

FileSure is a client-side company search engine and registry browser built for chartered accountants, lawyers, and business owners who need to verify Indian corporate entities by registered name, former name (`old_name`), or 21-character Corporate Identification Number (CIN).

It solves three practical problems in corporate registry lookups:
1. **Name ambiguity:** Multiple distinct legal entities often share the exact same registered name (even within the same state), requiring immediate disambiguation via CIN, incorporation date, and status.
2. **Historical name changes:** Searching by a company's previous name (`Pvt Ltd` vs `Private Limited`) must surface the current legal entity while clearly indicating its former name.
3. **Input errors:** Users frequently omit characters, transpose letters, or misread digits in a 21-character CIN or company name.

---

## Key Features

- **Dynamic Search-as-You-Type:** Updates on every keystroke with character-range `<mark>` highlighting on the matched field (`name`, `old_name`, or `company_number`), keyboard navigation (`/` to focus, `↑`/`↓` to select, `Enter` to submit), and a `Former Name` / `Currently known as` indicator for historical matches.
- **Tolerant Company Name & CIN Matching:** Normalizes `(India)` parentheses while preserving `India` as a differentiating token, aliases `Pvt Ltd` and `Private Limited`, handles spelling mistakes at any position in a word, and recovers from missing, transposed, or incorrect characters in full/near-full CINs with an explicit corrected-CIN notice.
- **Disambiguated Results & Single-Entity KPI Dossier:**
  - Single-match queries and suggestion selections open a KPI dossier displaying all 7 CSV fields, 1-click CIN copy, paid-up capital in Indian numbering (`₹` / Cr / L), years since incorporation, and decoded `PTC`/`PLC` entity type.
  - Multi-match queries open a 2–3 column responsive tile grid with a same-name disambiguation banner showing the exact duplicate count, `Formerly known as` labels, and State/Status filters.
- **All Companies Directory & Mobile Filter Bottom Sheet:** Browse all 600 records with independent or combined State and Status filters, sorting (`Name`, `Incorporation Date`, `Paid-Up Capital`), and pagination (`24` per page). On mobile (`< 768px`), filters collapse into a bottom sheet with `Clear` and `Apply Filters`.
- **Shareable URLs, History & Theme:** Syncs `/?cin=...`, `/?q=...&states=...&statuses=...`, and `/?view=all` with `history.pushState`/`popstate` for reload and browser Back/Forward support; persists recent queries and viewed profiles in `localStorage`; includes a Light/Dark mode toggle.

### Screenshots

| Desktop Home | Live Old-Name Suggestions |
|---|---|
| ![Desktop Home](aa/desktop_home.png) | ![Desktop Suggestions](aa/desktop_suggestions.png) |

| Multi-Match Results Grid | Single-Entity KPI Card |
|---|---|
| ![Desktop Results Grid](aa/desktop_results_grid.png) | ![Desktop KPI Card](aa/desktop_kpi_card.png) |

| Mobile Home (`390px`) | Mobile Filter Bottom Sheet |
|---|---|
| ![Mobile Home](aa/mobile_home.png) | ![Mobile Filter Sheet](aa/mobile_filter_sheet.png) |

---

## Dataset Analysis & Challenges

Inspection of [data/companies.csv](data/companies.csv) (`600` records, `7` columns: `company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`) surfaced several structural constraints that shaped the engine:

| Finding | Count / Scope | Engineering Impact |
|---|---|---|
| **Unique CINs** | `600 / 600` unique, 21-char `U` format | `company_number` is the only reliable unique key; state code, year, and `PTC`/`PLC` match row fields 100%. |
| **Duplicate exact names** | `132` names repeat (up to `5x`); `424` unique names | Exact-name searches frequently return multiple legal entities; tiles and suggestions must surface CIN, state, and date. |
| **Same-state duplicates** | `28` `(name, state)` duplicate groups (e.g., `Indrayani Chemicals Private Limited` in `Rajasthan` × `3`) | State alone cannot disambiguate; `0` pairs are identical across all non-CIN columns. |
| **`India` differentiation** | `93` pairs differ **only** by the word `India` | Strip parentheses around `(India)` -> `India`, but keep `India` as a weighted token rather than treating it as a stopword. |
| **Abbreviation mismatch** | `35 / 90` `old_name`s use `Pvt Ltd`; `0` in `name` | Canonicalize `pvt` <-> `private` and `ltd` <-> `limited` during tokenization while mapping highlights back to original character offsets. |
| **Current vs. Old name overlap** | `29` exact (`49` normalized) strings appear as both one company's `name` and another's `old_name` | Current `name` matches must rank above `old_name` matches, while `old_name` matches must still surface in top results. |
| **High token overlap** | `25` brand prefixes × `12` sector words + legal suffixes | Fuzzy matching must apply only to meaningful tokens (brand/sector/`India`), never to boilerplate suffixes (`Private`/`Limited`). |

---

## System Architecture

The search core (`src/engine/`) is strictly decoupled from React and DOM APIs so ranking, normalization, and fuzzy logic can be tested, benchmarked, and evolved independently of the UI.

```mermaid
flowchart LR
    CSV["data/companies.csv (600 rows)"] -->|?raw import| PARSER["src/engine/csvParser.ts"]
    PARSER --> ENGINE["src/engine/searchEngine.ts (createSearchEngine)"]

    subgraph SearchCore["Decoupled Search Engine (src/engine/)"]
        NORM["normalizer.ts (India & Pvt/Ltd canonicalization + index map)"]
        FUZZY["fuzzy.ts (Bounded Damerau-Levenshtein)"]
        ENGINE --> NORM
        ENGINE --> FUZZY
    end

    subgraph Frontend["React + Tailwind UI (src/)"]
        APP["App.tsx (View & Filter Coordinator)"]
        URL["lib/urlState.ts (pushState / popstate)"]
        HIST["lib/searchHistory.ts (localStorage)"]
        SB["SearchBar.tsx (Live Combobox)"]
        GRID["CompanyTileGrid.tsx & AllCompaniesView.tsx"]
        KPI["CompanyKpiCard.tsx"]

        APP <--> URL
        APP <--> HIST
        APP --> SB
        APP --> GRID
        APP --> KPI
    end

    ENGINE -->|SearchResponse + HighlightRange| APP
```

---

## How the Search Engine Works

### 1. Dual Matching Pipelines
- **Identifier (CIN) Pipeline (`evaluateCin`):** Triggered when the cleaned alphanumeric query contains digits or CIN prefixes (`U`/`L` + state code, `PTC`/`PLC`).
  - Supports lowercase and space/hyphen-padded input (`u63241 up2023 ptc 100000`).
  - Supports exact, prefix (`U63241UP`), and exact substring segment (`UP2023`, `100137`) matching.
  - **Guard against year-bleed:** Damerau-Levenshtein edit distance (`<= 2`) is **only** enabled for full or near-full CINs (`>= 14` characters). Short segments like `UP2023` never fuzzy-match `UP2022` or `UP2024`.
- **Name & Old-Name Pipeline (`evaluateNameField`):**
  - Builds a character index map (`normalizeWithMap`) so normalized matches (e.g., `Girnar Infra India` against `Girnar Infra (India) Limited`) highlight the exact original characters.
  - Applies bounded Damerau-Levenshtein edit distance (`0` edits for `<= 3` chars, `1` for `<= 6`, `2` for `> 6`) only on non-boilerplate tokens (`queryNorm.length >= 2`), preventing single-character or garbage-string noise.

### 2. Ranking Hierarchy & Closeness Scoring
Results are ranked strictly by query relevance—company `status` (`Active`, `Strike Off`, `Amalgamated`, `Under Liquidation`) has **zero ranking bias**:

1. `exact_cin` (`10000`)
2. `exact_name` (`9000`)
3. `exact_old_name` (`8500`) — ranks above partial current-name matches
4. `prefix_cin` (`8000`)
5. `prefix_name` (`7200`) / `all_tokens_name` (`6800`)
6. `prefix_old_name` (`6400`) / `all_tokens_old_name` (`6000`)
7. `partial_cin` (`5400`)
8. `partial_name` (`4800`) / `partial_old_name` (`4500`)
9. `fuzzy_cin` (`3800`, `-150` per edit)
10. `fuzzy_name` (`3200`) / `fuzzy_old_name` (`3050`, `-120` per edit)

**Closeness & Legal-Form Alignment (`computeClosenessBonus`):**
- `+150` when `India` presence matches between query and field.
- `+250` when legal-form boilerplate (`Private Limited` vs `Limited`) and total token count match exactly.
- `-40` per extra unmatched field token (e.g., `"Udaan Electricals Limited"` ranks `Udayan Electricals Limited` (`old_name`) above `Udayan Electricals Private Limited`).

### 3. Benchmark Results (`npm run benchmark`)

| Scenario | Individual Top-1 | Score-Group Top-1 | Top-5 Recall | Any-Match | Avg Latency |
|---|---|---|---|---|---|
| Exact CIN (`600`) | 100.00% | 100.00% | 100.00% | 100.00% | 2.101 ms |
| Lowercase + Spaced CIN (`600`) | 100.00% | 100.00% | 100.00% | 100.00% | 5.477 ms |
| CIN Missing Middle Char (`600`) | 100.00% | 100.00% | 100.00% | 100.00% | 2.011 ms |
| CIN Wrong Last Digit (`600`) | 100.00% | 100.00% | 100.00% | 100.00% | 2.044 ms |
| CIN Wrong State Letter (`600`) | 100.00% | 100.00% | 100.00% | 100.00% | 2.052 ms |
| Exact Current Name (`600`) | 69.50% | 100.00% | 100.00% | 100.00% | 3.146 ms |
| Current Name — Middle/First/End/Double Typos (`600` each) | 69.50% | 100.00% | 100.00% | 100.00% | 3.095–3.223 ms |
| Exact Old Name (`90`) | 38.89% | 41.11% | 100.00% | 100.00% | 2.946 ms |
| Old Name — Brand Typo (`90`) | 38.89% | 41.11% | 100.00% | 100.00% | 3.007 ms |
| Irrelevant / Invalid Queries (`10`) | 0 false positives | — | — | — | — |

*Note: `69.50%` Individual Top-1 on Exact Current Name is the mathematical ceiling because `132` names repeat across the `600` records. Similarly, `53` of `90` `old_name` queries share exact tokens with another company's current `name` (`100%` Top-5 recall; see [search_failures_report.md](search_failures_report.md)).*

---

## Codebase Structure

```text
.
├── data/
│   └── companies.csv                # 600-company dataset
├── src/
│   ├── engine/                      # Framework-agnostic search core
│   │   ├── __tests__/
│   │   │   └── searchEngine.test.ts # 13 Vitest unit tests
│   │   ├── benchmark.ts             # 600-company & typo stress-test runner
│   │   ├── csvParser.ts             # Defensive RFC-4180 CSV parser
│   │   ├── fuzzy.ts                 # Bounded Damerau-Levenshtein distance
│   │   ├── index.ts                 # Public engine barrel exports
│   │   ├── normalizer.ts            # Tokenization, India/Pvt/Ltd rules, index map
│   │   ├── searchEngine.ts          # Ranking, CIN pipeline, highlighting
│   │   └── types.ts                 # Shared TypeScript interfaces
│   ├── components/
│   │   ├── AllCompaniesView.tsx     # 600-company directory with sort & pagination
│   │   ├── CompanyKpiCard.tsx       # Single-company 7-field KPI dossier
│   │   ├── CompanyTile.tsx          # Shared company card component
│   │   ├── CompanyTileGrid.tsx      # 2–3 column search results + same-name notice
│   │   ├── DesktopFilterBar.tsx     # Shared desktop Status & State filter chips
│   │   ├── ErrorBoundary.tsx        # React runtime error recovery boundary
│   │   ├── FilterBottomSheet.tsx    # Mobile filter drawer with Clear & Apply
│   │   ├── Header.tsx               # Navigation, History popover, theme toggle
│   │   ├── HighlightedText.tsx      # Offset-based <mark> renderer
│   │   ├── HomeHero.tsx             # Upper-center landing search & recent history
│   │   ├── NoResultsView.tsx        # Empty-match view with sample queries
│   │   └── SearchBar.tsx            # ARIA combobox with live dropdown
│   ├── lib/
│   │   ├── formatters.ts            # INR, dates, CIN decoding, status badges
│   │   ├── searchHistory.ts         # localStorage query & profile history
│   │   └── urlState.ts              # Query-param serialization & popstate sync
│   ├── App.tsx                      # Root state & view coordinator
│   ├── index.css                    # Tailwind v4 theme variables & highlight styles
│   └── main.tsx                     # React entry point wrapped in ErrorBoundary
├── aa/                              # Desktop & mobile verification screenshots
├── ai-chats/                        # Chronological AI conversation & plan exports
├── search_failures_report.md        # Detailed analysis of the 53 old-name collisions
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Installation & Setup

### Prerequisites
- **Node.js** `>= 22.12` (tested on `v24.14.0`; `npm run benchmark` uses `--experimental-strip-types`)
- **npm** `>= 10`

### Steps
1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd filesure-searchengine
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173`.
4. **Run engine unit tests:**
   ```bash
   npm test
   ```
5. **Run the 600-company search benchmark:**
   ```bash
   npm run benchmark
   ```
6. **Typecheck and build for production:**
   ```bash
   npm run build
   ```

---

## Limitations & Scaling to a Larger Database

The current architecture is optimized for a 600-record dataset (`~61 KB` CSV). Scaling to `100,000+` or `1,000,000+` corporate records (e.g., full MCA registry) introduces the following constraints:

1. **Bundle Size & Initial Parse:** Importing `companies.csv?raw` bundles the entire dataset into the initial JS chunk. For larger datasets, data should be served via an HTTP API or paged/indexed binary format rather than bundled client-side.
2. **Linear Scan (`O(N)` per keystroke):** `searchEngine.ts` evaluates all indexed records synchronously on every keystroke (`~2–5 ms` at 600 rows). At `50,000+` rows, synchronous Damerau-Levenshtein across all records would cause input lag. Mitigation:
   - Move search to a backend engine (PostgreSQL `pg_trgm` + GIN indexes, Elasticsearch/OpenSearch, or Meilisearch/Typesense) with a `100–150 ms` debounced API call, **or**
   - For medium client-side datasets (`5k–25k` rows), offload the engine to a **Web Worker** with an inverted token/n-gram pre-filter before running edit distance.
3. **Result Rendering:** `CompanyTileGrid` renders all matching tiles without virtualization; broad queries on a large dataset would need server-side pagination or list virtualization.

---

## AI-Assisted Development

This project was developed iteratively with **Google Antigravity** (using **Gemini**), **TypeScript**, **Vitest**, and **Playwright** for automated desktop (`1280×800`) and mobile (`390×844`) browser verification.

The complete, unedited chronological conversation—including initial dataset analysis, UX decisions, ranking revisions, code audit, and scope steering—along with the implementation plans are preserved in:
- [ai-chats/antigravity-readable.md](ai-chats/antigravity-readable.md) (formatted, readable transcript)
- [ai-chats/antigravity-original.md](ai-chats/antigravity-original.md) (raw unformatted export)
- [ai-chats/plans/](ai-chats/plans/)
