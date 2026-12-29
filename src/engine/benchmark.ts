import fs from 'node:fs';
import path from 'node:path';
import { createSearchEngine, parseCompaniesCsv } from './index.ts';
import type { CompanyRecord, SearchResponse } from './types.ts';

interface FailureExample {
  query: string;
  expectedCin: string;
  expectedName: string;
  expectedOldName: string;
  gotTop: string;
  rankPosition: number;
  reason: string;
}

interface ScenarioStats {
  label: string;
  total: number;
  individualTop1: number;
  groupTop1: number;
  top5Recall: number;
  anyMatch: number;
  totalMs: number;
  maxMs: number;
  failures: FailureExample[];
}

function createStats(label: string): ScenarioStats {
  return {
    label,
    total: 0,
    individualTop1: 0,
    groupTop1: 0,
    top5Recall: 0,
    anyMatch: 0,
    totalMs: 0,
    maxMs: 0,
    failures: [],
  };
}

function injectMiddleTypo(word: string, seed: number): string {
  if (word.length <= 3) return word;
  const mode = seed % 3;
  if (mode === 0 && word.length >= 5) {
    const idx = 1 + (seed % (word.length - 2));
    return word.slice(0, idx) + word.slice(idx + 1);
  }
  if (mode === 1 && word.length >= 4) {
    const idx = 1 + (seed % (word.length - 3));
    return (
      word.slice(0, idx) + word[idx + 1] + word[idx] + word.slice(idx + 2)
    );
  }
  const idx = 1 + (seed % (word.length - 2));
  const repl = word[idx] === 'a' ? 'e' : 'a';
  return word.slice(0, idx) + repl + word.slice(idx + 1);
}

function injectFirstCharTypo(word: string): string {
  if (word.length <= 3) return word;
  const repl = word[0].toLowerCase() === 'x' ? 'z' : 'x';
  return repl + word.slice(1);
}

function injectEndCharTypo(word: string, seed: number): string {
  if (word.length <= 4) return word;
  return seed % 2 === 0 ? word.slice(0, -1) : word + 'a';
}

function injectNameTypo(
  name: string,
  seed: number,
  position: 'first' | 'middle' | 'end',
  bothTokens = false
): string {
  const parts = name.split(' ');
  if (parts.length === 0) return name;
  if (position === 'first') parts[0] = injectFirstCharTypo(parts[0]);
  else if (position === 'end') parts[0] = injectEndCharTypo(parts[0], seed);
  else parts[0] = injectMiddleTypo(parts[0], seed);

  if (bothTokens && parts.length > 1) {
    parts[1] = injectMiddleTypo(parts[1], seed + 1);
  }
  return parts.join(' ');
}

function recordResult(
  stats: ScenarioStats,
  query: string,
  target: CompanyRecord,
  res: SearchResponse
) {
  stats.total++;
  stats.totalMs += res.durationMs;
  if (res.durationMs > stats.maxMs) stats.maxMs = res.durationMs;

  const idx = res.results.findIndex(
    (r) => r.company.company_number === target.company_number
  );

  if (idx === 0) stats.individualTop1++;
  const inGroupTop1 =
    idx !== -1 && res.results[idx].score === res.results[0]?.score;
  if (inGroupTop1) stats.groupTop1++;
  if (idx !== -1 && idx < 5) stats.top5Recall++;
  if (idx !== -1) stats.anyMatch++;

  if (!inGroupTop1) {
    stats.failures.push({
      query,
      expectedCin: target.company_number,
      expectedName: target.name,
      expectedOldName: target.old_name,
      gotTop: res.results[0]
        ? `${res.results[0].company.company_number} (${res.results[0].company.name} | ${res.results[0].matchKind} | score=${res.results[0].score})`
        : 'NO_RESULTS',
      rankPosition: idx === -1 ? -1 : idx + 1,
      reason:
        idx === -1
          ? 'Not found in results'
          : `Ranked at #${idx + 1} (score=${res.results[idx].score}, kind=${res.results[idx].matchKind}) below ${res.results[0].matchKind} (score=${res.results[0].score})`,
    });
  }
}

