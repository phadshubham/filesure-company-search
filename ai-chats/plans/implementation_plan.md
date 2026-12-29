# FileSure Company Search Engine — Implementation Plan

## Goal Description
Build a fast, responsive React + Tailwind CSS web application (**FileSure**) for **chartered accountants, lawyers, and business owners** to search, browse, and verify Indian company records by **company name**, **previous (old) name**, or **company number (CIN)**.

---

## 1. CSV Dataset Analysis & Edge Cases

An automated inspection of the `600`-row CSV (`7` columns) revealed several critical patterns, duplicates, and inconsistencies that directly shape the search engine and UI.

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

2. **Heavy Name Duplication & Differentiating Factors**
   - Out of `600` rows, there are only `424` unique exact `name` values — **`132` exact company names appear multiple times** (up to `5` times, e.g., `Manthan Logistics Private Limited`, `Kaveriya Trading Private Limited`).
   - Even `(name, state)` is **not unique**: there are **`28` duplicate `(name, state)` groups**, including `Indrayani Chemicals Private Limited` in `Rajasthan` appearing `3` times (`U56674RJ1991PTC160417`, `U28295RJ2014PTC169596`, `U92391RJ2004PTC176994`).
   - **All-column check:** `0` pairs are identical across all non-CIN columns. Even when `name` and `state` match, the entities differ in `company_number`, `incorporated`, `paid_up_capital_inr`, and often `status` or `old_name`.
   - **UI Impact:** When search results contain multiple companies sharing the same `name`, display a clear **disambiguation notice below the search bar**: *"Multiple companies share the same name — differentiated by Company Number (CIN), incorporation date, state, and status."*

3. **`India` is a Significant Differentiating Token (93 Pairs)**
   - **`93` pairs** of registered companies in the dataset differ **only** by the word `India` — for example:
     - `U78609RJ2019PTC145210`: `Harbourly Electricals Private Limited` (Rajasthan)
     - `U35672MH2006PTC114659`: `Harbourly Electricals India Private Limited` (Maharashtra)
   - Meanwhile, `20` current `name` values wrap `India` in parentheses (`Girnar Infra (India) Limited`), whereas `old_name` never uses parentheses (`0` occurrences).
   - **Impact:** We normalize parentheses around `(India)` → `India` for matching, **but `India` itself is preserved as a significant token** in both matching and ranking so `Harbourly Electricals India Private Limited` and `Harbourly Electricals Private Limited` are never conflated.

4. **`Pvt Ltd` vs `Private Limited` & `name` ↔ `old_name` Overlap**
   - `old_name` uses `Pvt Ltd` in `35` of `90` rows (e.g., `Harbourly Electricals Pvt Ltd` for `Vasundhra Healthcare Private Limited`), whereas `name` always spells out `Private Limited`.
   - `29` exact strings (`49` normalized) appear as **both** one company's current `name` and another company's `old_name` (e.g., `Harbourly Electricals Private Limited` is the current name of `U78609RJ2019PTC145210` AND the `old_name` of `U16488TG1997PTC100685`, `Manthan Logistics Private Limited`).
   - `4` `old_name` strings are shared by `2` different companies each (`Lotusfield Healthcare Pvt Ltd`, `Indrayani Healthcare Private Limited`, `Rangoliya Steels Private Limited`, `Aarohan Foods Pvt Ltd`).

5. **High Token Overlap**
   - Names are built from `25` brand prefixes and `12` sector words plus legal suffixes (`Private`, `Limited`, `Pvt`, `Ltd`). Fuzzy matching must weight brand + sector + `India` tokens rather than letting typos in `Private` or `Limited` match hundreds of unrelated companies.

---

## 2. Confirmed Design Context (`/teach-impeccable`)

