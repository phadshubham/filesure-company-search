import { damerauLevenshtein, maxAllowedTokenEdits } from './fuzzy.ts';
import {
  BOILERPLATE_TOKENS,
  canonicalizeQueryString,
  canonicalizeToken,
  cleanCinQuery,
  isCinLikeQuery,
  mapNormRangeToOrig,
  mergeHighlights,
  normalizeWithMap,
  tokenizeWithSpans,
  type NormalizedText,
  type TokenSpan,
} from './normalizer.ts';
import type {
  CompanyRecord,
  HighlightRange,
  MatchField,
  MatchKind,
  SearchOptions,
  SearchResponse,
  SearchResult,
} from './types.ts';

const MAX_QUERY_LENGTH = 200;
const MIN_FUZZY_CIN_LENGTH = 14;

interface IndexedCompany {
  record: CompanyRecord;
  cinUpper: string;
  nameNorm: NormalizedText;
  nameCanonical: string;
  nameTokens: TokenSpan[];
  nameMeaningfulTokens: TokenSpan[];
  nameHasIndia: boolean;
  oldNorm: NormalizedText;
  oldCanonical: string;
  oldTokens: TokenSpan[];
  oldMeaningfulTokens: TokenSpan[];
  oldHasIndia: boolean;
}

const SCORE = {
  EXACT_CIN: 10000,
  EXACT_NAME: 9000,
  EXACT_OLD_NAME: 8500,
  PREFIX_CIN: 8000,
  PREFIX_NAME: 7200,
  ALL_TOKENS_NAME: 6800,
  PREFIX_OLD_NAME: 6400,
  ALL_TOKENS_OLD_NAME: 6000,
  PARTIAL_CIN: 5400,
  PARTIAL_NAME: 4800,
  PARTIAL_OLD_NAME: 4500,
  FUZZY_CIN: 3800,
  FUZZY_NAME: 3200,
  FUZZY_OLD_NAME: 3050,
} as const;

function indexCompany(record: CompanyRecord): IndexedCompany {
  const nameNorm = normalizeWithMap(record.name);
  const nameTokens = tokenizeWithSpans(record.name);
  const nameMeaningfulTokens = nameTokens.filter((t) => !t.isBoilerplate);

  const oldNorm = normalizeWithMap(record.old_name);
  const oldTokens = tokenizeWithSpans(record.old_name);
  const oldMeaningfulTokens = oldTokens.filter((t) => !t.isBoilerplate);

  return {
    record,
    cinUpper: record.company_number.toUpperCase(),
    nameNorm,
    nameCanonical: canonicalizeQueryString(nameNorm.normalized),
    nameTokens,
    nameMeaningfulTokens,
    nameHasIndia: nameTokens.some((t) => t.canonical === 'india'),
    oldNorm,
    oldCanonical: canonicalizeQueryString(oldNorm.normalized),
    oldTokens,
    oldMeaningfulTokens,
    oldHasIndia: oldTokens.some((t) => t.canonical === 'india'),
  };
}

function findSubstringHighlight(
  original: string,
  norm: NormalizedText,
  queryNorm: string
): HighlightRange[] {
  if (!queryNorm || !norm.normalized) return [];
  const idx = norm.normalized.indexOf(queryNorm);
  if (idx === -1) return [];
  const range = mapNormRangeToOrig(
    idx,
    idx + queryNorm.length,
    norm.origIndices,
    original.length
  );
  return range ? [range] : [];
}

