import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BellDot,
  BriefcaseBusiness,
  CalendarClock,
  CalendarPlus,
  Flame,
  Grid3X3,
  List,
  Newspaper,
  Star,
  Table2,
} from 'lucide-react';
import type { Development, Filters, MarketId, SortKey, Theme, UseCaseId, ViewId } from '../types';
import { USE_CASES, getUseCaseDevelopments } from '../data/useCases';
import { useWorkspace } from '../state/workspace';
import { MARKETS, MARKET_ORDER } from '../data/markets';
import { THEMES, THEME_ORDER } from '../lib/taxonomy';
import { collectMilestones, sortDevelopments, type MilestoneEntry } from '../lib/filters';
import { addDays, daysBetween, formatDate, quarterKey, relativeDays } from '../lib/dates';
import { milestonesToICS } from '../lib/calendar';
import { IS_PREVIEW, exportFile } from '../lib/export';
import { DevelopmentRow } from '../components/DevelopmentRow';
import { Flag } from '../components/Flag';
import { Button, Card, CardHeader, ImpactBadge, PageHeader, cx } from '../components/ui';
import { ContentUpdated } from '../components/Brand';
import { NEWS } from '../data/news';

/** Sequential single-hue (blue) ramp: lightest = fewest. Text flips to white on dark steps. */
const HEAT_STEPS = [
  { bg: '#cde2fb', fg: '#0f172a' },
  { bg: '#9ec5f4', fg: '#0f172a' },
  { bg: '#6da7ec', fg: '#0f172a' },
  { bg: '#2b7de0', fg: '#ffffff' },
  { bg: '#1e5bb0', fg: '#ffffff' },
];

function heatStyle(n: number) {
  if (n === 0) return undefined;
  const s = HEAT_STEPS[Math.min(n, HEAT_STEPS.length) - 1];
  return { backgroundColor: s.bg, color: s.fg };
}

function bucketQuarter(iso: string): string {
  const q = quarterKey(iso);
  return iso >= '2028-01-01' ? '2028+' : q;
}

