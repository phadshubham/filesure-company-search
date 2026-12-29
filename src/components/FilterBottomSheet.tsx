import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface FilterBottomSheetProps {
  open: boolean;
  allStatuses: string[];
  allStates: string[];
  selectedStatuses: string[];
  selectedStates: string[];
  onClose: () => void;
  onApply: (statuses: string[], states: string[]) => void;
}

export function FilterBottomSheet({
  open,
  allStatuses,
  allStates,
  selectedStatuses,
  selectedStates,
  onClose,
  onApply,
}: FilterBottomSheetProps) {
  const [draftStatuses, setDraftStatuses] = useState<string[]>(selectedStatuses);
  const [draftStates, setDraftStates] = useState<string[]>(selectedStates);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setDraftStatuses(selectedStatuses);
    setDraftStates(selectedStates);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, selectedStatuses, selectedStates, onClose]);

  if (!open) return null;

  function toggleItem(list: string[], value: string): string[] {
    return list.includes(value)
      ? list.filter((item) => item !== value)
      : [...list, value];
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[1px] md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Filter companies"
    >
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 flex max-h-[82vh] w-full flex-col rounded-t-2xl border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3.5">
          <h3 className="text-sm font-semibold text-[var(--text-ink)]">
            Filter Companies
          </h3>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
            aria-label="Close filters"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-4 py-4">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Status
            </p>
            <div className="flex flex-wrap gap-2">
              {allStatuses.map((st) => {
                const active = draftStatuses.includes(st);
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      setDraftStatuses((prev) => toggleItem(prev, st))
                    }
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--text-muted)]'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              State
            </p>
            <div className="flex flex-wrap gap-2">
              {allStates.map((st) => {
                const active = draftStates.includes(st);
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      setDraftStates((prev) => toggleItem(prev, st))
                    }
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--text-muted)]'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3">
          <button
            type="button"
            onClick={() => {
              setDraftStatuses([]);
              setDraftStates([]);
              onApply([], []);
              onClose();
            }}
            className="flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] py-2.5 text-xs font-semibold text-[var(--text-ink)]"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draftStatuses, draftStates);
              onClose();
            }}
            className="flex-1 rounded-lg bg-[var(--accent-primary)] py-2.5 text-xs font-semibold text-white"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
}
