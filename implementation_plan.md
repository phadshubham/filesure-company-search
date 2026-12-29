# FileSure Company Search Engine — Implementation Plan

## Goal Description
Build a fast, responsive React + Tailwind CSS web application for **chartered accountants, lawyers, and business owners** to search and verify Indian company records by **company name**, **previous (old) name**, or **company number (CIN)**.

---

## 1. CSV Dataset Analysis & Edge Cases

An automated inspection of the provided CSV (`600` records, `7` columns) revealed several critical patterns, duplicates, and inconsistencies that directly shape the search engine and UI design.

### Dataset Overview
- **Total records:** `600`
- **Columns:** `company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`
- **Missing values:** Only `old_name` has empty values (`510` empty, `90` populated). All other columns are 100% populated with zero leading/trailing whitespace.
- **Incorporation date range:** `1985-01-05` to `2024-12-17`
- **Paid-up capital range:** ₹2,00,000 (`200000`) to ₹4,99,00,000 (`49900000`)
- **States (`10`):** Uttar Pradesh (`70`), Delhi (`70`), Gujarat (`67`), Rajasthan (`65`), Karnataka (`62`), Maharashtra (`60`), West Bengal (`57`), Tamil Nadu (`52`), Kerala (`52`), Telangana (`45`)
- **Statuses (`4`):** `Active` (`339`), `Amalgamated` (`91`), `Strike Off` (`85`), `Under Liquidation` (`85`)

### Key Findings, Inconsistencies & Constraints

1. **CIN (`company_number`) is the ONLY unique identifier**
   - All `600` `company_number` values are unique and strictly follow the 21-character Indian CIN format: `U` + 5-digit NIC code + 2-letter state code + 4-digit year + `PTC`/`PLC` + 6-digit sequence (e.g., `U63241UP2023PTC100000`).
   - All `600` companies are unlisted (`U` prefix; `0` listed `L` companies).
   - State code, incorporation year, and `PTC`/`PLC` (`Private Limited` vs `Limited`) in the CIN match the corresponding row fields in `100%` of records.

2. **Heavy Name Duplication (Even Within the Same State)**
   - Out of `600` rows, there are only `424` unique exact `name` values — **`132` exact company names appear multiple times** (up to `5` times, e.g., `Manthan Logistics Private Limited`, `Kaveriya Trading Private Limited`, `Devgiri Chemicals Private Limited`, `Vasundhra Chemicals Private Limited`).
   - Even `(name, state)` is **not unique**: there are **`28` duplicate `(name, state)` groups**, including `Indrayani Chemicals Private Limited` in `Rajasthan` appearing `3` times.
   - **Impact:** Selecting or submitting an exact company name can still return multiple distinct legal entities. Every suggestion row and result tile **must** display disambiguating metadata (`company_number`, `state`, `incorporated`, `status`) so CAs and lawyers don't pick the wrong entity.

3. **Abbreviation & Formatting Inconsistencies (`name` vs `old_name`)**
   - **`Pvt Ltd` vs `Private Limited`:** `old_name` uses `Pvt Ltd` in `35` out of `90` rows (e.g., `Everline Foods Pvt Ltd`), whereas `name` **always** spells out `Private Limited` (`0` occurrences of `Pvt` in `name`).
   - **`(India)` vs `India`:** `20` current `name` values wrap `India` in parentheses — e.g., `Girnar Infra (India) Limited`, `Indrayani Packaging (India) Private Limited` — whereas `old_name` never uses parentheses (`0` occurrences).
   - **Impact:** Searching `"Everline Foods Private Limited"` must match `Everline Foods Pvt Ltd`, and searching `"Girnar Infra India"` must match `Girnar Infra (India) Limited` (with accurate character-range highlighting).