function matchTokensAgainstField(
  queryTokens: string[],
  fieldTokens: TokenSpan[],
  allowFuzzy: boolean
): {
  matchedCount: number;
  meaningfulMatched: number;
  totalEdits: number;
  highlights: HighlightRange[];
  usedFuzzy: boolean;
} | null {
  if (queryTokens.length === 0 || fieldTokens.length === 0) return null;

  const queryMeaningful = queryTokens.filter((t) => !BOILERPLATE_TOKENS.has(t));
  const usedIndices = new Set<number>();
  const highlights: HighlightRange[] = [];
  let matchedCount = 0;
  let meaningfulMatched = 0;
  let totalEdits = 0;
  let usedFuzzy = false;

  for (const qt of queryTokens) {
    const isQtBoilerplate = BOILERPLATE_TOKENS.has(qt);
    let bestIdx = -1;
    let bestEdits = Infinity;
    let bestExactOrPrefix = false;

    for (let i = 0; i < fieldTokens.length; i++) {
      if (usedIndices.has(i)) continue;
      const ft = fieldTokens[i];

      if (ft.canonical === qt) {
        bestIdx = i;
        bestEdits = 0;
        bestExactOrPrefix = true;
        break;
      }

      if (ft.canonical.startsWith(qt) && qt.length >= 2) {
        if (!bestExactOrPrefix || 0 < bestEdits) {
          bestIdx = i;
          bestEdits = 0;
          bestExactOrPrefix = true;
        }
        continue;
      }

      // Never fuzzy-match boilerplate words or 1-char tokens
      if (allowFuzzy && !isQtBoilerplate && !ft.isBoilerplate && qt.length >= 4) {
        const maxEdits = maxAllowedTokenEdits(Math.max(qt.length, ft.canonical.length));
        if (maxEdits > 0) {
          const dist = damerauLevenshtein(qt, ft.canonical, maxEdits);
          if (dist <= maxEdits && dist < bestEdits) {
            bestIdx = i;
            bestEdits = dist;
            bestExactOrPrefix = false;
          }
        }
      }
    }

    if (bestIdx !== -1) {
      usedIndices.add(bestIdx);
      const matchedToken = fieldTokens[bestIdx];
      matchedCount++;
      if (!isQtBoilerplate) meaningfulMatched++;
      totalEdits += bestEdits;
      if (bestEdits > 0) usedFuzzy = true;

      // Highlight only the matched prefix when prefix-matched, or full token otherwise
      const hlEnd =
        bestEdits === 0 &&
        matchedToken.canonical.startsWith(qt) &&
        matchedToken.token === matchedToken.canonical
          ? Math.min(matchedToken.origEnd, matchedToken.origStart + qt.length)
          : matchedToken.origEnd;

      highlights.push({ start: matchedToken.origStart, end: hlEnd });
    }
  }

  // If the user typed meaningful words (brand/sector/india), require ALL meaningful query tokens to match
  // (for multi-word queries) or at least 1 meaningful token.
  if (queryMeaningful.length > 0) {
    if (meaningfulMatched < queryMeaningful.length) {
      return null;
    }
  } else if (matchedCount < queryTokens.length) {
    return null;
  }

  return {
    matchedCount,
    meaningfulMatched,
    totalEdits,
    highlights: mergeHighlights(highlights),
    usedFuzzy,
  };
}

function computeClosenessBonus(
  queryTokens: string[],
  fieldTokens: TokenSpan[],
  queryHasIndia: boolean,
  fieldHasIndia: boolean,
  matchedCount: number
): number {
  let bonus = 0;

  // Strong India-token alignment so "Harbourly Electricals India ..." and
  // "Harbourly Electricals ..." are cleanly separated
  if (queryHasIndia === fieldHasIndia) {
    bonus += 150;
  }

  // Legal-form & token-count alignment:
  // Check whether boilerplate tokens (Private / Limited) and total token count match
  const queryBoilerplate = queryTokens.filter((t) => BOILERPLATE_TOKENS.has(t));
  const fieldBoilerplate = fieldTokens
    .filter((t) => t.isBoilerplate)
    .map((t) => t.canonical);

  const sameBoilerplate =
    queryBoilerplate.length > 0 &&
    queryBoilerplate.length === fieldBoilerplate.length &&
    queryBoilerplate.every((t, idx) => t === fieldBoilerplate[idx]);

  if (sameBoilerplate && queryTokens.length === fieldTokens.length) {
    bonus += 250;
  }

  // Penalize extra unmatched tokens in the field (e.g. "Private" or "India" when query didn't have them)
  const extraTokens = Math.max(0, fieldTokens.length - matchedCount);
  bonus -= extraTokens * 40;

  return bonus;
}

