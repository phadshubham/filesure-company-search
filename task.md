# FileSure Company Search Engine — Project Tasks

## Design Context

### Users
Chartered accountants, lawyers, and business owners who need to verify Indian corporate entities, CINs, name changes, and legal statuses quickly and accurately.

### Brand Personality
- **Name:** FileSure
- **3-Word Personality:** Authoritative, Clinical, Fast
- **Emotional Goal:** Confidence and precision—users must immediately trust that they have selected the exact right legal entity (especially when multiple companies share the same name).

### Aesthetic Direction
- **Theme:** Light mode default (warm off-white/slate paper, deep navy/ink typography, clear emerald/amber/rose status badges) with a Light/Dark mode toggle in the header.
- **Anti-references:** Playful consumer apps, cluttered dashboards, or ambiguous results that hide CIN/state/status disambiguation.

### Design Principles
1. **Entity Disambiguation First:** Never hide `company_number` (CIN), `state`, `incorporated`, or `status`—132 company names repeat in the dataset, including 28 `(name, state)` duplicates.
2. **Historical Clarity:** When a match occurs via `old_name`, explicitly surface *"Currently known as <current name>"*.
3. **India Token Integrity:** Normalize `(India)` parentheses for matching, but preserve `India` as a significant differentiating token (93 pairs differ only by `India`).
4. **Decoupled Search Core:** Keep the search engine strictly independent of the React/Tailwind frontend so ranking, fuzzy tolerance, and CIN matching can evolve independently.
5. **Browse & Filter Completeness:** Support both instant search-as-you-type and an All Companies directory with independent and combined State + Status filtering.
