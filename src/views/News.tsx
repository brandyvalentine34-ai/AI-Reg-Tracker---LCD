import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Briefcase, Cpu, Globe2, Lock, Scale, Search } from 'lucide-react';
import type { NewsCategory, NewsItem } from '../types';
import { NEWS, NEWS_CATEGORIES, NEWS_CATEGORY_ORDER } from '../data/news';
import { useWorkspace } from '../state/workspace';
import { formatDate, formatMonth } from '../lib/dates';
import { Flag } from '../components/Flag';
import { Button, Card, EmptyState, KbdHint, PageHeader, cx } from '../components/ui';

const CATEGORY_STYLE: Record<NewsCategory, { icon: typeof Scale; tint: string }> = {
  legal: { icon: Scale, tint: 'bg-indigo-50 text-indigo-700' },
  business: { icon: Briefcase, tint: 'bg-emerald-50 text-emerald-700' },
  technology: { icon: Cpu, tint: 'bg-sky-50 text-sky-700' },
};

type Tab = NewsCategory | 'all';
const TABS: Tab[] = ['all', ...NEWS_CATEGORY_ORDER];

function matches(n: NewsItem, q: string) {
  if (!q) return true;
  const text = `${n.title} ${n.publisher}`.toLowerCase();
  return q.split(/\s+/).every((t) => text.includes(t));
}

/** Group items (already newest first) into consecutive months. */
function byMonth(items: NewsItem[]) {
  const out: { month: string; items: NewsItem[] }[] = [];
  for (const n of items) {
    const month = formatMonth(n.date);
    const last = out.at(-1);
    if (last?.month === month) last.items.push(n);
    else out.push({ month, items: [n] });
  }
  return out;
}