function Kpi({
  label,
  value,
  hint,
  icon: Icon,
  onClick,
  tone = 'slate',
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: typeof Flame;
  onClick?: () => void;
  tone?: 'slate' | 'rose' | 'blue' | 'amber' | 'emerald';
  className?: string;
}) {
  const toneCls = {
    slate: 'bg-slate-100 text-slate-700',
    rose: 'bg-rose-50 text-rose-700',
    blue: 'bg-blue-50 text-blue-700',
    amber: 'bg-amber-50 text-amber-800',
    emerald: 'bg-emerald-50 text-emerald-700',
  }[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cx(
        'group relative rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-[var(--shadow-card)] transition-all enabled:hover:border-slate-300 enabled:hover:shadow-[var(--shadow-card-hover)] disabled:cursor-default',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-600">{label}</span>
        <span className={cx('rounded-lg p-1.5', toneCls)}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <p className="text-2xl font-bold tracking-tight text-slate-900 tabular">{value}</p>
        {onClick && (
          <ArrowUpRight
            aria-hidden="true"
            className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-700"
          />
        )}
      </div>
      {hint && <p className="mt-0.5 text-xs text-slate-600">{hint}</p>}
    </button>
  );
}

export function Overview({
  scoped,
  onOpen,
  onNavigate,
  onOpenWorkflow,
  onBrowse,
}: {
  scoped: Development[];
  onOpen: (id: string) => void;
  onNavigate: (v: ViewId) => void;
  onOpenWorkflow: (id: UseCaseId) => void;
  onBrowse: (f: Partial<Filters>, sortBy?: SortKey) => void;
}) {
  const ws = useWorkspace();
  const [mobileMatrix, setMobileMatrix] = useState(false);
  const [selectedQuarter, setSelectedQuarter] = useState<string | null>(null);
  const [icsExported, setIcsExported] = useState(false);
  const horizonEnd = addDays(ws.today, 90);

  const latest = useMemo(() => sortDevelopments(scoped, 'latest', ws.today).slice(0, 6), [scoped, ws.today]);
  const upcoming = useMemo(() => collectMilestones(scoped, ws.today), [scoped, ws.today]);
  const next90 = upcoming.filter((m) => m.date <= horizonEnd);
  const high = scoped.filter((d) => d.impact === 'high');
  const unread = scoped.filter(ws.isUnread);
  const watched = scoped.filter((d) => ws.isWatched(d.id));

  const newsSince = addDays(ws.today, -30);
  const recentNews = NEWS.filter((n) => n.date >= newsSince);

  const markets = MARKET_ORDER.filter((m) => scoped.some((d) => d.market === m));
  const footprintFilter: Partial<Filters> = ws.isCustomFootprint
    ? { markets: MARKET_ORDER.filter((m) => m === 'global' || ws.footprint.includes(m)) }
    : {};

  const matrix = useMemo(() => {
    const out: Record<string, number> = {};
    for (const d of scoped) for (const t of d.themes) out[`${d.market}:${t}`] = (out[`${d.market}:${t}`] ?? 0) + 1;
    return out;
  }, [scoped]);

  const quarters = useMemo(() => {
    const map = new Map<string, { key: string; confirmed: number; indicative: number; items: MilestoneEntry[] }>();
    for (const m of upcoming) {
      const key = bucketQuarter(m.date);
      let entry = map.get(key);
      if (!entry) {
        entry = { key, confirmed: 0, indicative: 0, items: [] };
        map.set(key, entry);
      }
      if (m.confirmed) entry.confirmed += 1;
      else entry.indicative += 1;
      entry.items.push(m);
    }
    return Array.from(map.values());
  }, [upcoming]);

  const maxQuarterCount = useMemo(
    () => Math.max(1, ...quarters.map((q) => q.items.length)),
    [quarters],
  );

  const activeQuarter = useMemo(
    () => quarters.find((q) => q.key === selectedQuarter) ?? null,
    [quarters, selectedQuarter],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Regulatory Development Overview"
        description={
          <>
            What has changed and what is coming across {markets.length} markets in your firm’s horizon scanning.
            <ContentUpdated className="mt-2" />
          </>
        }
        actions={
          <>
            <Button onClick={() => onNavigate('briefing')}>Build briefing pack</Button>
            <Button variant="primary" onClick={() => onNavigate('developments')}>
              Browse developments <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Kpi
          className="col-span-2 sm:col-span-1"
          label="Developments tracked"
          value={scoped.length}
          hint={`${markets.length} markets in scope`}
          icon={Grid3X3}
          onClick={() => onBrowse(footprintFilter)}
        />
        <Kpi
          label="High impact"
          value={high.length}
          hint="for asset managers"
          icon={Flame}
          tone="rose"
          onClick={() => onBrowse({ ...footprintFilter, impacts: ['high'] })}
        />
        <Kpi
          label="Unread updates"
          value={unread.length}
          hint="since you last looked"
          icon={BellDot}
          tone="blue"
          onClick={() => onBrowse({ ...footprintFilter, unreadOnly: true })}
        />
        <Kpi
          label="Deadlines ≤ 90 days"
          value={next90.length}
          hint={`to ${formatDate(horizonEnd)}`}
          icon={CalendarClock}
          tone="amber"
          onClick={() => onBrowse(footprintFilter, 'next_deadline')}
        />
        <Kpi
          label="AI News"
          value={recentNews.length}
          hint="headlines in last 30 days"
          icon={Newspaper}
          tone="emerald"
          onClick={() => onNavigate('news')}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader
            title="Latest developments"
            subtitle="Most recent regulatory movements in your footprint"
            action={
              <Button variant="ghost" onClick={() => onBrowse(footprintFilter, 'latest')}>
                View all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            }
          />
          <div className="space-y-2.5 p-4">
            {latest.map((d) => (
              <DevelopmentRow key={d.id} d={d} onOpen={onOpen} dense />
            ))}
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader
            title="Upcoming deadlines"
            subtitle="Next milestones, earliest first"
            action={
              <div className="flex items-center gap-1">
                {upcoming.length > 0 && (
                  <Button
                    variant="ghost"
                    title="Export upcoming deadlines to Outlook / Google / Apple Calendar (.ics)"
                    onClick={() => {
                      const ics = milestonesToICS(upcoming, {
                        calendarName: 'AI Regulatory Deadlines',
                        generatedDate: ws.today,
                      });
                      exportFile(`ai-regulatory-deadlines-${ws.today}.ics`, ics, 'text/calendar;charset=utf-8');
                      setIcsExported(true);
                      setTimeout(() => setIcsExported(false), 1800);
                    }}
                  >
                    <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    {icsExported ? (IS_PREVIEW ? 'Copied' : 'Saved') : '.ics'}
                  </Button>
                )}
                <Button variant="ghost" onClick={() => onBrowse(footprintFilter, 'next_deadline')}>
                  All <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            }
          />
          <ol className="divide-y divide-slate-100">
            {upcoming.slice(0, 8).map((m, i) => {
              const days = daysBetween(ws.today, m.date);
              return (
                <li key={`${m.development.id}-${m.date}-${i}`}>
                  <button
                    type="button"
                    onClick={() => onOpen(m.development.id)}
                    className="flex w-full gap-3 px-5 py-3 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="w-14 shrink-0 rounded-lg bg-slate-50 py-1.5 text-center ring-1 ring-inset ring-slate-200/70">
                      <p className="text-[10px] font-bold uppercase text-slate-600">{formatDate(m.date).split(' ').slice(1).join(' ')}</p>
                      <p className="mt-0.5 text-lg font-bold leading-none text-slate-900 tabular">{formatDate(m.date).split(' ')[0]}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-600">
                        <Flag market={m.development.market} size="xs" /> {MARKETS[m.development.market].shortName} ·{' '}
                        <span className={cx(days <= 30 ? 'font-semibold text-rose-700' : 'font-medium text-slate-700')}>
                          {relativeDays(days)}
                        </span>
                        {!m.confirmed && <span className="italic text-amber-800"> · indicative</span>}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-sm font-medium text-slate-900">{m.label}</p>
                      <p className="truncate text-xs text-slate-600">{m.development.title}</p>
                    </div>
                  </button>
                </li>
              );
            })}
            {upcoming.length === 0 && (
              <li className="px-5 py-8 text-center text-xs text-slate-600">No upcoming milestones in scope.</li>
            )}
          </ol>
        </Card>
      </div>

      {/* Multi-Quarter Compliance Horizon Wave */}
      {quarters.length > 0 && (
        <Card>
          <CardHeader
            title="Multi-quarter compliance horizon"
            subtitle="Upcoming statutory application dates and supervisory milestones by quarter — select a quarter to inspect"
            icon={<BarChart3 className="h-4 w-4" aria-hidden="true" />}
            action={
              <div className="hidden items-center gap-3 text-xs text-slate-600 sm:flex">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#071d49]" aria-hidden="true" />
                  Confirmed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" aria-hidden="true" />
                  Indicative
                </span>
              </div>
            }
          />
          <div className="p-4 sm:p-5">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6" role="group" aria-label="Quarterly milestone density">
              {quarters.map((q) => {
                const isSelected = activeQuarter?.key === q.key;
                const confirmedPct = Math.round((q.confirmed / maxQuarterCount) * 100);
                const indicativePct = Math.round((q.indicative / maxQuarterCount) * 100);
                return (
                  <button
                    key={q.key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedQuarter(isSelected ? null : q.key)}
                    className={cx(
                      'flex flex-col justify-between rounded-xl border p-3 text-left transition-all',
                      isSelected
                        ? 'border-[#071d49] bg-blue-50/40 ring-2 ring-[#071d49]'
                        : 'border-slate-200/80 bg-slate-50/40 hover:border-slate-300 hover:bg-white',
                    )}
                  >
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-xs font-bold text-slate-900">{q.key}</span>
                      <span className="text-sm font-extrabold text-slate-900 tabular">{q.items.length}</span>
                    </div>

                    <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70" aria-hidden="true">
                      {q.confirmed > 0 && (
                        <span className="h-full bg-[#071d49]" style={{ width: `${Math.max(confirmedPct, 8)}%` }} />
                      )}
                      {q.indicative > 0 && (
                        <span className="h-full bg-amber-400" style={{ width: `${Math.max(indicativePct, 8)}%` }} />
                      )}
                    </div>

                    <p className="mt-2 text-[11px] text-slate-600 tabular">
                      {q.confirmed} confirmed{q.indicative > 0 ? ` · ${q.indicative} ind.` : ''}
                    </p>
                  </button>
                );
              })}
            </div>

            {activeQuarter && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {activeQuarter.key} milestones ({activeQuarter.items.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSelectedQuarter(null)}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    Close
                  </button>
                </div>
                <ul className="divide-y divide-slate-200/70">
                  {activeQuarter.items.map((m, idx) => (
                    <li key={`${m.development.id}-${m.date}-${idx}`}>
                      <button
                        type="button"
                        onClick={() => onOpen(m.development.id)}
                        className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-xs transition-colors hover:bg-white"
                      >
                        <span className="flex min-w-0 flex-1 items-center gap-2">
                          <span className="w-20 shrink-0 font-semibold text-slate-900 tabular">{formatDate(m.date)}</span>
                          <Flag market={m.development.market} size="xs" />
                          <span className="min-w-0 truncate font-medium text-slate-800">{m.label}</span>
                          {!m.confirmed && <span className="italic text-amber-800">(indicative)</span>}
                        </span>
                        <ImpactBadge impact={m.development.impact} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Card>
      )}

      <Card>
        <CardHeader
          title="Buy-side AI workflows & use cases"
          subtitle="Supervisory red lines, control baselines, and applicable rules mapped across six core firm deployments"
          icon={<BriefcaseBusiness className="h-4 w-4" aria-hidden="true" />}
          action={
            <Button variant="ghost" onClick={() => onNavigate('use-cases')}>
              Explore workflows <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          }
        />
        <div className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {USE_CASES.map((uc) => {
            const matched = getUseCaseDevelopments(uc, scoped).all;
            const highCount = matched.filter((d) => d.impact === 'high').length;
            return (
              <button
                key={uc.id}
                type="button"
                onClick={() => onOpenWorkflow(uc.id)}
                className="group flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 text-left transition-all hover:border-slate-300 hover:bg-white hover:shadow-[var(--shadow-card)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 group-hover:text-blue-700">{uc.shortTitle}</span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-700"
                    />
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">{uc.tagline}</p>
                </div>
                <p className="mt-2.5 text-[11px] font-semibold text-slate-600 tabular">
                  {matched.length} rules in scope
                  {highCount > 0 && <span className="text-rose-700"> · {highCount} high impact</span>}
                </p>
              </button>
            );
          })}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Exposure heatmap"
          subtitle="Developments by market and theme. Select any market or cell to inspect matching items."
          icon={<Grid3X3 className="h-4 w-4" aria-hidden="true" />}
          action={
            <Button
              variant="ghost"
              className="md:hidden"
              onClick={() => setMobileMatrix((v) => !v)}
              aria-label={mobileMatrix ? 'Switch to compact mobile list' : 'Switch to full matrix table'}
            >
              {mobileMatrix ? <List className="h-3.5 w-3.5" /> : <Table2 className="h-3.5 w-3.5" />}
              {mobileMatrix ? 'Compact view' : 'Matrix table'}
            </Button>
          }
        />

        {!mobileMatrix && (
          <div className="divide-y divide-slate-100 md:hidden">
            {markets.map((m: MarketId) => {
              const marketTotal = scoped.filter((d) => d.market === m).length;
              const activeThemes = THEME_ORDER.map((t) => ({ theme: t, count: matrix[`${m}:${t}`] ?? 0 }))
                .filter((x) => x.count > 0)
                .sort((a, b) => b.count - a.count);
              return (
                <div key={m} className="space-y-2 px-4 py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onBrowse({ markets: [m] })}
                      className="inline-flex min-h-[32px] items-center gap-2 text-sm font-bold text-slate-900 hover:text-blue-700"
                    >
                      <Flag market={m} size="md" />
                      <span>{MARKETS[m].name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onBrowse({ markets: [m] })}
                      className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 tabular"
                    >
                      {marketTotal} total
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeThemes.map(({ theme, count }) => (
                      <button
                        key={theme}
                        type="button"
                        onClick={() => onBrowse({ markets: [m], themes: [theme] })}
                        style={heatStyle(count)}
                        className="inline-flex min-h-[28px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-transform active:scale-[0.98] tabular"
                      >
                        <span>{THEMES[theme].short}</span>
                        <span className="opacity-85">· {count}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className={cx('overflow-x-auto p-4', !mobileMatrix && 'hidden md:block')}>
          <table className="w-full min-w-[760px] border-separate border-spacing-[3px] text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 w-36 bg-white pr-2 text-left font-semibold text-slate-600" scope="col">
                  Market
                </th>
                {THEME_ORDER.map((t) => (
                  <th
                    key={t}
                    scope="col"
                    className="px-1 pb-1.5 text-center align-bottom text-[11px] font-semibold leading-tight text-slate-600"
                    title={THEMES[t].label}
                  >
                    {THEMES[t].short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {markets.map((m: MarketId) => (
                <tr key={m}>
                  <th scope="row" className="sticky left-0 z-10 whitespace-nowrap bg-white pr-2 text-left font-semibold text-slate-800">
                    <button
                      type="button"
                      onClick={() => onBrowse({ markets: [m] })}
                      className="inline-flex min-h-[36px] w-full items-center gap-2 rounded-md px-1.5 hover:bg-slate-50 hover:text-blue-700"
                    >
                      <Flag market={m} />
                      <span>{MARKETS[m].shortName}</span>
                    </button>
                  </th>
                  {THEME_ORDER.map((t: Theme) => {
                    const n = matrix[`${m}:${t}`] ?? 0;
                    const cellLabel = `${MARKETS[m].shortName} · ${THEMES[t].label}: ${n} development${n === 1 ? '' : 's'}`;
                    return (
                      <td key={t} className="p-0">
                        <button
                          type="button"
                          disabled={n === 0}
                          onClick={() => onBrowse({ markets: [m], themes: [t] })}
                          title={cellLabel}
                          aria-label={cellLabel}
                          style={heatStyle(n)}
                          className={cx(
                            'h-9 w-full rounded-md font-semibold tabular transition-[outline] enabled:hover:outline-2 enabled:hover:outline-[#071d49]',
                            n === 0 && 'bg-slate-50 text-slate-400',
                          )}
                        >
                          <span aria-hidden="true">{n || '·'}</span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-600">
            <span>Fewer</span>
            {HEAT_STEPS.map((s, i) => (
              <span key={i} className="h-3 w-6 rounded-sm ring-1 ring-inset ring-black/5" style={{ backgroundColor: s.bg }} />
            ))}
            <span>More</span>
          </div>
        </div>
      </Card>

      {watched.length > 0 && (
        <Card>
          <CardHeader
            title="Your watchlist"
            subtitle={`${watched.length} starred development${watched.length === 1 ? '' : 's'}`}
            icon={<Star className="h-4 w-4 text-amber-500" aria-hidden="true" />}
          />
          <ul className="divide-y divide-slate-100">
            {sortDevelopments(watched, 'latest', ws.today).map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => onOpen(d.id)}
                  className="flex min-h-[48px] w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-slate-50"
                >
                  <Flag market={d.market} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{d.title}</span>
                  <ImpactBadge impact={d.impact} />
                  <span className="hidden text-xs text-slate-600 tabular sm:inline">Updated {formatDate(d.lastUpdated)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
