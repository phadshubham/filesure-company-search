import type { HighlightRange } from '../engine/index.ts';

interface HighlightedTextProps {
  text: string;
  ranges?: HighlightRange[];
  className?: string;
}

export function HighlightedText({
  text,
  ranges = [],
  className,
}: HighlightedTextProps) {
  if (!ranges.length) {
    return <span className={className}>{text}</span>;
  }

  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  const parts: Array<{ text: string; highlighted: boolean; key: string }> = [];
  let cursor = 0;

  for (let i = 0; i < sorted.length; i++) {
    const { start, end } = sorted[i];
    const safeStart = Math.max(cursor, Math.min(start, text.length));
    const safeEnd = Math.max(safeStart, Math.min(end, text.length));

    if (safeStart > cursor) {
      parts.push({
        text: text.slice(cursor, safeStart),
        highlighted: false,
        key: `n-${cursor}-${safeStart}`,
      });
    }
    if (safeEnd > safeStart) {
      parts.push({
        text: text.slice(safeStart, safeEnd),
        highlighted: true,
        key: `h-${safeStart}-${safeEnd}-${i}`,
      });
    }
    cursor = safeEnd;
  }

  if (cursor < text.length) {
    parts.push({
      text: text.slice(cursor),
      highlighted: false,
      key: `n-${cursor}-${text.length}`,
    });
  }

  return (
    <span className={className}>
      {parts.map((part) =>
        part.highlighted ? (
          <mark key={part.key} className="fs-highlight">
            {part.text}
          </mark>
        ) : (
          <span key={part.key}>{part.text}</span>
        )
      )}
    </span>
  );
}
