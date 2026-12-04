import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCheck, ChevronDown, Download, Globe2, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import type { Development, Filters, SortKey, Theme } from '../types';
import { useWorkspace } from '../state/workspace';
import { MARKETS, MARKET_ORDER } from '../data/markets';
import {
  APPLICABILITY,
  APPLICABILITY_ORDER,
  IMPACTS,
  IMPACT_ORDER,
  STATUSES,
  STATUS_ORDER,
  THEMES,
  THEME_ORDER,
  TYPES,
  TYPE_ORDER,
} from '../lib/taxonomy';
import { EMPTY_FILTERS, activeFilterCount, matchesFilters } from '../lib/filters';
import { IS_PREVIEW, developmentsCSV, exportFile } from '../lib/export';
import { DevelopmentRow } from '../components/DevelopmentRow';
import { MarketPostureCard } from '../components/MarketPostureCard';
import { ModalShell } from '../components/Modal';
import { Flag } from '../components/Flag';
import { Button, EmptyState, KbdHint, PageHeader, cx } from '../components/ui';

type ListKey = 'markets' | 'themes' | 'statuses' | 'impacts' | 'applicability' | 'types';

function FacetGroup<K extends string>({
  title,
  options,
  selected,
  defaultOpen = true,
  label,
  count,
  onToggle,
}: {
  title: string;
  options: K[];
  selected: K[];
  defaultOpen?: boolean;
  label: (k: K) => React.ReactNode;
  count: (k: K) => number;
  onToggle: (k: K) => void;
}) {
  const [open, setOpen] = useState(() => defaultOpen || selected.length > 0);

  useEffect(() => {
    if (selected.length > 0) setOpen(true);
  }, [selected.length]);

  return (
    <fieldset className="border-t border-slate-100 pt-3.5 first:border-t-0 first:pt-0">
      <legend className="sr-only">{title}</legend>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[28px] w-full items-center justify-between gap-2 rounded-md px-1 text-left text-[11px] font-bold uppercase tracking-wider text-slate-600 hover:text-slate-900"
      >
        <span className="inline-flex items-center gap-1.5">
          {title}
          {selected.length > 0 && (
            <span className="rounded-full bg-[#071d49] px-1.5 py-0.5 text-[10px] font-bold text-white tabular">
              {selected.length}
            </span>
          )}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cx('h-3.5 w-3.5 text-slate-500 transition-transform', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div className="mt-1.5 space-y-0.5">
          {options.map((k) => {
            const n = count(k);
            const on = selected.includes(k);
            return (
              <label
                key={k}
                className={cx(
                  'flex min-h-[32px] cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-slate-50',
                  n === 0 && !on && 'opacity-45',
                )}
              >
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => onToggle(k)}
                  className="h-3.5 w-3.5 shrink-0 rounded accent-[#071d49]"
                />
                <span className="min-w-0 flex-1 text-slate-800">{label(k)}</span>
                <span className="text-[11px] font-medium text-slate-500 tabular">{n}</span>
              </label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}

export function Developments({
  all,
  results,
  filters,
  setFilters,
  sort,
  setSort,
  onOpen,
}: {
  all: Development[];
  results: Development[];
  filters: Filters;
  setFilters: (f: Filters | ((p: Filters) => Filters)) => void;
  sort: SortKey;
  setSort: (s: SortKey) => void;
  onOpen: (id: string) => void;
}) {
  const ws = useWorkspace();
  const searchRef = useRef<HTMLInputElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [exported, setExported] = useState(false);
  const [undoBanner, setUndoBanner] = useState<{ count: number; undo: () => void } | null>(null);

  const ctx = useMemo(() => ({ watchlist: ws.watchlist, isUnread: ws.isUnread }), [ws.watchlist, ws.isUnread]);

  // Global "/" shortcut to focus search when not typing inside a form field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      setTimeout(() => searchRef.current?.focus(), 0);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  useEffect(() => {
    if (!undoBanner) return;
    const t = setTimeout(() => setUndoBanner(null), 7000);
    return () => clearTimeout(t);
  }, [undoBanner]);

  /** Facet counts reflect all other active filters (standard faceted-search behaviour). */
  const countFor = (key: ListKey, value: string) => {
    const f = { ...filters, [key]: [value] } as Filters;
    return all.filter((d) => matchesFilters(d, f, ctx)).length;
  };

  const toggle = (key: ListKey, value: string) =>
    setFilters((prev) => {
      const list = prev[key] as string[];
      return { ...prev, [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] };
    });

  const footprintMarkets = useMemo(
    () => MARKET_ORDER.filter((m) => m === 'global' || ws.footprint.includes(m)),
    [ws.footprint],
  );
  const isFootprintScoped =
    ws.isCustomFootprint &&
    filters.markets.length === footprintMarkets.length &&
    footprintMarkets.every((m) => filters.markets.includes(m));

  const toggleFootprintScope = () => {
    setFilters((prev) => ({
      ...prev,
      markets: isFootprintScoped ? [] : footprintMarkets,
    }));
  };

  const nActive = activeFilterCount(filters);
  const unreadInResults = results.filter(ws.isUnread);
  const singleMarket = filters.markets.length === 1 ? filters.markets[0] : null;

  const chips: { key: string; label: string; clear: () => void }[] = [
    ...filters.markets.map((m) => ({ key: `m:${m}`, label: MARKETS[m].shortName, clear: () => toggle('markets', m) })),
    ...filters.themes.map((t) => ({ key: `t:${t}`, label: THEMES[t].short, clear: () => toggle('themes', t) })),
    ...filters.statuses.map((s) => ({ key: `s:${s}`, label: STATUSES[s].label, clear: () => toggle('statuses', s) })),
    ...filters.impacts.map((i) => ({ key: `i:${i}`, label: IMPACTS[i].label, clear: () => toggle('impacts', i) })),
    ...filters.applicability.map((a) => ({ key: `a:${a}`, label: APPLICABILITY[a].label, clear: () => toggle('applicability', a) })),
    ...filters.types.map((t) => ({ key: `ty:${t}`, label: TYPES[t].label, clear: () => toggle('types', t) })),
    ...(filters.watchedOnly ? [{ key: 'watch', label: 'Watchlist', clear: () => setFilters((p) => ({ ...p, watchedOnly: false })) }] : []),
    ...(filters.unreadOnly ? [{ key: 'unread', label: 'Unread', clear: () => setFilters((p) => ({ ...p, unreadOnly: false })) }] : []),
  ];

  const renderFacets = () => (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="mb-1.5 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-600">Quick scopes</p>
        {ws.isCustomFootprint && (
          <label className="flex min-h-[34px] cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50">
            <input
              type="checkbox"
              checked={isFootprintScoped}
              onChange={toggleFootprintScope}
              className="h-3.5 w-3.5 rounded accent-[#071d49]"
            />
            <Globe2 className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
            <span>My footprint only</span>
            <span className="ml-auto text-[11px] font-medium text-slate-500 tabular">
              {all.filter(ws.inFootprint).length}
            </span>
          </label>
        )}
        <label className="flex min-h-[34px] cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50">
          <input
            type="checkbox"
            checked={filters.watchedOnly}
            onChange={(e) => setFilters((p) => ({ ...p, watchedOnly: e.target.checked }))}
            className="h-3.5 w-3.5 rounded accent-[#071d49]"
          />
          <span>Watchlist only</span>
          <span className="ml-auto text-[11px] font-medium text-slate-500 tabular">{ws.watchlist.length}</span>
        </label>
        <label className="flex min-h-[34px] cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50">
          <input
            type="checkbox"
            checked={filters.unreadOnly}
            onChange={(e) => setFilters((p) => ({ ...p, unreadOnly: e.target.checked }))}
            className="h-3.5 w-3.5 rounded accent-[#071d49]"
          />
          <span>Unread only</span>
          <span className="ml-auto text-[11px] font-medium text-slate-500 tabular">{all.filter(ws.isUnread).length}</span>
        </label>
      </div>

      <FacetGroup
        title="Impact"
        options={IMPACT_ORDER}
        selected={filters.impacts}
        defaultOpen
        label={(k) => IMPACTS[k].label}
        count={(k) => countFor('impacts', k)}
        onToggle={(k) => toggle('impacts', k)}
      />
      <FacetGroup
        title="Market"
        options={MARKET_ORDER}
        selected={filters.markets}
        defaultOpen
        label={(k) => (
          <span className="inline-flex items-center gap-1.5">
            <Flag market={k} />
            <span>{MARKETS[k].shortName}</span>
            {!ws.footprint.includes(k) && k !== 'global' && (
              <span className="text-[10px] text-slate-500">(outside)</span>
            )}
          </span>
        )}
        count={(k) => countFor('markets', k)}
        onToggle={(k) => toggle('markets', k)}
      />
      <FacetGroup
        title="Theme"
        options={THEME_ORDER}
        selected={filters.themes}
        defaultOpen
        label={(k: Theme) => THEMES[k].label}
        count={(k) => countFor('themes', k)}
        onToggle={(k) => toggle('themes', k)}
      />
      <FacetGroup
        title="Status"
        options={STATUS_ORDER}
        selected={filters.statuses}
        defaultOpen={false}
        label={(k) => STATUSES[k].label}
        count={(k) => countFor('statuses', k)}
        onToggle={(k) => toggle('statuses', k)}
      />
      <FacetGroup
        title="Applicability"
        options={APPLICABILITY_ORDER}
        selected={filters.applicability}
        defaultOpen={false}
        label={(k) => APPLICABILITY[k].label}
        count={(k) => countFor('applicability', k)}
        onToggle={(k) => toggle('applicability', k)}
      />
      <FacetGroup
        title="Instrument"
        options={TYPE_ORDER}
        selected={filters.types}
        defaultOpen={false}
        label={(k) => TYPES[k].label}
        count={(k) => countFor('types', k)}
        onToggle={(k) => toggle('types', k)}
      />
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Developments"
        description="Every tracked law, rule, guidance, consultation and enforcement action, assessed for buy-side impact."
        actions={
          <>
            <Button
              disabled={results.length === 0}
              onClick={() => {
                exportFile(`ai-reg-developments-${ws.today}.csv`, developmentsCSV(results), 'text/csv;charset=utf-8');
                if (IS_PREVIEW) {
                  setExported(true);
                  setTimeout(() => setExported(false), 1800);
                }
              }}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {exported ? 'Copied CSV' : IS_PREVIEW ? 'Copy CSV' : 'Export CSV'}
            </Button>
            {unreadInResults.length > 0 && (
              <Button
                onClick={() => {
                  const count = unreadInResults.length;
                  const undo = ws.markAllRead(unreadInResults);
                  setUndoBanner({ count, undo });
                }}
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mark {unreadInResults.length} as read
              </Button>
            )}
          </>
        }
      />

      {undoBanner && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/90 px-4 py-2.5 text-xs font-medium text-slate-800"
        >
          <span>
            Marked <strong className="font-bold">{undoBanner.count}</strong> development
            {undoBanner.count === 1 ? '' : 's'} as read.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                undoBanner.undo();
                setUndoBanner(null);
              }}
              className="inline-flex min-h-[28px] items-center gap-1 rounded-md bg-white px-2.5 py-1 font-semibold text-blue-800 shadow-2xs ring-1 ring-inset ring-blue-200 hover:bg-blue-50"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Undo
            </button>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setUndoBanner(null)}
              className="rounded-md p-1 text-slate-500 hover:bg-blue-100 hover:text-slate-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            value={filters.query}
            onChange={(e) => setFilters((p) => ({ ...p, query: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && filters.query) {
                e.stopPropagation();
                setFilters((p) => ({ ...p, query: '' }));
              }
            }}
            placeholder="Search e.g. “AI-washing”, “SFC”, “model risk”, “GPAI”…"
            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 shadow-2xs placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            aria-label="Search developments"
          />
          {!filters.query && (
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
              <KbdHint>/</KbdHint>
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <label className="sr-only" htmlFor="sort">Sort by</label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 shadow-2xs focus:border-blue-600 focus:outline-none sm:flex-initial"
          >
            <option value="latest">Latest update</option>
            <option value="impact">Impact</option>
            <option value="next_deadline">Next deadline</option>
            <option value="market">Market</option>
          </select>
          <Button className="min-h-[42px] lg:hidden" onClick={() => setSheetOpen(true)} aria-haspopup="dialog">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters
            {nActive > 0 && (
              <span className="rounded-full bg-[#071d49] px-1.5 py-0.5 text-[10px] font-bold text-white tabular">
                {nActive}
              </span>
            )}
          </Button>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Active filters">
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={c.clear}
              aria-label={`Remove filter: ${c.label}`}
              className="inline-flex min-h-[28px] items-center gap-1.5 rounded-full bg-[#071d49] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#0b2a66]"
            >
              {c.label}
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFilters({ ...EMPTY_FILTERS, query: filters.query })}
            className="min-h-[28px] rounded-md px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            Clear all
          </button>
        </div>
      )}

      <div className="flex gap-6">
        <aside className="hidden w-64 shrink-0 lg:block" aria-label="Filter developments">
          <div className="sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[var(--shadow-card)]">
            {renderFacets()}
          </div>
        </aside>

        <div className="min-w-0 flex-1 space-y-4">
          {singleMarket && <MarketPostureCard marketId={singleMarket} />}

          <p className="text-xs text-slate-600" aria-live="polite">
            Showing <span className="font-semibold text-slate-900 tabular">{results.length}</span> of{' '}
            <span className="tabular">{all.length}</span> developments
          </p>

          {results.length === 0 ? (
            <EmptyState
              title="No developments match your filters"
              body="Try removing one of the active filters above or broadening your search terms."
              action={<Button variant="primary" onClick={() => setFilters(EMPTY_FILTERS)}>Reset all filters</Button>}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              {results.map((d) => (
                <DevelopmentRow
                  key={d.id}
                  d={d}
                  onOpen={onOpen}
                  onTheme={(t) => setFilters((p) => (p.themes.includes(t) ? p : { ...p, themes: [...p.themes, t] }))}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Responsive Mobile/Tablet Modal Filter Sheet (< lg) — rendered only when open */}
      <ModalShell
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        labelledBy="mobile-filter-title"
        align="bottom"
      >
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <h2 id="mobile-filter-title" className="text-base font-bold text-slate-900">Filters</h2>
            {nActive > 0 && (
              <span className="rounded-full bg-[#071d49] px-2 py-0.5 text-xs font-bold text-white tabular">
                {nActive}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {nActive > 0 && (
              <button
                type="button"
                onClick={() => setFilters({ ...EMPTY_FILTERS, query: filters.query })}
                className="rounded-md px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              aria-label="Close filters"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">{renderFacets()}</div>

        <footer className="border-t border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <Button variant="primary" className="min-h-[42px] w-full text-sm" onClick={() => setSheetOpen(false)}>
            Show {results.length} development{results.length === 1 ? '' : 's'}
          </Button>
        </footer>
      </ModalShell>
    </div>
  );
}
