import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CsvLoadError, createSearchEngine, parseCompaniesCsv } from '../index.ts';

const csvPath = path.resolve(process.cwd(), 'data/companies.csv');
const csvText = fs.readFileSync(csvPath, 'utf-8');
const { records, warnings } = parseCompaniesCsv(csvText);
const engine = createSearchEngine(records);

describe('CSV Loader', () => {
  it('loads all 600 companies cleanly with zero warnings', () => {
    expect(records).toHaveLength(600);
    expect(warnings).toHaveLength(0);
  });

  it('throws CsvLoadError on empty or invalid-header CSV', () => {
    expect(() => parseCompaniesCsv('')).toThrow(CsvLoadError);
    expect(() => parseCompaniesCsv('foo,bar\n1,2')).toThrow(CsvLoadError);
  });
});

describe('CIN / Company Identifier Matching', () => {
  it('matches exact, lowercase, and space-padded CINs', () => {
    const res = engine.search('  u63241 up2023 ptc 100000  ');
    expect(res.results).toHaveLength(1);
    expect(res.results[0].company.company_number).toBe('U63241UP2023PTC100000');
    expect(res.results[0].matchKind).toBe('exact_cin');
  });

  it('matches partial CIN segments without fuzzy year bleed', () => {
    const res = engine.search('UP2023');
    expect(res.results.length).toBeGreaterThan(0);
    for (const r of res.results) {
      expect(r.company.company_number).toContain('UP2023');
    }
  });

  it('recovers from missing character and wrong digit in full CIN', () => {
    const missingMiddle = engine.search('U63241UP2023PT100000');
    expect(missingMiddle.results[0].company.company_number).toBe('U63241UP2023PTC100000');
    expect(missingMiddle.results[0].matchKind).toBe('fuzzy_cin');

    const missingLast = engine.search('U63241UP2023PTC10000');
    expect(missingLast.results[0].company.company_number).toBe('U63241UP2023PTC100000');
    expect(missingLast.results[0].matchKind).toBe('prefix_cin');

    const wrongDigit = engine.search('U63241UP2023PTC100001');
    expect(wrongDigit.results[0].company.company_number).toBe('U63241UP2023PTC100000');

    const invalidCin = engine.search('U99999ZZ9999PTC999999');
    expect(invalidCin.results).toHaveLength(0);
  });
});

describe('Status Neutrality & Closeness Ranking', () => {
  it('treats all company statuses equally in ranking', () => {
    const res = engine.search('Indrayani Chemicals Private Limited');
    const exactMatches = res.results.filter((r) => r.matchKind === 'exact_name');
    expect(exactMatches.length).toBeGreaterThan(1);
    const firstScore = exactMatches[0].score;
    for (const m of exactMatches) {
      expect(m.score).toBe(firstScore);
    }
    // Sorted deterministically by CIN regardless of status
    for (let i = 1; i < exactMatches.length; i++) {
      expect(
        exactMatches[i - 1].company.company_number.localeCompare(
          exactMatches[i].company.company_number
        )
      ).toBeLessThan(0);
    }
  });

  it('prefers exact legal-form & token-count match on fuzzy queries', () => {
    const res = engine.search('Udaan Electricals Limited');
    expect(res.results[0].company.company_number).toBe('U99973WB1988PLC103699');
    expect(res.results[0].matchedField).toBe('old_name');
  });

  it('handles typos at first, middle, and last character positions', () => {
    // First-char typo: Kaveriya -> Xaveriya
    const first = engine.search('Xaveriya Trading Private Limited');
    expect(first.results.length).toBeGreaterThan(0);
    expect(first.results[0].company.name).toBe('Kaveriya Trading Private Limited');

    // Middle-char typo: Chandika -> Chndika
    const mid = engine.search('Chndika Textiles Private Limited');
    expect(mid.results.length).toBeGreaterThan(0);
    expect(mid.results[0].company.name).toBe('Chandika Textiles Private Limited');

    // End-char typo: Chandika -> Chandik
    const end = engine.search('Chandik Textiles Private Limited');
    expect(end.results.length).toBeGreaterThan(0);
    expect(end.results[0].company.name).toBe('Chandika Textiles Private Limited');
  });
});

describe('India Token & Old Name Ranking Hierarchy', () => {
  it('keeps India as a significant differentiating token', () => {
    const withoutIndia = engine.search('Harbourly Electricals Private Limited');
    expect(withoutIndia.results[0].company.company_number).toBe('U78609RJ2019PTC145210');
    expect(withoutIndia.results[0].company.name).toBe('Harbourly Electricals Private Limited');

    const withIndia = engine.search('Harbourly Electricals India Private Limited');
    expect(withIndia.results[0].company.company_number).toBe('U35672MH2006PTC114659');
    expect(withIndia.results[0].company.name).toBe('Harbourly Electricals India Private Limited');
  });

  it('ranks exact old_name above partial current name matches', () => {
    const res = engine.search('Harbourly Electricals Private Limited');
    const c1 = res.results.findIndex(
      (r) => r.company.company_number === 'U78609RJ2019PTC145210'
    );
    const oldMatch = res.results.findIndex(
      (r) => r.company.company_number === 'U16488TG1997PTC100685'
    );
    const partialIndia = res.results.findIndex(
      (r) => r.company.company_number === 'U35672MH2006PTC114659'
    );
    expect(c1).toBe(0);
    expect(oldMatch).toBeGreaterThan(c1);
    expect(oldMatch).toBeLessThan(partialIndia);
    expect(res.results[oldMatch].matchKind).toBe('exact_old_name');
  });

  it('normalizes Pvt Ltd <-> Private Limited on old_name', () => {
    const res = engine.search('Everline Foods Private Limited');
    expect(res.results[0].company.company_number).toBe('U91543WB1991PTC100411');
    expect(res.results[0].matchedField).toBe('old_name');
    expect(res.results[0].matchKind).toBe('exact_old_name');
  });
});

describe('Input & Filter Edge Cases', () => {
  it('handles empty, whitespace, special chars, random strings, and long input', () => {
    expect(engine.search('').results).toHaveLength(0);
    expect(engine.search('   \t\n ').results).toHaveLength(0);
    expect(engine.search('@#$%^&*()').results).toHaveLength(0);
    expect(engine.search('xqzvwpkmn').results).toHaveLength(0);

    const longQuery = 'Chandika Textiles Private Limited ' + 'x'.repeat(400);
    const longRes = engine.search(longQuery);
    expect(longRes.warnings.length).toBeGreaterThan(0);
  });

  it('flags same-name duplicates and filter-eliminated results', () => {
    const dupRes = engine.search('Indrayani Chemicals Private Limited', {
      states: ['Rajasthan'],
    });
    expect(dupRes.results.length).toBeGreaterThanOrEqual(3);
    expect(dupRes.hasSameNameDuplicates).toBe(true);
    expect(dupRes.duplicateNames).toContain('Indrayani Chemicals Private Limited');

    const emptyFiltered = engine.search('U63241UP2023PTC100000', {
      statuses: ['Active'],
    });
    expect(emptyFiltered.results).toHaveLength(0);
    expect(emptyFiltered.totalBeforeFilters).toBe(1);
  });
});