- **Users & Job:** Chartered accountants, lawyers, and business owners verifying corporate entities, CINs, name changes, and legal statuses quickly.
- **Branding:** **FileSure** — authoritative corporate registry & compliance lookup aesthetic.
- **Theme:** **Light mode default** (warm off-white/slate paper, deep navy/ink typography, crisp status badges) with a **Light/Dark mode toggle** in the header.
- **Browse & Filter:**
  - **All Companies Directory** section where users can browse all `600` companies and filter by **State** and **Status** **separately or together**.
  - Lightweight **Status** and **State** filter chips on the multi-result search grid as well.
- **Persistence:** Write the full `## Design Context` section to `task.md` in the project root upon plan approval.

---

## 3. Search Engine Design (`src/lib/searchEngine.ts`)

### A. Separate Company Identifier (CIN) Matching Pipeline
Queries are cleaned (`trim`, uppercase, strip internal spaces/hyphens/punctuation) and routed through a dedicated CIN matcher when they look like an identifier (contains digits, or starts with `U`/`L` followed by digits/state code, or matches CIN segments):
1. **Exact CIN match** (case-insensitive, space-insensitive: `" u63241 up2023 ptc 100000 "` → `U63241UP2023PTC100000`).
2. **Prefix CIN match** (`"U63241UP"` or `"u26441"`).
3. **Partial / Segment CIN match** (`"UP2023"`, `"100137"`, `"PTC100000"`).
4. **Fuzzy / Incorrect CIN match** (Damerau-Levenshtein edit distance `<= 2` on cleaned CIN, or `<= 1` on the 6-digit sequence / 4-digit year):
   - Handles **missing characters** (`U63241UP2023PTC10000` → `U63241UP2023PTC100000`)
   - Handles **incorrect digits / typos** (`U63241UP2023PTC100001` → `U63241UP2023PTC100000`, `U63241UP2023PTC10000O` → `0`)
   - Handles **extra characters / transpositions** (`U63241UP2032PTC100000`).

### B. Revised Company Name & Old Name Ranking Hierarchy
Exact historical lookups must outrank partial current-name fragments. Ranking tiers (highest to lowest):
1. **Exact CIN match** (e.g., `U16488TG1997PTC100685`)
2. **Exact Current `name` match** (normalized for `(India)` → `India` & `Pvt Ltd` → `Private Limited`, preserving `India` significance).
   - *Example:* Query `"Harbourly Electricals Private Limited"` ranks `U78609RJ2019PTC145210` (`Harbourly Electricals Private Limited`) #1.
3. **Exact `old_name` match** (normalized for `(India)` → `India` & `Pvt Ltd` → `Private Limited`).
   - *Example:* Query `"Harbourly Electricals Private Limited"` ranks `U16488TG1997PTC100685` (`Manthan Logistics Private Limited`, old name `Harbourly Electricals Private Limited`) and `U80635KL2019PTC169733` (`old_name`: `Harbourly Electricals Pvt Ltd`) **above** partial current-name matches like `Harbourly Electricals India Private Limited` or `Harbourly Electricals Limited`!
   - *Example:* Query `"Everline Foods Pvt Ltd"` ranks `U91543WB1991PTC100411` (`Quillon Agro India Private Limited`, old name `Everline Foods Pvt Ltd`) #1, ahead of any partial `"Everline"` or `"Foods"` current-name matches.
4. **Prefix / All-Token Current `name` match** (e.g., `"Harbourly Electricals"` or `"Harbourly India"`).
5. **Prefix / All-Token `old_name` match**.
6. **Partial Substring Current `name` match** → **Partial Substring `old_name` match**.
7. **Fuzzy / Typo-Tolerant Current `name` match** → **Fuzzy `old_name` match** (Damerau-Levenshtein on meaningful tokens: brand, sector, `India`), with `India` presence/absence factored into tie-breaking.