4. **Cross-Entity Overlap Between `name` and `old_name`**
   - **`29` exact strings** (and **`49` normalized names**) appear as **both** one company's current `name` and another company's `old_name`.
   - For example, `Harbourly Electricals Private Limited` is the current `name` of one company (`U35672MH2006PTC114659` / `U78609RJ2019PTC145210`) **and** the `old_name` of `Manthan Logistics Private Limited` (`U16488TG1997PTC100685`).
   - **Duplicate `old_name`s:** `4` `old_name` strings are shared by `2` different companies each (`Lotusfield Healthcare Pvt Ltd`, `Indrayani Healthcare Private Limited`, `Rangoliya Steels Private Limited`, `Aarohan Foods Pvt Ltd`).
   - **Impact:** Searching for a name that is both a current name and another company's old name should rank **current name matches** above **old name matches**, while clearly showing *"Currently known as …"* on the old-name match.

5. **High Token Overlap (Boilerplate Suffixes & Sector Words)**
   - The dataset is built from `25` brand prefixes (e.g., `Vasundhra`, `Yashodeep`, `Devgiri`, `Orchidale`, `Parvatiya`) and `12` sector words (`Chemicals`, `Steels`, `Textiles`, `Agro`, `Healthcare`, `Trading`, `Packaging`, `Electricals`, `Infra`, `Foods`, `Software`, `Logistics`), plus boilerplate legal suffixes (`Private`, `Limited`, `India`, `Pvt`, `Ltd`).
   - **Impact:** Naive fuzzy matching on full strings would let a typo in `"Private"` or `"Limited"` match hundreds of irrelevant companies. Fuzzy/edit-distance matching should prioritize **brand + sector tokens** and down-weight or normalize legal suffixes.

---

## 2. Confirmed Design Context (`/teach-impeccable`)

- **Users & Job:** Chartered accountants, lawyers, and business owners verifying corporate entities, CINs, name changes, and legal statuses quickly.
- **Branding:** **FileSure** — authoritative corporate registry & compliance lookup aesthetic.
- **Theme:** **Light mode default** (warm off-white/slate paper, deep navy/ink typography, crisp status badges) with a **Light/Dark mode toggle** in the header.
- **Multi-Result Filtering:** Lightweight **Status** (`Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`) and **State** filter chips above the 2–3 column tile grid to disambiguate duplicate company names quickly.
- **Persistence:** Write the full `## Design Context` section to `task.md` in the project root upon plan approval.

---

## 3. Proposed Architecture & Changes

We will scaffold a clean **Vite + React + TypeScript + Tailwind CSS** application in `c:\Defy Limits\filesure searchengine`:

### Data & Search Engine (`src/data/`, `src/lib/`)
#### [NEW] [companies.csv](file:///c:/Defy%20Limits/filesure%20searchengine/src/data/companies.csv)
- Store the 600-row CSV dataset cleanly and parse it into typed `CompanyRecord` objects (`company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`) at build/load time.

#### [NEW] [searchEngine.ts](file:///c:/Defy%20Limits/filesure%20searchengine/src/lib/searchEngine.ts)
- **Normalization & Tokenization:**
  - Strip punctuation like `(India)` → `India` while preserving a mapping back to original character indices for accurate highlighting.
  - Expand/alias `pvt` ↔ `private` and `ltd` ↔ `limited` so queries like `"Everline Foods Pvt"` match `"Everline Foods Private Limited"` and vice versa.
- **Multi-Signal Scoring & Ranking:**
  1. **Exact / Prefix CIN match** (`company_number`, case-insensitive, supports partial CIN like `UP2023` or `100000`).
  2. **Exact / Prefix `name` match** (highest name priority).
  3. **Substring / Partial-token `name` match**.
  4. **Exact / Prefix / Substring `old_name` match** (flagged with `matchedVia: 'old_name'` so UI renders `"Currently known as <name>"`).
  5. **Typo-tolerant Fuzzy Match (Damerau-Levenshtein / bounded edit distance)** on meaningful tokens (brand + sector words, ignoring boilerplate `private`/`limited` unless those are the only tokens), handling transpositions (`Manthna` → `Manthan`), missing letters (`Kaverya` → `Kaveriya`), and extra letters (`Vasundhara` → `Vasundhra`).
- **Highlight Range Extraction:**
  - Return exact `[start, end]` character ranges on the matched field (`name`, `old_name`, or `company_number`) so the UI highlights the matching substring/tokens cleanly.

