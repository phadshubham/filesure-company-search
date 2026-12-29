# Side Question: Old Name Display in Suggestions vs. Search Results

**Date:** 2026-12-29  
**Topic:** How `old_name` matches are displayed across live dropdown suggestions, multi-result tiles, and the single-company KPI card.

---

## User Question

> When a user is searching for a company using its old name, the suggestions should show the old name with *"currently known as"* the current company name. When the user presses Enter or selects the company, the search results should show the current registered name as the main heading with *"formerly known as"* the old name below it.  
> Is this how we are doing it? If not like this, then how?

---

## Confirmed Design & Component Behavior

1. **Live Suggestions Dropdown (`SearchBar.tsx`):**
   - When a result matches via `old_name`, the suggestion row displays the **highlighted `old_name`** first, followed by **`Currently known as <current company name>`** (alongside a `Former Name` tag, CIN, state, and status).

2. **Single-Company KPI Card (`CompanyKpiCard.tsx`):**
   - After selecting a suggestion (or submitting a 1-match search), the **current registered `name`** is the main heading, with **`Formerly known as <old_name>`** displayed directly below it.

3. **Multi-Result Tile Grid (`CompanyTileGrid.tsx`):**
   - Aligned to match the same convention: each tile in the search results grid shows the **current registered `name` as the main heading**, with **`Formerly known as <old_name>`** (with the matching part of `old_name` highlighted) directly below it.