function main() {
  const csvPath = path.resolve(process.cwd(), 'data/companies.csv');
  const csvText = fs.readFileSync(csvPath, 'utf-8');
  const { records } = parseCompaniesCsv(csvText);
  const engine = createSearchEngine(records);

  const sExactCin = createStats('1. Exact CIN (600)');
  const sLowerSpacedCin = createStats('2. Lowercase + Spaced CIN (600)');
  const sMissingCharCin = createStats('3. CIN Missing Middle Char (600)');
  const sWrongDigitCin = createStats('4. CIN Wrong Last Digit (600)');
  const sWrongStateCin = createStats('5. CIN Wrong State Letter (600)');
  const sExactName = createStats('6. Exact Current Name (600)');
  const sTypoMiddleName = createStats('7. Current Name w/ Middle Typo (600)');
  const sTypoFirstName = createStats('8. Current Name w/ First-Char Typo (600)');
  const sTypoEndName = createStats('9. Current Name w/ End-Char Typo (600)');
  const sDoubleTypoName = createStats('10. Current Name w/ Brand+Sector Typos (600)');
  const oldRecords = records.filter((r) => r.old_name.length > 0);
  const sExactOldName = createStats(`11. Exact Old Name (${oldRecords.length})`);
  const sTypoOldName = createStats(`12. Old Name w/ Brand Typo (${oldRecords.length})`);

  records.forEach((rec, i) => {
    recordResult(sExactCin, rec.company_number, rec, engine.search(rec.company_number));

    const spaced = `  ${rec.company_number.slice(0, 6).toLowerCase()} ${rec.company_number.slice(6, 12).toLowerCase()} ${rec.company_number.slice(12).toLowerCase()} `;
    recordResult(sLowerSpacedCin, spaced, rec, engine.search(spaced));

    // Drop character at index 13 ('C' in PTC/PLC) so it's not a prefix
    const missingMid =
      rec.company_number.slice(0, 13) + rec.company_number.slice(14);
    recordResult(sMissingCharCin, missingMid, rec, engine.search(missingMid));

    const lastDigit = Number(rec.company_number.slice(-1));
    const wrongCin =
      rec.company_number.slice(0, -1) + String((lastDigit + 1) % 10);
    recordResult(sWrongDigitCin, wrongCin, rec, engine.search(wrongCin));

    // Replace 7th char (first letter of state code) with 'Z'
    const wrongStateCin =
      rec.company_number.slice(0, 6) + 'Z' + rec.company_number.slice(7);
    recordResult(sWrongStateCin, wrongStateCin, rec, engine.search(wrongStateCin));

    recordResult(sExactName, rec.name, rec, engine.search(rec.name));

    const typoMid = injectNameTypo(rec.name, i, 'middle', false);
    recordResult(sTypoMiddleName, typoMid, rec, engine.search(typoMid));

    const typoFirst = injectNameTypo(rec.name, i, 'first', false);
    recordResult(sTypoFirstName, typoFirst, rec, engine.search(typoFirst));

    const typoEnd = injectNameTypo(rec.name, i, 'end', false);
    recordResult(sTypoEndName, typoEnd, rec, engine.search(typoEnd));

    const typoDouble = injectNameTypo(rec.name, i + 7, 'middle', true);
    recordResult(sDoubleTypoName, typoDouble, rec, engine.search(typoDouble));
  });

  oldRecords.forEach((rec, i) => {
    recordResult(sExactOldName, rec.old_name, rec, engine.search(rec.old_name));

    const typoOld = injectNameTypo(rec.old_name, i + 3, 'middle', false);
    recordResult(sTypoOldName, typoOld, rec, engine.search(typoOld));
  });

  // Irrelevant inputs & invalid CINs check
  const irrelevantQueries = [
    '',
    '   ',
    '@#$%^&*()',
    'xqzvwpkmn',
    'zzzzzzzzzz',
    'Reliance Industries Limited',
    'Tata Consultancy Services',
    'U99999ZZ9999PTC999999',
    'L12345XX1900PLC000000',
    '1234567890',
  ];
  let irrelevantFalsePositives = 0;
  for (const iq of irrelevantQueries) {
    const r = engine.search(iq);
    if (r.results.length > 0) irrelevantFalsePositives++;
  }

  const allStats = [
    sExactCin,
    sLowerSpacedCin,
    sMissingCharCin,
    sWrongDigitCin,
    sWrongStateCin,
    sExactName,
    sTypoMiddleName,
    sTypoFirstName,
    sTypoEndName,
    sDoubleTypoName,
    sExactOldName,
    sTypoOldName,
  ];

  console.log('\n=== FileSure Search Engine Benchmark (600 Companies) ===\n');
  for (const s of allStats) {
    const ind1 = ((s.individualTop1 / s.total) * 100).toFixed(2);
    const grp1 = ((s.groupTop1 / s.total) * 100).toFixed(2);
    const top5 = ((s.top5Recall / s.total) * 100).toFixed(2);
    const any = ((s.anyMatch / s.total) * 100).toFixed(2);
    const avgMs = (s.totalMs / s.total).toFixed(3);
    console.log(
      `${s.label.padEnd(44)} | IndTop1: ${ind1.padStart(6)}% | GrpTop1: ${grp1.padStart(6)}% | Top5: ${top5.padStart(6)}% | Any: ${any.padStart(6)}% | Avg: ${avgMs}ms | Fails: ${s.failures.length}`
    );
  }
  console.log(
    `\nIrrelevant / Invalid Queries Tested: ${irrelevantQueries.length} | False Positives: ${irrelevantFalsePositives}`
  );

  // Write detailed failure report if any scenario has > 10 failures
  const reportLines: string[] = [
    '# FileSure Search Engine — Failure Analysis Report',
    '',
    'This report lists all benchmark scenarios with more than 10 group-top-1 failures, including every failing example, its root cause, and recommended improvement.',
    '',
  ];

  let hasLargeFailureSet = false;
  for (const s of allStats) {
    if (s.failures.length <= 10) continue;
    hasLargeFailureSet = true;
    reportLines.push(`## ${s.label} — ${s.failures.length} Failures`);
    reportLines.push('');
    reportLines.push(
      '| # | Query | Expected CIN | Expected Name | Old Name | Top Result | Rank | Reason |'
    );
    reportLines.push('|---|---|---|---|---|---|---|---|');
    s.failures.forEach((f, idx) => {
      reportLines.push(
        `| ${idx + 1} | \`${f.query}\` | \`${f.expectedCin}\` | ${f.expectedName} | ${f.expectedOldName || '—'} | ${f.gotTop} | ${f.rankPosition === -1 ? 'Not found' : `#${f.rankPosition}`} | ${f.reason} |`
      );
    });
    reportLines.push('');
  }

  if (hasLargeFailureSet) {
    const outPath = path.resolve(
      process.cwd(),
      'search_failures_report.md'
    );
    fs.writeFileSync(outPath, reportLines.join('\n'), 'utf-8');
    console.log(`\nDetailed failure report written to: ${outPath}`);
  }
}

main();