function evaluateNameField(
  original: string,
  norm: NormalizedText,
  canonical: string,
  tokens: TokenSpan[],
  hasIndia: boolean,
  queryNorm: string,
  queryCanonical: string,
  queryTokens: string[],
  queryHasIndia: boolean,
  isOldName: boolean,
  allowFuzzy: boolean
): {
  score: number;
  matchKind: MatchKind;
  highlights: HighlightRange[];
} | null {
  if (!original) return null;

  const indiaBonus = queryHasIndia === hasIndia ? 150 : 0;

  // 1. Exact canonical match (handles Pvt Ltd <-> Private Limited and (India) <-> India)
  if (canonical === queryCanonical) {
    return {
      score: (isOldName ? SCORE.EXACT_OLD_NAME : SCORE.EXACT_NAME) + indiaBonus,
      matchKind: isOldName ? 'exact_old_name' : 'exact_name',
      highlights: [{ start: 0, end: original.length }],
    };
  }

  // 2. Prefix match on normalized or canonical string
  if (
    norm.normalized.startsWith(queryNorm) ||
    canonical.startsWith(queryCanonical)
  ) {
    const hl = findSubstringHighlight(original, norm, queryNorm);
    const closeness = computeClosenessBonus(
      queryTokens,
      tokens,
      queryHasIndia,
      hasIndia,
      queryTokens.length
    );
    return {
      score: (isOldName ? SCORE.PREFIX_OLD_NAME : SCORE.PREFIX_NAME) + closeness,
      matchKind: isOldName ? 'prefix_old_name' : 'prefix_name',
      highlights:
        hl.length > 0
          ? hl
          : matchTokensAgainstField(queryTokens, tokens, false)?.highlights ?? [],
    };
  }

  // 3. Exact substring match (for multi-char queries)
  if (queryNorm.length >= 2 && norm.normalized.includes(queryNorm)) {
    const hl = findSubstringHighlight(original, norm, queryNorm);
    const closeness = computeClosenessBonus(
      queryTokens,
      tokens,
      queryHasIndia,
      hasIndia,
      queryTokens.length
    );
    return {
      score: (isOldName ? SCORE.PARTIAL_OLD_NAME : SCORE.PARTIAL_NAME) + closeness,
      matchKind: isOldName ? 'partial_old_name' : 'partial_name',
      highlights: hl,
    };
  }

  // 4. Token-based exact/prefix match (e.g. "Harbourly India" -> "Harbourly Electricals India Private Limited")
  if (queryTokens.length > 0) {
    const exactTokenMatch = matchTokensAgainstField(queryTokens, tokens, false);
    if (exactTokenMatch) {
      const closeness = computeClosenessBonus(
        queryTokens,
        tokens,
        queryHasIndia,
        hasIndia,
        exactTokenMatch.matchedCount
      );
      return {
        score:
          (isOldName ? SCORE.ALL_TOKENS_OLD_NAME : SCORE.ALL_TOKENS_NAME) +
          closeness,
        matchKind: isOldName ? 'partial_old_name' : 'partial_name',
        highlights: exactTokenMatch.highlights,
      };
    }
  }

  // 5. Fuzzy typo-tolerant token match (disabled for single-char queries)
  if (allowFuzzy && queryTokens.length > 0) {
    const fuzzyMatch = matchTokensAgainstField(queryTokens, tokens, true);
    if (fuzzyMatch) {
      const closeness = computeClosenessBonus(
        queryTokens,
        tokens,
        queryHasIndia,
        hasIndia,
        fuzzyMatch.matchedCount
      );
      return {
        score:
          (isOldName ? SCORE.FUZZY_OLD_NAME : SCORE.FUZZY_NAME) +
          closeness -
          fuzzyMatch.totalEdits * 120,
        matchKind: isOldName ? 'fuzzy_old_name' : 'fuzzy_name',
        highlights: fuzzyMatch.highlights,
      };
    }
  }

  return null;
}

function evaluateCin(
  item: IndexedCompany,
  cleanedCin: string
): {
  score: number;
  matchKind: MatchKind;
  highlights: HighlightRange[];
} | null {
  if (!cleanedCin) return null;
  const cin = item.cinUpper;

  // 1. Exact CIN
  if (cin === cleanedCin) {
    return {
      score: SCORE.EXACT_CIN,
      matchKind: 'exact_cin',
      highlights: [{ start: 0, end: cin.length }],
    };
  }

  // 2. Prefix CIN (e.g. "U63241UP")
  if (cin.startsWith(cleanedCin)) {
    return {
      score: SCORE.PREFIX_CIN,
      matchKind: 'prefix_cin',
      highlights: [{ start: 0, end: cleanedCin.length }],
    };
  }

  // 3. Partial / Segment CIN (exact substring, e.g. "UP2023", "100137", "PTC100")
  if (cleanedCin.length >= 2) {
    const idx = cin.indexOf(cleanedCin);
    if (idx !== -1) {
      return {
        score: SCORE.PARTIAL_CIN,
        matchKind: 'partial_cin',
        highlights: [{ start: idx, end: idx + cleanedCin.length }],
      };
    }
  }

  // 4. Fuzzy CIN ONLY for full or near-full CINs (>= 14 chars).
  // Never allow edit distance on short segments like a 4-digit year ("UP2023").
  if (cleanedCin.length >= MIN_FUZZY_CIN_LENGTH) {
    const dist = damerauLevenshtein(cleanedCin, cin, 2);
    if (dist <= 2) {
      return {
        score: SCORE.FUZZY_CIN - dist * 150,
        matchKind: 'fuzzy_cin',
        highlights: [{ start: 0, end: cin.length }],
      };
    }
  }

  return null;
}

export interface CompanySearchEngine {
  search: (query: string, options?: SearchOptions) => SearchResponse;
  getAll: () => CompanyRecord[];
  getStates: () => string[];
  getStatuses: () => string[];
}

