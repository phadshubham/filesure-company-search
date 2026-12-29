import { Filter } from 'lucide-react';

interface DesktopFilterBarProps {
  allStatuses: string[];
  allStates: string[];
  selectedStatuses: string[];
  selectedStates: string[];
  onToggleStatus: (status: string) => void;
  onToggleState: (state: string) => void;
}

export function DesktopFilterBar({
  allStatuses,
  allStates,
  selectedStatuses,
  selectedStates,
  onToggleStatus,
  onToggleState,
}: DesktopFilterBarProps) {
  return (
    <div className="mt-2.5 hidden flex-col gap-2 border-t border-[var(--border-hairline)] pt-2.5 md:flex">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          <Filter className="h-3 w-3" />
          Status:
        </span>
        {allStatuses.map((st) => {
          const active = selectedStatuses.includes(st);
          return (
            <button
              key={st}
              type="button"
              onClick={() => onToggleStatus(st)}
              aria-pressed={active}
              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
              }`}
            >
              {st}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          State:
        </span>
        {allStates.map((st) => {
          const active = selectedStates.includes(st);
          return (
            <button
              key={st}
              type="button"
              onClick={() => onToggleState(st)}
              aria-pressed={active}
              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
              }`}
            >
              {st}
            </button>
          );
        })}
      </div>
    </div>
  );
}
