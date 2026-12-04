import type { ReactNode } from 'react';

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Safely highlights whitespace-separated search terms inside plain text
 * without dangerouslySetInnerHTML.
 */
export function Highlight({ text, query }: { text: string; query?: string }): ReactNode {
  const trimmed = query?.trim();
  if (!trimmed) return text;

  const terms = Array.from(new Set(trimmed.toLowerCase().split(/\s+/).filter(Boolean))).sort(
    (a, b) => b.length - a.length,
  );
  if (terms.length === 0) return text;

  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  if (parts.length === 1) return text;

  const termSet = new Set(terms);
  return parts.map((part, i) =>
    termSet.has(part.toLowerCase()) ? (
      <mark key={i} className="rounded-xs bg-amber-200/80 px-0.5 font-semibold text-slate-900">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