function NewsRow({ n }: { n: NewsItem }) {
  return (
    <li className="py-3.5 first:pt-0 last:pb-0">
      {n.url ? (
        <a
          href={n.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline rounded text-[15px] font-semibold leading-snug text-slate-900 hover:text-blue-700"
        >
          {/* Keep the arrow on the same line as the headline's last word. */}
          {n.title.slice(0, n.title.lastIndexOf(' ') + 1)}
          <span className="whitespace-nowrap">
            {n.title.slice(n.title.lastIndexOf(' ') + 1)}
            <ArrowUpRight
              className="ml-0.5 inline h-3.5 w-3.5 align-[-0.1em] text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-700"
              aria-hidden
            />
          </span>
        </a>
      ) : (
        <span className="text-[15px] font-semibold leading-snug text-slate-900">{n.title}</span>
      )}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
        <time dateTime={n.date} className="font-medium text-slate-700 tabular">{formatDate(n.date)}</time>
        <span aria-hidden className="text-slate-400">·</span>
        <span>{n.publisher}</span>
        {n.subscription && (
          <span className="inline-flex items-center gap-1 font-medium text-amber-800" title="This outlet usually requires a subscription">
            <Lock className="h-3 w-3" aria-hidden />
            Subscription
          </span>
        )}
        {n.markets.length > 0 && (
          <span className="inline-flex items-center gap-1">
            {n.markets.map((m) => (
              <Flag key={m} market={m} size="xs" decorative={false} />
            ))}
          </span>
        )}
        {!n.url && <span className="italic text-slate-500">Link not available</span>}
      </div>
    </li>
  );
}

export function News() {
  const ws = useWorkspace();
  const [tab, setTab] = useState<Tab>('all');
  const [query, setQuery] = useState('');
  const [footprintOnly, setFootprintOnly] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({
    all: null,
    legal: null,
    business: null,
    technology: null,
  });

  const q = query.trim().toLowerCase();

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

  const inNewsScope = (n: NewsItem) => {
    if (!footprintOnly || !ws.isCustomFootprint) return true;
    return n.markets.length === 0 || n.markets.some((m) => m === 'global' || ws.footprint.includes(m));
  };

  const byCategory = useMemo(() => {
    const out = Object.fromEntries(NEWS_CATEGORY_ORDER.map((c) => [c, [] as NewsItem[]])) as Record<NewsCategory, NewsItem[]>;
    for (const n of NEWS) {
      if (inNewsScope(n) && matches(n, q)) out[n.category].push(n);
    }
    return out;
  }, [q, footprintOnly, ws.isCustomFootprint, ws.footprint]);

  const latest = NEWS[0]?.date;
  const earliest = NEWS.at(-1)?.date;
  const shown = tab === 'all' ? NEWS_CATEGORY_ORDER : [tab];
  const total = shown.reduce((sum, c) => sum + byCategory[c].length, 0);

  const onTabKeyDown = (e: React.KeyboardEvent, current: Tab) => {
    const idx = TABS.indexOf(current);
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TABS.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const nextTab = TABS[nextIdx];
      setTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI News"
        description={
          <>
            Legal and litigation, business and technology news on AI, linked to the original public reporting.
            {latest && earliest && (
              <span className="mt-1 block text-xs font-medium text-slate-600">
                {NEWS.length} headlines · {formatDate(earliest)} to {formatDate(latest)}
              </span>
            )}
          </>
        }
      />

      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div
          className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-2xs"
          role="tablist"
          aria-label="News category"
        >
          {TABS.map((t) => {
            const count = t === 'all' ? NEWS_CATEGORY_ORDER.reduce((s, c) => s + byCategory[c].length, 0) : byCategory[t].length;
            const active = tab === t;
            return (
              <button
                key={t}
                ref={(el) => {
                  tabRefs.current[t] = el;
                }}
                id={`news-tab-${t}`}
                type="button"
                role="tab"
                tabIndex={active ? 0 : -1}
                aria-selected={active}
                aria-controls="news-tabpanel"
                onClick={() => setTab(t)}
                onKeyDown={(e) => onTabKeyDown(e, t)}
                className={cx(
                  'min-h-[34px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                  active ? 'bg-[#071d49] text-white' : 'text-slate-700 hover:bg-slate-100',
                )}
              >
                {t === 'all' ? 'All' : NEWS_CATEGORIES[t].label}
                <span className={cx('ml-1.5 tabular', active ? 'text-sky-200' : 'text-slate-500')}>{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-1 flex-wrap items-center gap-2 lg:justify-end">
          {ws.isCustomFootprint && (
            <button
              type="button"
              aria-pressed={footprintOnly}
              onClick={() => setFootprintOnly((v) => !v)}
              className={cx(
                'inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
                footprintOnly
                  ? 'border-[#071d49] bg-[#071d49] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
              )}
            >
              <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
              My footprint
            </button>
          )}

          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input
              ref={searchRef}
              id="news-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && query) {
                  e.stopPropagation();
                  setQuery('');
                }
              }}
              placeholder="Search headlines or outlets…"
              aria-label="Search news"
              className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-9 text-sm text-slate-900 shadow-2xs placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            {!query && (
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                <KbdHint>/</KbdHint>
              </span>
            )}
          </div>
        </div>
      </div>

      <div id="news-tabpanel" role="tabpanel" aria-labelledby={`news-tab-${tab}`}>
        {total === 0 ? (
          <EmptyState
            title="No headlines match"
            body="Try another keyword, clear your footprint filter, or switch back to All categories."
            action={
              <Button
                variant="primary"
                onClick={() => {
                  setQuery('');
                  setTab('all');
                  setFootprintOnly(false);
                }}
              >
                Reset news filters
              </Button>
            }
          />
        ) : (
          <div className={cx('grid grid-cols-1 gap-5', tab === 'all' && 'xl:grid-cols-3')}>
            {shown.map((c) => {
              const items = byCategory[c];
              const { icon: Icon, tint } = CATEGORY_STYLE[c];
              return (
                <Card key={c} className="min-w-0">
                  <header className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
                    <span className={cx('rounded-lg p-2', tint)}>
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-slate-900">{NEWS_CATEGORIES[c].label}</h2>
                      <p className="text-xs text-slate-600">{NEWS_CATEGORIES[c].description}</p>
                    </div>
                    <span className="ml-auto text-xs font-semibold text-slate-600 tabular">{items.length}</span>
                  </header>
                  {items.length ? (
                    <div className="space-y-5 px-5 py-4">
                      {byMonth(items).map((g) => (
                        <section key={g.month} aria-label={g.month}>
                          <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-600">{g.month}</h3>
                          <ul className="divide-y divide-slate-100">
                            {g.items.map((n) => (
                              <NewsRow key={n.id} n={n} />
                            ))}
                          </ul>
                        </section>
                      ))}
                    </div>
                  ) : (
                    <p className="px-5 py-6 text-sm text-slate-600">No headlines in this section.</p>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <p className="text-xs text-slate-600">
        Headlines link to the original reporting from publicly available news outlets.
      </p>
    </div>
  );
}
