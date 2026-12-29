import type { CompanyRecord, CsvParseResult } from './types.ts';

const REQUIRED_HEADERS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const;

export class CsvLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CsvLoadError';
  }
}

function splitCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

/**
 * Parses a CSV string into validated CompanyRecord entries.
 * Never crashes on individual malformed rows; logs warnings and skips them.
 * Throws CsvLoadError if the file is empty or missing required headers.
 */
export function parseCompaniesCsv(csvText: string): CsvParseResult {
  if (!csvText || !csvText.trim()) {
    throw new CsvLoadError('CSV input is empty.');
  }

  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  if (lines.length < 2) {
    throw new CsvLoadError('CSV must contain a header row and at least one company record.');
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.trim());
  const missingHeaders = REQUIRED_HEADERS.filter((req) => !headers.includes(req));
  if (missingHeaders.length > 0) {
    throw new CsvLoadError(
      `CSV is missing required columns: ${missingHeaders.join(', ')}`
    );
  }

  const colIndex = Object.fromEntries(
    REQUIRED_HEADERS.map((h) => [h, headers.indexOf(h)])
  ) as Record<(typeof REQUIRED_HEADERS)[number], number>;

  const records: CompanyRecord[] = [];
  const warnings: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < REQUIRED_HEADERS.length) {
      warnings.push(`Row ${i + 1}: expected ${REQUIRED_HEADERS.length} columns, got ${cols.length}. Skipped.`);
      continue;
    }

    const company_number = cols[colIndex.company_number].trim().toUpperCase();
    const name = cols[colIndex.name].trim();
    const old_name = cols[colIndex.old_name].trim();
    const state = cols[colIndex.state].trim();
    const incorporated = cols[colIndex.incorporated].trim();
    const status = cols[colIndex.status].trim();
    const capitalRaw = cols[colIndex.paid_up_capital_inr].trim();
    const paid_up_capital_inr = Number(capitalRaw);

    if (!company_number || !name) {
      warnings.push(`Row ${i + 1}: missing company_number or name. Skipped.`);
      continue;
    }

    if (!Number.isFinite(paid_up_capital_inr) || paid_up_capital_inr < 0) {
      warnings.push(`Row ${i + 1} (${company_number}): invalid paid_up_capital_inr "${capitalRaw}". Defaulted to 0.`);
    }

    records.push({
      company_number,
      name,
      old_name,
      state,
      incorporated,
      status,
      paid_up_capital_inr: Number.isFinite(paid_up_capital_inr) && paid_up_capital_inr >= 0 ? paid_up_capital_inr : 0,
    });
  }

  return { records, warnings };
}
