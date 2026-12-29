export { CsvLoadError, parseCompaniesCsv } from './csvParser.ts';
export { damerauLevenshtein, maxAllowedTokenEdits } from './fuzzy.ts';
export {
  BOILERPLATE_TOKENS,
  canonicalizeQueryString,
  canonicalizeToken,
  cleanCinQuery,
  isCinLikeQuery,
  normalizeWithMap,
  tokenizeWithSpans,
} from './normalizer.ts';
export { createSearchEngine, type CompanySearchEngine } from './searchEngine.ts';
export type {
  CompanyRecord,
  CompanyStatus,
  CsvParseResult,
  HighlightRange,
  MatchField,
  MatchKind,
  SearchOptions,
  SearchResponse,
  SearchResult,
} from './types.ts';
