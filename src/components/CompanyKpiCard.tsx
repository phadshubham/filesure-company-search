import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  Copy,
  History,
  IndianRupee,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { CompanyRecord } from '../engine/index.ts';
import {
  decodeCinMeta,
  formatDate,
  formatInr,
  formatInrCompact,
  getStatusBadgeClasses,
  yearsSinceIncorporation,
} from '../lib/formatters.ts';

interface CompanyKpiCardProps {
  company: CompanyRecord;
  correctedFromCin?: string;
  backLabel?: string;
  onBack?: () => void;
  onGoHome: () => void;
}

export function CompanyKpiCard({
  company,
  correctedFromCin,
  backLabel,
  onBack,
  onGoHome,
}: CompanyKpiCardProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [fieldsExpanded, setFieldsExpanded] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const cinMeta = decodeCinMeta(company.company_number);
  const ageLabel = yearsSinceIncorporation(company.incorporated);

  useEffect(() => {
    setCopyState('idle');
    setFieldsExpanded(false);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, [company.company_number]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  function scheduleCopyReset() {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopyState('idle');
      copyTimerRef.current = null;
    }, 1800);
  }

  function fallbackCopy(text: string): boolean {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }

  function handleCopyCin() {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(company.company_number)
        .then(() => {
          setCopyState('copied');
          scheduleCopyReset();
        })
        .catch(() => {
          const ok = fallbackCopy(company.company_number);
          setCopyState(ok ? 'copied' : 'failed');
          scheduleCopyReset();
        });
    } else {
      const ok = fallbackCopy(company.company_number);
      setCopyState(ok ? 'copied' : 'failed');
      scheduleCopyReset();
    }
  }

  return (
    <section className="mx-auto w-full max-w-4xl px-4 py-4 sm:px-6 sm:py-8">
      {/* Navigation Bar */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 sm:mb-5">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-ink)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)] sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{backLabel || 'Back to results'}</span>
          </button>
        ) : (
          <div />
        )}

        <button
          type="button"
          onClick={onGoHome}
          className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:underline sm:text-sm"
        >
          Back to Home
        </button>
      </div>

      {/* Corrected CIN Notice */}
      {correctedFromCin && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200 sm:text-sm">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            No exact match for CIN{' '}
            <strong className="font-mono">{correctedFromCin}</strong> &mdash;
            showing closest corrected CIN match (
            <strong className="font-mono">{company.company_number}</strong>).
          </span>
        </div>
      )}

      {/* Main Dossier Card */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-sm">
        {/* Header Band */}
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)]/45 p-4 sm:p-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-nowrap items-center gap-2">
                  <span className="inline-flex shrink-0 items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--text-ink)] tabular-nums">
                    {company.company_number}
                  </span>

                  <button
                    type="button"
                    onClick={handleCopyCin}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-ink)]"
                    title="Copy CIN"
                  >
                    {copyState === 'copied' ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : copyState === 'failed' ? (
                      <span className="text-rose-600 dark:text-rose-400">
                        Copy failed
                      </span>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy CIN</span>
                      </>
                    )}
                  </button>
                </div>

                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold sm:hidden ${getStatusBadgeClasses(
                    company.status
                  )}`}
                >
                  {company.status}
                </span>
              </div>

              <h1 className="font-display mt-3 text-2xl font-semibold tracking-tight text-[var(--text-ink)] sm:text-3xl">
                {company.name}
              </h1>

              {company.old_name && (
                <div className="mt-2.5 inline-flex flex-wrap items-center gap-2 rounded-lg border border-amber-300/70 bg-amber-50/80 px-3 py-1.5 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200 sm:text-sm">
                  <History className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    Formerly known as{' '}
                    <strong className="font-semibold">{company.old_name}</strong>
                  </span>
                </div>
              )}
            </div>

            <span
              className={`hidden shrink-0 rounded-full border px-3 py-1 text-sm font-semibold sm:inline-flex ${getStatusBadgeClasses(
                company.status
              )}`}
            >
              {company.status}
            </span>
          </div>
        </div>

        {/* 4 KPI Metric Cards */}
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-7">
          {/* KPI 1: Paid-Up Capital */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-paper)]/60 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <IndianRupee className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>Paid-Up Capital (INR)</span>
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-[var(--text-ink)]">
              {formatInr(company.paid_up_capital_inr)}
            </p>
            <p className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
              {formatInrCompact(company.paid_up_capital_inr)}
            </p>
          </div>

          {/* KPI 2: Incorporation Date */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-paper)]/60 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <Calendar className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>Date of Incorporation</span>
            </div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-[var(--text-ink)]">
              {formatDate(company.incorporated)}
            </p>
            <p className="tabular-nums mt-0.5 text-xs text-[var(--text-muted)]">
              {ageLabel}
            </p>
          </div>

          {/* KPI 3: Registered State */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-paper)]/60 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>Registered State (ROC)</span>
            </div>
            <p className="mt-2 text-xl font-bold text-[var(--text-ink)]">
              {company.state}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              State Code: <span className="font-mono">{cinMeta.stateCode}</span>
            </p>
          </div>

          {/* KPI 4: Status & Entity Type */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-paper)]/60 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <Building2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>Entity Type &amp; Status</span>
            </div>
            <p className="mt-2 text-xl font-bold text-[var(--text-ink)]">
              {company.status}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {cinMeta.entityType} · {cinMeta.listing}
            </p>
          </div>
        </div>

        {/* Expandable Complete Registry Record Table */}
        <div className="border-t border-[var(--border-hairline)] px-5 py-3.5 sm:px-7">
          <button
            type="button"
            onClick={() => setFieldsExpanded((prev) => !prev)}
            aria-expanded={fieldsExpanded}
            className="flex w-full items-center justify-between text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] transition-colors hover:text-[var(--text-ink)]"
          >
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>
                {fieldsExpanded
                  ? 'Hide complete registry fields'
                  : 'Show complete registry fields'}
              </span>
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                fieldsExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>

          {fieldsExpanded && (
            <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 border-t border-[var(--border-hairline)]/60 pt-2.5 text-xs sm:grid-cols-2 sm:text-sm">
              <div className="flex justify-between gap-2 border-b border-[var(--border-hairline)]/60 py-1.5">
                <dt className="text-[var(--text-muted)]">Company Number (CIN)</dt>
                <dd className="tabular-nums font-mono font-medium text-[var(--text-ink)]">
                  {company.company_number}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[var(--border-hairline)]/60 py-1.5">
                <dt className="text-[var(--text-muted)]">Current Name</dt>
                <dd className="text-right font-medium text-[var(--text-ink)]">
                  {company.name}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[var(--border-hairline)]/60 py-1.5">
                <dt className="text-[var(--text-muted)]">Former Name</dt>
                <dd className="text-right font-medium text-[var(--text-ink)]">
                  {company.old_name || 'None recorded'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[var(--border-hairline)]/60 py-1.5">
                <dt className="text-[var(--text-muted)]">Incorporated (ISO)</dt>
                <dd className="tabular-nums font-medium text-[var(--text-ink)]">
                  {company.incorporated}
                </dd>
              </div>
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}
