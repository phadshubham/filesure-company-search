import { Calendar, History, IndianRupee, MapPin } from 'lucide-react';
import type {
  CompanyRecord,
  HighlightRange,
  MatchField,
} from '../engine/index.ts';
import {
  formatDate,
  formatInrCompact,
  getStatusBadgeClasses,
} from '../lib/formatters.ts';
import { HighlightedText } from './HighlightedText.tsx';

interface CompanyTileProps {
  company: CompanyRecord;
  matchedField?: MatchField;
  highlights?: {
    company_number: HighlightRange[];
    name: HighlightRange[];
    old_name: HighlightRange[];
  };
  onSelect: (company: CompanyRecord) => void;
}

export function CompanyTile({
  company,
  matchedField,
  highlights,
  onSelect,
}: CompanyTileProps) {
  const hasOldName = Boolean(company.old_name);

  return (
    <button
      type="button"
      onClick={() => onSelect(company)}
      className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-left transition-all hover:border-[var(--accent-primary)] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <span className="tabular-nums font-mono text-xs font-medium text-[var(--text-muted)]">
            {matchedField === 'company_number' && highlights ? (
              <HighlightedText
                text={company.company_number}
                ranges={highlights.company_number}
              />
            ) : (
              company.company_number
            )}
          </span>

          <span
            className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${getStatusBadgeClasses(
              company.status
            )}`}
          >
            {company.status}
          </span>
        </div>

        <h3 className="mt-2.5 text-base font-semibold leading-snug text-[var(--text-ink)] group-hover:text-[var(--accent-primary)]">
          {highlights ? (
            <HighlightedText text={company.name} ranges={highlights.name} />
          ) : (
            company.name
          )}
        </h3>

        {hasOldName && (
          <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[var(--text-muted)]">
            <History className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              Formerly known as{' '}
              <span className="font-medium text-[var(--text-ink)]">
                {highlights ? (
                  <HighlightedText
                    text={company.old_name}
                    ranges={highlights.old_name}
                  />
                ) : (
                  company.old_name
                )}
              </span>
            </span>
          </p>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-muted)]">
        <div className="flex items-center gap-1.5 truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{company.state}</span>
        </div>
        <div className="flex items-center justify-end gap-1.5 tabular-nums">
          <Calendar className="h-3.5 w-3.5 shrink-0" />
          <span>{formatDate(company.incorporated)}</span>
        </div>
        <div className="col-span-2 flex items-center justify-between pt-1 text-xs">
          <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
            <IndianRupee className="h-3 w-3" />
            Paid-Up Capital
          </span>
          <span className="tabular-nums font-semibold text-[var(--text-ink)]">
            {formatInrCompact(company.paid_up_capital_inr)}
          </span>
        </div>
      </div>
    </button>
  );
}
