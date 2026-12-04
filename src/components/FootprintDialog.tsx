import { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { MarketId } from '../types';
import { MARKETS, MARKET_ORDER } from '../data/markets';
import { useWorkspace } from '../state/workspace';
import { ModalShell } from './Modal';
import { Button, cx } from './ui';
import { Flag } from './Flag';

const SELECTABLE = MARKET_ORDER.filter((m) => m !== 'global');

const PRESETS: { label: string; markets: MarketId[] }[] = [
  { label: 'All markets', markets: SELECTABLE },
  { label: 'Europe', markets: ['eu', 'uk'] },
  { label: 'United States', markets: ['us'] },
  { label: 'Asia-Pacific', markets: ['sg', 'hk', 'jp', 'au', 'cn', 'kr'] },
];

function sameMarkets(a: MarketId[], b: MarketId[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((m) => setA.has(m));
}

export function FootprintDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ws = useWorkspace();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState<MarketId[]>(() => ws.footprint.filter((m) => m !== 'global'));

  useEffect(() => {
    if (!open) return;
    setDraft(ws.footprint.filter((m) => m !== 'global'));
  }, [open, ws.footprint]);

  const toggle = (m: MarketId) => setDraft((d) => (d.includes(m) ? d.filter((x) => x !== m) : [...d, m]));

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      labelledBy="fp-title"
      describedBy="fp-desc"
      initialFocusRef={closeRef}
      align="center"
      panelClassName="p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="fp-title" className="text-base font-bold text-slate-900">Your market footprint</h2>
          <p id="fp-desc" className="mt-1 text-xs leading-relaxed text-slate-600">
            Choose where your firm is based, invests, or is licensed. Overview and Briefing pack automatically scope to
            these markets plus global standard-setters.
          </p>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Regional presets</span>
          <button
            type="button"
            onClick={() => setDraft([])}
            disabled={draft.length === 0}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-40"
          >
            Clear selection
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Regional market presets">
          {PRESETS.map((p) => {
            const active = sameMarkets(draft, p.markets);
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={active}
                onClick={() => setDraft(p.markets)}
                className={cx(
                  'inline-flex min-h-[32px] items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                  active
                    ? 'border-[#071d49] bg-[#071d49] text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
                )}
              >
                {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {SELECTABLE.map((id) => {
          const m = MARKETS[id];
          const on = draft.includes(id);
          return (
            <label
              key={id}
              className={cx(
                'flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors focus-within:ring-2 focus-within:ring-blue-600/30',
                on
                  ? 'border-blue-600 bg-blue-50/80 font-semibold text-slate-900'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50',
              )}
            >
              <input
                type="checkbox"
                checked={on}
                onChange={() => toggle(id)}
                className="h-4 w-4 shrink-0 rounded accent-[#071d49]"
              />
              <Flag market={id} />
              <span className="truncate">{m.shortName}</span>
            </label>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className={cx('text-xs', draft.length === 0 ? 'font-semibold text-rose-700' : 'text-slate-600')} aria-live="polite">
          {draft.length === 0
            ? 'Select at least one market to save your footprint.'
            : `${draft.length} of ${SELECTABLE.length} markets selected · Global always included`}
        </p>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={draft.length === 0}
            onClick={() => {
              ws.setFootprint(SELECTABLE.filter((m) => draft.includes(m)));
              onClose();
            }}
          >
            Save footprint
          </Button>
        </div>
      </div>
    </ModalShell>
  );
}
