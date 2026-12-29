# FileSure Frontend Polish — Implementation Plan

## Goal Description
Refine the **FileSure** React + Tailwind CSS frontend based on the desktop and mobile screenshot review while keeping the search engine (`src/engine/`) **untouched** and preserving the current color palette and typography.

---

## Proposed Changes

### 1. Query Preservation & Navigation State ([App.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/App.tsx))
- **Retain Original Query on Suggestion Select:** Remove `setQuery(company.name)` inside `onSelectCompany` (both `HomeHero` and docked `SearchBar`) so searching `"Everline Foods Pvt"` and selecting `Quillon Agro India Private Limited` keeps **`"Everline Foods Pvt"`** in the search bar.
- **Clear Search on All Companies:** In `handleOpenAllCompanies()`, reset `query`, `submittedQuery`, `searchStates`, and `searchStatuses` so opening **All Companies** starts with a clean search bar.

---

### 2. Homepage Copy & Search Placeholder ([HomeHero.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/HomeHero.tsx), [SearchBar.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/SearchBar.tsx))
- **Remove "Verified Entities":** Replace the eyebrow text with `"Indian Corporate Registry · 600 Records"` (no "verified entities" claim on fictional data).
- **Main Heading (`<h1>`):** `"Find the right company"`
- **Subheading:** `"Search by registered name, former name, or CIN."`
- **Shortened Placeholder:** `"Search company name, former name, or CIN"` (fits cleanly without clipping on both `1280px` desktop and `390px` mobile).
- **Dropdown Edge Polish:** Add `mt-5` spacing above the `Try:` chips and ensure the live dropdown sits cleanly above them without the `Try:` label peeking out at the left edge (observed in `desktop_suggestions.png`).

---

### 3. Mobile Filter Bottom Sheet ([FilterBottomSheet.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/FilterBottomSheet.tsx), [CompanyTileGrid.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/CompanyTileGrid.tsx), [AllCompaniesView.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/AllCompaniesView.tsx))
- **Desktop (`md:` and up):** Keep the inline Status & State filter chips.
- **Mobile (`< md`):** Replace the tall inline filter chip block with a single **`Filters`** button (showing active count badge, e.g. `Filters · 2`) that opens a **Bottom Sheet** drawer containing:
  - **Status** & **State** toggle chips (draft state until applied)
  - **`Clear`** and **`Apply Filters`** action buttons at the bottom of the sheet.

---

### 4. Concise Same-Name Warning & Clean Results Header ([CompanyTileGrid.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/CompanyTileGrid.tsx))
- **Remove Search Execution Time:** Remove `({response.durationMs.toFixed(1)} ms)` from the results header.
- **Shortened Same-Name Warning with Exact Count:** Compute the exact count of companies sharing the same name in the result set (e.g. `3 companies share the name "Indrayani Chemicals Private Limited"`) and render a concise 1-line warning:
  > *"3 companies share the name Indrayani Chemicals Private Limited — compare CIN, state, and date."*

---

### 5. Focused No-Results View ([NoResultsView.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/NoResultsView.tsx))
- Replace the embedded 600-company list on No Results with a focused, helpful card:
  - Echoes the unmatched query (`No companies matched "…"`)
  - Shows clickable search tips / sample queries (e.g. `Manthan Logistics`, `U63241UP2023PTC100000`, `Everline Foods Pvt Ltd`)
  - Provides **`Clear Search`** (returns to Home / clears query) and **`Browse All Companies`** buttons.

---

### 6. KPI Card Mobile Alignment & Expandable Registry Fields ([CompanyKpiCard.tsx](file:///c:/Defy%20Limits/filesure%20searchengine/src/components/CompanyKpiCard.tsx))
- **Mobile CIN + Copy Button Alignment:** Keep `company_number` and `Copy CIN` in a `flex-nowrap` row (`shrink-0`) so `Copy CIN` never drops onto a second line on `390px` mobile (observed in `mobile_kpi_card.png`).
- **Expandable Complete Registry Fields:** Collapse the bottom **Complete Registry Fields** table by default behind a `"Show complete registry fields"` toggle button with a chevron icon.
- **Tighter Mobile Top Spacing:** Reduce vertical padding on mobile (`py-4 sm:py-8`) so the company title and `Formerly known as` banner sit higher above the fold.

---

## Verification Plan
- `npm test` (`13/13` engine tests pass, `src/engine/` untouched)
- `npm run build` (`tsc --noEmit && vite build` passes with `0` errors)
- Update and run the Playwright E2E suite on Desktop (`1280×800`) and Mobile (`390×844`) explicitly testing:
  - Original query (`"Everline Foods Pvt"`) is retained in the search bar after selecting `Quillon Agro India Private Limited`
  - Search bar clears when opening **All Companies**
  - Placeholder fits without clipping
  - Mobile **Filters** button opens the Bottom Sheet with **Clear** & **Apply**
  - No Results shows suggestions + **Clear Search** + **Browse All Companies** (without 600-company list)
  - Expandable **Complete Registry Fields** & single-row **CIN + Copy CIN** alignment on mobile
  - Re-capture screenshots into `aa/` and verify visually.