### C. Input & System Edge-Case Handling
| Edge Case | Behavior |
|---|---|
| **Empty / Whitespace-only input** | Show home state with no dropdown; submitting does not navigate to empty results. |
| **Single-character search** (e.g., `"a"`, `"u"`) | Show top prefix matches in dropdown without noisy fuzzy matches; on submit, show matching tiles or prompt for 2+ chars if only fuzzy would apply. |
| **Random strings** (e.g., `"xqzvwp"`) | Strict fuzzy threshold (`maxEditDistance` scaled by token length, min similarity) prevents garbage matches → shows clean **"No matching companies"** state. |
| **Special characters** (e.g., `"Pvt. Ltd."`, `"(India)"`, `"@#$"`) | Strip non-alphanumeric noise for matching (preserving `(India)` → `India`), while highlighting original text cleanly. Pure-symbol queries return empty/no-match gracefully. |
| **Extremely long pasted input** (e.g., 500+ chars) | Cap/sanitize query processing (e.g., `maxLength={200}` or truncate cleanly) so edit-distance computation stays O(1) ms and never freezes the UI. |
| **No matching companies** | Clear empty state with query echo, tips (check CIN digits, try partial name or old name), and quick link to **Browse All Companies**. |
| **Filters eliminating relevant results** | Detect `unfilteredCount > 0 && filteredCount === 0` and show: *"No results match the active State/Status filters — {N} matching companies found without filters"* + 1-click **"Clear filters"** button. |
| **CSV loading / parsing issues** | Validate CSV headers & row integrity in a safe parser with an error state + retry button if data fails to load or contains malformed rows. |

---

## 4. Proposed Components & Views

- **`src/data/companies.csv` & `src/lib/csvLoader.ts`**: Bundled 600-row CSV with defensive header/row validation and graceful error handling.
- **`src/lib/searchEngine.ts`**: Dedicated CIN pipeline + revised name/old_name ranking + exact highlight range extraction + same-name group detection.
- **`src/components/Header.tsx`**: FileSure logo, navigation toggle (**Search** / **All Companies**), and **Light/Dark mode toggle**.
- **`src/components/SearchBar.tsx`**: Upper-center on Home, docks to top on results/detail; live keystroke dropdown with `<HighlightedText />`, `"Currently known as <name>"` indicator for `old_name` matches, and CIN/State/Status metadata.
- **`src/components/CompanyTileGrid.tsx`**: 2–3 column responsive grid (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`), same-name disambiguation banner below search bar when duplicates exist, Status & State filter chips, and filter-elimination recovery banner.
- **`src/components/AllCompaniesView.tsx`**: Full 600-company directory with independent + combined **State** and **Status** filters, sort options, and pagination; clicking any row/tile opens the KPI Card view.
- **`src/components/CompanyKpiCard.tsx`**: Dedicated single-company KPI Card view showing all 7 CSV fields (`company_number` with copy button, `name`, `old_name` banner, `paid_up_capital_inr`, `incorporated`, `state`, `status`, and decoded `PTC`/`PLC` entity type).

---

## 5. Verification Plan

### Automated Tests
- Vitest unit tests (`src/lib/__tests__/searchEngine.test.ts`) covering:
  - CIN exact, lowercase, extra-space, partial (`UP2023`, `100137`), missing-char, and wrong-digit fuzzy matching.
  - `India` token preservation (`Harbourly Electricals Private Limited` vs `Harbourly Electricals India Private Limited`).
  - Ranking hierarchy: exact `old_name` (`Everline Foods Pvt Ltd`, `Harbourly Electricals Private Limited`) outranking partial current `name` matches.
  - Input edge cases: empty, whitespace, 1-char, random string, special chars, 500-char pasted string.
- `npm test` and `npm run build` must pass cleanly.

### Manual & Browser Verification
- Verify in Chrome (desktop & mobile viewports):
  - Home upper-center search, live suggestions, highlighting, `"Currently known as..."`, 1-match → KPI Card, >1-match → 2–3 column tile grid + same-name banner → tile click → KPI Card.
  - **All Companies** directory with State-only, Status-only, and combined State + Status filtering.
  - Light/Dark mode toggle.