export function createSearchEngine(
  companies: CompanyRecord[]
): CompanySearchEngine {
  const indexed = companies.map(indexCompany);
  const allStates = Array.from(new Set(companies.map((c) => c.state))).sort();
  const allStatuses = Array.from(new Set(companies.map((c) => c.status))).sort();

  function search(rawQuery: string, options: SearchOptions = {}): SearchResponse {
    const startMs = performance.now();
    const warnings: string[] = [];

    let trimmed = rawQuery.trim();
    if (trimmed.length > MAX_QUERY_LENGTH) {
      trimmed = trimmed.slice(0, MAX_QUERY_LENGTH);
      warnings.push(`Query truncated to ${MAX_QUERY_LENGTH} characters.`);
    }

    const { normalized: queryNorm } = normalizeWithMap(trimmed);
    const cleanedCin = cleanCinQuery(trimmed);

    if (!queryNorm && !cleanedCin) {
      return {
        query: rawQuery,
        normalizedQuery: '',
        results: [],
        totalMatches: 0,
        totalBeforeFilters: 0,
        hasSameNameDuplicates: false,
        duplicateNames: [],
        warnings,
        durationMs: performance.now() - startMs,
      };
    }

    const queryCanonical = canonicalizeQueryString(queryNorm);
    const queryTokens = queryCanonical ? queryCanonical.split(' ') : [];
    const queryHasIndia = queryTokens.includes('india');
    const cinLike = isCinLikeQuery(cleanedCin);
    const allowFuzzy = queryNorm.length >= 2;

    const matched: SearchResult[] = [];

    for (const item of indexed) {
      let bestScore = -1;
      let bestField: MatchField = 'name';
      let bestKind: MatchKind = 'partial_name';
      const highlights: SearchResult['highlights'] = {
        company_number: [],
        name: [],
        old_name: [],
      };

      if (cinLike) {
        const cinEval = evaluateCin(item, cleanedCin);
        if (cinEval && cinEval.score > bestScore) {
          bestScore = cinEval.score;
          bestField = 'company_number';
          bestKind = cinEval.matchKind;
          highlights.company_number = cinEval.highlights;
        }
      }

      if (queryNorm) {
        const nameEval = evaluateNameField(
          item.record.name,
          item.nameNorm,
          item.nameCanonical,
          item.nameTokens,
          item.nameHasIndia,
          queryNorm,
          queryCanonical,
          queryTokens,
          queryHasIndia,
          false,
          allowFuzzy
        );

        if (nameEval && nameEval.score > bestScore) {
          bestScore = nameEval.score;
          bestField = 'name';
          bestKind = nameEval.matchKind;
          highlights.name = nameEval.highlights;
        }

        if (item.record.old_name) {
          const oldEval = evaluateNameField(
            item.record.old_name,
            item.oldNorm,
            item.oldCanonical,
            item.oldTokens,
            item.oldHasIndia,
            queryNorm,
            queryCanonical,
            queryTokens,
            queryHasIndia,
            true,
            allowFuzzy
          );

          if (oldEval && oldEval.score > bestScore) {
            bestScore = oldEval.score;
            bestField = 'old_name';
            bestKind = oldEval.matchKind;
            highlights.old_name = oldEval.highlights;
          }
        }
      }

      if (bestScore > 0) {
        matched.push({
          company: item.record,
          score: bestScore,
          matchedField: bestField,
          matchKind: bestKind,
          highlights,
        });
      }
    }

    matched.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const nameCmp = a.company.name.localeCompare(b.company.name);
      if (nameCmp !== 0) return nameCmp;
      return a.company.company_number.localeCompare(b.company.company_number);
    });

    const totalBeforeFilters = matched.length;
    const stateSet = options.states?.length ? new Set(options.states) : null;
    const statusSet = options.statuses?.length ? new Set(options.statuses) : null;

    const filtered = matched.filter((r) => {
      if (stateSet && !stateSet.has(r.company.state)) return false;
      if (statusSet && !statusSet.has(r.company.status)) return false;
      return true;
    });

    const limit = options.limit ?? filtered.length;
    const finalResults = filtered.slice(0, limit);

    // Detect duplicate company names in the returned result set
    const nameCounts = new Map<string, number>();
    for (const r of finalResults) {
      nameCounts.set(r.company.name, (nameCounts.get(r.company.name) ?? 0) + 1);
    }
    const duplicateNames = Array.from(nameCounts.entries())
      .filter(([, count]) => count > 1)
      .map(([name]) => name);

    return {
      query: rawQuery,
      normalizedQuery: queryNorm,
      results: finalResults,
      totalMatches: filtered.length,
      totalBeforeFilters,
      hasSameNameDuplicates: duplicateNames.length > 0,
      duplicateNames,
      warnings,
      durationMs: performance.now() - startMs,
    };
  }

  return {
    search,
    getAll: () => companies,
    getStates: () => allStates,
    getStatuses: () => allStatuses,
  };
}
