export type CompanyStatus =
  | 'Active'
  | 'Amalgamated'
  | 'Strike Off'
  | 'Under Liquidation';

export interface CompanyRecord {
  company_number: string;
  name: string;
  old_name: string;
  state: string;
  incorporated: string;
  status: CompanyStatus | string;
  paid_up_capital_inr: number;
}

export interface HighlightRange {
  start: number;
  end: number;
}

export type MatchField = 'company_number' | 'name' | 'old_name';

export type MatchKind =
  | 'exact_cin'
  | 'exact_name'
  | 'exact_old_name'
  | 'prefix_cin'
  | 'prefix_name'
  | 'prefix_old_name'
  | 'partial_cin'
  | 'partial_name'
  | 'partial_old_name'
  | 'fuzzy_cin'
  | 'fuzzy_name'
  | 'fuzzy_old_name';

export interface SearchResult {
  company: CompanyRecord;
  score: number;
  matchedField: MatchField;
  matchKind: MatchKind;
  highlights: {
    company_number: HighlightRange[];
    name: HighlightRange[];
    old_name: HighlightRange[];
  };
}

export interface SearchOptions {
  limit?: number;
  states?: string[];
  statuses?: string[];
}

export interface SearchResponse {
  query: string;
  normalizedQuery: string;
  results: SearchResult[];
  totalMatches: number;
  totalBeforeFilters: number;
  hasSameNameDuplicates: boolean;
  duplicateNames: string[];
  warnings: string[];
  durationMs: number;
}

export interface CsvParseResult {
  records: CompanyRecord[];
  warnings: string[];
}