#### [NEW] [formatters.ts](file:///c:/Defy%20Limits/filesure%20searchengine/src/lib/formatters.ts)
- Indian currency formatting (`₹1,42,00,000` using `en-IN` locale + optional Cr/Lakhs helper) for `paid_up_capital_inr`.
- Date formatting (`22 Jul 2023`) for `incorporated`.
- Status badge styling helper (`Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`).

---

### UI Components & Views (`src/components/`, `src/App.tsx`)

```mermaid
flowchart TD
    A["Home View: Search Bar (Upper Center)"] -->|Keystroke| B["Live Suggestions Dropdown (Best matches + Highlights + 'Currently known as' badge)"]
    B -->|Click Suggestion| D["Single Company KPI Card View (Search bar docked at top)"]
    A -->|Press Enter / Submit| C{"How many matches?"}
    C -->|1 Match| D
    C -->|"> 1 Matches"| E["Tiles Grid View (2-3 columns, Search bar docked at top)"]
    E -->|Click Any Tile| D
    C -->|0 Matches| F["Empty State + 'Did you mean' fuzzy suggestions"]
```

#### [NEW] [SearchBar.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/SearchBar.tsx)
- Positioned in the **upper center** on the Home view; smoothly transitions to a **docked top header** when viewing results or a single company KPI card.
- Keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`) in the live suggestion dropdown, plus clear button.
- Live dropdown shows:
  - Highlighted company `name` (or `old_name` with `"Currently known as <name>"` indicator when matched via `old_name`).
  - Highlighted `company_number` (CIN), `state`, and `status` badge for instant disambiguation.

#### [NEW] [HighlightedText.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/HighlightedText.tsx)
- Renders text with `<mark>` highlights for exact/partial/fuzzy matched segments.

#### [NEW] [CompanyTileGrid.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/CompanyTileGrid.tsx)
- Responsive grid: `1` column on mobile, `2` columns on tablet (`md:grid-cols-2`), `3` columns on desktop (`lg:grid-cols-3`).
- Each tile shows company `name` (with highlight), `old_name` ("Currently known as..." if matched via old name), `company_number` (CIN), `state`, `incorporated`, `paid_up_capital_inr`, and `status` badge.
- Clicking any tile opens the dedicated KPI Card view for that company.

#### [NEW] [CompanyKpiCard.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/CompanyKpiCard.tsx)
- Dedicated single-company KPI Card view displaying all 7 CSV fields clearly:
  - Header: Company `name`, `status` badge, `company_number` (with copy-to-clipboard button), and `old_name` banner if present.
  - KPI Metric Cards: **Paid-Up Capital (INR)**, **Incorporation Date** (plus company age), **Registered State**, and **Company Status** (with `PTC`/`PLC` entity type decoded from CIN).
- Includes a "Back to results" button when navigated from the tile grid.

---

## 4. Verification Plan

### Automated Tests
- Add Vitest unit tests (`src/lib/__tests__/searchEngine.test.ts`) covering:
  - Exact & partial CIN lookup (`U63241UP2023PTC100000`, `100000`, `UP2023`).
  - Current name vs `old_name` matching and ranking priority (including the 29 overlapping names).
  - Abbreviation normalization (`Pvt Ltd` ↔ `Private Limited`, `India` ↔ `(India)`).
  - Spelling/typing error tolerance (`Vasundhara`, `Kaverya`, `Manthna`).
  - Duplicate `(name, state)` disambiguation (all matching records returned).
- Run `npm test` and `npm run build` to verify zero TypeScript/build errors.

### Manual & Browser Verification
- Start the Vite dev server and verify in Chrome (desktop & mobile viewports):
  - Upper-center search bar on Home view, dynamic keystroke suggestions, and highlight rendering.
  - Old-name match displaying `"Currently known as <current name>"`.
  - Single-match submit → top-docked search bar + full KPI Card.
  - Multi-match submit → top-docked search bar + 2–3 column tile grid → clicking a tile opens the exact same KPI Card screen.
