import type { HighlightRange } from './types.ts';

export const BOILERPLATE_TOKENS = new Set([
  'private',
  'limited',
  'pvt',
  'ltd',
]);

export interface NormalizedText {
  normalized: string;
  /** Maps each index in `normalized` to its character index in `original`. */
  origIndices: number[];
}

export interface TokenSpan {
  token: string;
  canonical: string;
  isBoilerplate: boolean;
  origStart: number;
  origEnd: number;
}

/**
 * Normalizes company names for matching while tracking original character indices.
 * - Preserves `India` as a significant token while stripping parentheses around `(India)`.
 * - Strips punctuation (dots, commas, parentheses) and collapses whitespace.
 */
export function normalizeWithMap(original: string): NormalizedText {
  let normalized = '';
  const origIndices: number[] = [];
  let prevWasSpace = true;

  for (let i = 0; i < original.length; i++) {
    const ch = original[i];
    if (/[a-zA-Z0-9]/.test(ch)) {
      normalized += ch.toLowerCase();
      origIndices.push(i);
      prevWasSpace = false;
    } else if (!prevWasSpace) {
      // Treat whitespace or punctuation boundaries as a single space separator
      normalized += ' ';
      origIndices.push(i);
      prevWasSpace = true;
    }
  }

  if (normalized.endsWith(' ')) {
    normalized = normalized.slice(0, -1);
    origIndices.pop();
  }

  return { normalized, origIndices };
}

/**
 * Canonicalizes legal suffix abbreviations so `Pvt Ltd` <-> `Private Limited` match identically,
 * while keeping `india` untouched as a significant differentiating token.
 */
export function canonicalizeToken(token: string): string {
  if (token === 'pvt') return 'private';
  if (token === 'ltd') return 'limited';
  return token;
}

export function tokenizeWithSpans(original: string): TokenSpan[] {
  const spans: TokenSpan[] = [];
  const regex = /[a-zA-Z0-9]+/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(original)) !== null) {
    const token = match[0].toLowerCase();
    const canonical = canonicalizeToken(token);
    spans.push({
      token,
      canonical,
      isBoilerplate: BOILERPLATE_TOKENS.has(canonical),
      origStart: match.index,
      origEnd: match.index + match[0].length,
    });
  }

  return spans;
}

export function canonicalizeQueryString(normalized: string): string {
  if (!normalized) return '';
  return normalized
    .split(' ')
    .map(canonicalizeToken)
    .join(' ');
}

export function cleanCinQuery(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Determines whether a cleaned query looks like a CIN / company identifier.
 */
export function isCinLikeQuery(cleanedCin: string): boolean {
  if (!cleanedCin) return false;
  if (/\d/.test(cleanedCin)) return true;
  if (/^[UL][A-Z]{2}$/.test(cleanedCin)) return true;
  if (/^(PTC|PLC)$/.test(cleanedCin)) return true;
  return false;
}

/**
 * Converts a [normStart, normEnd) range in normalized text back to an original HighlightRange.
 */
export function mapNormRangeToOrig(
  normStart: number,
  normEnd: number,
  origIndices: number[],
  originalLength: number
): HighlightRange | null {
  if (normStart < 0 || normEnd <= normStart || origIndices.length === 0) {
    return null;
  }
  const safeStart = Math.min(normStart, origIndices.length - 1);
  const safeEndIdx = Math.min(normEnd - 1, origIndices.length - 1);
  const start = origIndices[safeStart];
  const end = Math.min(originalLength, origIndices[safeEndIdx] + 1);
  return start < end ? { start, end } : null;
}

/**
 * Merges overlapping or adjacent highlight ranges.
 */
export function mergeHighlights(ranges: HighlightRange[]): HighlightRange[] {
  if (ranges.length <= 1) return ranges;
  const sorted = [...ranges].sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: HighlightRange[] = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = sorted[i];
    if (curr.start <= prev.end) {
      prev.end = Math.max(prev.end, curr.end);
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}
