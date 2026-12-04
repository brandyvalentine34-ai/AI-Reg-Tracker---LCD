import { useState } from 'react';
import { ChevronDown, ChevronUp, Scale } from 'lucide-react';
import type { MarketId } from '../types';
import { MARKETS } from '../data/markets';
import { Flag } from './Flag';
import { Pill } from './ui';

/**
 * Surfaces the buy-side jurisdiction regulatory posture (`approach`, `posture`, `keyRegulators`)
 * from `src/data/markets.ts` when filtering to a single market.
 */
export function MarketPostureCard({ marketId }: { marketId: MarketId }) {
  const m = MARKETS[marketId];
  const [expanded, setExpanded] = useState(true);

  return (
    <section
      aria-label={`${m.name} regulatory posture`}
      className="rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-white to-blue-50/50 p-4 shadow-[var(--shadow-card)] sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 ring-1 ring-blue-100">
            <Flag market={m.id} size="md" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">{m.name} · Regulatory Posture</h2>
              <Pill className="bg-slate-100 text-slate-700 ring-slate-200">{m.region}</Pill>
            </div>
            <p className="mt-0.5 text-xs font-medium text-blue-800">{m.approach}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-label={expanded ? `Collapse ${m.shortName} posture summary` : `Expand ${m.shortName} posture summary`}
          className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          <span className="hidden sm:inline">{expanded ? 'Hide brief' : 'Show brief'}</span>
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
          <p className="text-xs leading-relaxed text-slate-700 sm:text-[13px]">{m.posture}</p>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
              <Scale className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Key regulators:
            </span>
            {m.keyRegulators.map((reg) => (
              <Pill key={reg} className="bg-white text-slate-700 ring-slate-200">
                {reg}
              </Pill>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
