import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  Bot,
  BriefcaseBusiness,
  CloudCog,
  Download,
  Globe2,
  LineChart,
  Megaphone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { Development, Filters, MarketId, Theme, UseCaseId } from '../types';
import { USE_CASES, USE_CASES_BY_ID, getUseCaseDevelopments, type UseCaseProfile } from '../data/useCases';
import { MARKETS, MARKET_ORDER } from '../data/markets';
import { useWorkspace } from '../state/workspace';
import { IS_PREVIEW, developmentsCSV, exportFile } from '../lib/export';
import { DevelopmentRow } from '../components/DevelopmentRow';
import { Flag } from '../components/Flag';
import { Button, Card, CardHeader, EmptyState, OwnerBadge, PageHeader, Pill, cx } from '../components/ui';

const WORKFLOW_ICON: Record<UseCaseId, typeof LineChart> = {
  research_alpha: LineChart,
  algo_trading: Activity,
  marketing_distribution: Megaphone,
  genai_copilots: Bot,
  vendor_cloud_gpai: CloudCog,
  hr_kyc_ops: UserCheck,
};

const SCRUTINY_BADGE: Record<UseCaseProfile['scrutinyTone'], string> = {
  rose: 'bg-rose-50 text-rose-800 ring-rose-200',
  amber: 'bg-amber-50 text-amber-900 ring-amber-200',
  indigo: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
};

export function UseCases({
  all,
  scoped,
  selectedId,
  onSelectWorkflow,
  onOpen,
  onBrowse,
}: {
  all: Development[];
  scoped: Development[];
  selectedId: UseCaseId;
  onSelectWorkflow: (id: UseCaseId) => void;
  onOpen: (id: string) => void;
  onBrowse: (f: Partial<Filters>) => void;
}) {
  const ws = useWorkspace();
  const [scopeMode, setScopeMode] = useState<'footprint' | 'all'>('footprint');
  const [marketFilter, setMarketFilter] = useState<MarketId | 'all'>('all');
  const [exported, setExported] = useState(false);

  const tabRefs = useRef<Record<UseCaseId, HTMLButtonElement | null>>({
    research_alpha: null,
    algo_trading: null,
    marketing_distribution: null,
    genai_copilots: null,
    vendor_cloud_gpai: null,
    hr_kyc_ops: null,
  });

  const pool = ws.isCustomFootprint && scopeMode === 'footprint' ? scoped : all;
  const active = USE_CASES_BY_ID[selectedId] ?? USE_CASES[0];

  const countsByWorkflow = useMemo(() => {
    return Object.fromEntries(
      USE_CASES.map((uc) => {
        const matched = getUseCaseDevelopments(uc, pool).all;
        const high = matched.filter((d) => d.impact === 'high').length;
        return [uc.id, { total: matched.length, high }];
      }),
    ) as Record<UseCaseId, { total: number; high: number }>;
  }, [pool]);

  const matched = useMemo(() => getUseCaseDevelopments(active, pool), [active, pool]);

  const availableMarkets = useMemo(
    () => MARKET_ORDER.filter((m) => matched.all.some((d) => d.market === m)),
    [matched.all],
  );

  const activeMarket = marketFilter !== 'all' && availableMarkets.includes(marketFilter) ? marketFilter : 'all';

  const visibleSpotlight = useMemo(
    () => (activeMarket === 'all' ? matched.spotlight : matched.spotlight.filter((d) => d.market === activeMarket)),
    [matched.spotlight, activeMarket],
  );
  const visibleAdditional = useMemo(
    () => (activeMarket === 'all' ? matched.additional : matched.additional.filter((d) => d.market === activeMarket)),
    [matched.additional, activeMarket],
  );
  const visibleAll = useMemo(() => [...visibleSpotlight, ...visibleAdditional], [visibleSpotlight, visibleAdditional]);

  const footprintMarkets = useMemo(
    () => MARKET_ORDER.filter((m) => m === 'global' || ws.footprint.includes(m)),
    [ws.footprint],
  );

  const handleSelectWorkflow = (id: UseCaseId) => {
    setMarketFilter('all');
    onSelectWorkflow(id);
  };

  const onTabKeyDown = (e: React.KeyboardEvent, current: UseCaseId) => {
    const ids = USE_CASES.map((u) => u.id);
    const idx = ids.indexOf(current);
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % ids.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + ids.length) % ids.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = ids.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const nextId = ids[nextIdx];
      handleSelectWorkflow(nextId);
      tabRefs.current[nextId]?.focus();
    }
  };

  const browseInDevelopments = (extraTheme?: Theme) => {
    const themes = extraTheme ? [extraTheme] : active.primaryThemes;
    const markets =
      activeMarket !== 'all'
        ? [activeMarket]
        : ws.isCustomFootprint && scopeMode === 'footprint'
          ? footprintMarkets
          : [];
    onBrowse({ themes, markets });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Buy-Side AI Workflows & Use Cases"
        description="Practical regulatory intelligence organised by how asset managers and financial firms deploy AI — connecting supervisory red lines and expected controls to tracked rules."
        actions={
          <>
            {ws.isCustomFootprint && (
              <div
                className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs"
                role="group"
                aria-label="Jurisdiction scope"
              >
                <button
                  type="button"
                  aria-pressed={scopeMode === 'footprint'}
                  onClick={() => setScopeMode('footprint')}
                  className={cx(
                    'inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                    scopeMode === 'footprint' ? 'bg-[#071d49] text-white' : 'text-slate-600 hover:text-slate-900',
                  )}
                >
                  <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                  My footprint
                </button>
                <button
                  type="button"
                  aria-pressed={scopeMode === 'all'}
                  onClick={() => setScopeMode('all')}
                  className={cx(
                    'inline-flex min-h-[32px] items-center rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                    scopeMode === 'all' ? 'bg-[#071d49] text-white' : 'text-slate-600 hover:text-slate-900',
                  )}
                >
                  All 10 markets
                </button>
              </div>
            )}

            <Button
              disabled={visibleAll.length === 0}
              onClick={() => {
                exportFile(
                  `ai-workflow-${active.id}-${ws.today}.csv`,
                  developmentsCSV(visibleAll),
                  'text/csv;charset=utf-8',
                );
                if (IS_PREVIEW) {
                  setExported(true);
                  setTimeout(() => setExported(false), 1800);
                }
              }}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {exported ? 'Copied CSV' : IS_PREVIEW ? 'Copy CSV' : 'Export workflow CSV'}
            </Button>

            <Button variant="primary" onClick={() => browseInDevelopments()}>
              Open in Developments <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </>
        }
      />

      {/* 6-Workflow Selector Matrix */}
      <div
        role="tablist"
        aria-label="Buy-side AI workflows"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
      >
        {USE_CASES.map((uc) => {
          const Icon = WORKFLOW_ICON[uc.id];
          const isSelected = uc.id === active.id;
          const stats = countsByWorkflow[uc.id];
          return (
            <button
              key={uc.id}
              ref={(el) => {
                tabRefs.current[uc.id] = el;
              }}
              id={`uc-tab-${uc.id}`}
              type="button"
              role="tab"
              tabIndex={isSelected ? 0 : -1}
              aria-selected={isSelected}
              aria-controls="uc-tabpanel"
              onClick={() => handleSelectWorkflow(uc.id)}
              onKeyDown={(e) => onTabKeyDown(e, uc.id)}
              className={cx(
                'group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all',
                isSelected
                  ? 'border-[#071d49] bg-white ring-2 ring-[#071d49] shadow-[var(--shadow-card-hover)]'
                  : 'border-slate-200/90 bg-white shadow-[var(--shadow-card)] hover:border-slate-300 hover:shadow-[var(--shadow-card-hover)]',
              )}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={cx(
                      'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors',
                      isSelected ? 'bg-[#071d49] text-white' : 'bg-slate-100 text-slate-700 group-hover:bg-blue-50 group-hover:text-blue-700',
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <Pill className={SCRUTINY_BADGE[uc.scrutinyTone]}>{uc.scrutinyLabel}</Pill>
                </div>
                <h2 className="mt-3 text-sm font-bold text-slate-900">{uc.title}</h2>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">{uc.tagline}</p>
              </div>

              <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                <span className="font-semibold text-slate-700 tabular">
                  {stats.total} rule{stats.total === 1 ? '' : 's'} in scope
                </span>
                {stats.high > 0 ? (
                  <span className="font-semibold text-rose-700 tabular">{stats.high} high impact</span>
                ) : (
                  <span className="text-slate-500">0 high impact</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Workflow Intelligence Workspace */}
      <div
        id="uc-tabpanel"
        role="tabpanel"
        aria-labelledby={`uc-tab-${active.id}`}
        className="grid grid-cols-1 gap-6 xl:grid-cols-12"
      >
        {/* Left Column: Playbook, Red Lines & Controls */}
        <div className="space-y-5 xl:col-span-5">
          <Card>
            <CardHeader
              title="Supervisory posture & scope"
              subtitle={`How regulators assess ${active.shortTitle.toLowerCase()} across jurisdictions`}
              icon={<BriefcaseBusiness className="h-4 w-4" aria-hidden="true" />}
            />
            <div className="space-y-4 p-5">
              <p className="text-sm leading-relaxed text-slate-700">{active.regulatoryPosture}</p>
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Typical buy-side deployments
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {active.examples.map((ex) => (
                    <span
                      key={ex}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      {ex}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          <Card className="border-rose-200/80">
            <CardHeader
              title="Supervisory red lines"
              subtitle="Practices most likely to trigger enforcement or exam findings"
              icon={<AlertOctagon className="h-4 w-4 text-rose-600" aria-hidden="true" />}
            />
            <ul className="divide-y divide-rose-100/80 px-5 py-2">
              {active.redLines.map((line, i) => (
                <li key={i} className="flex gap-2.5 py-3 text-xs leading-relaxed text-slate-800 sm:text-[13px]">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600"
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader
              title="Expected buy-side control baseline"
              subtitle="Cross-jurisdictional control expectations by functional owner"
              icon={<ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />}
            />
            <ul className="divide-y divide-slate-100 px-5 py-2">
              {active.controls.map((ctrl, i) => (
                <li key={i} className="space-y-1.5 py-3">
                  <p className="text-xs leading-relaxed text-slate-800 sm:text-[13px]">{ctrl.text}</p>
                  <div>
                    <OwnerBadge owner={ctrl.owner} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Right Column: Applicable Tracked Regulations */}
        <div className="space-y-4 xl:col-span-7">
          <Card>
            <CardHeader
              title={`Applicable regulations · ${active.shortTitle}`}
              subtitle={`${visibleAll.length} tracked development${visibleAll.length === 1 ? '' : 's'} mapped to this workflow`}
              action={
                <Button variant="ghost" onClick={() => browseInDevelopments()}>
                  Faceted search <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              }
            />

            {availableMarkets.length > 1 && (
              <div
                className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50/60 px-5 py-3"
                role="group"
                aria-label="Filter workflow developments by market"
              >
                <button
                  type="button"
                  aria-pressed={activeMarket === 'all'}
                  onClick={() => setMarketFilter('all')}
                  className={cx(
                    'min-h-[28px] rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors',
                    activeMarket === 'all'
                      ? 'bg-[#071d49] text-white'
                      : 'bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-100',
                  )}
                >
                  All ({matched.all.length})
                </button>
                {availableMarkets.map((m) => {
                  const n = matched.all.filter((d) => d.market === m).length;
                  const on = activeMarket === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setMarketFilter(on ? 'all' : m)}
                      className={cx(
                        'inline-flex min-h-[28px] items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors tabular',
                        on
                          ? 'bg-[#071d49] text-white'
                          : 'bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-100',
                      )}
                    >
                      <Flag market={m} size="xs" />
                      <span>{MARKETS[m].shortName}</span>
                      <span className={on ? 'text-sky-200' : 'text-slate-500'}>{n}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-5 p-4 sm:p-5">
              {visibleAll.length === 0 ? (
                <EmptyState
                  title="No developments in current market scope"
                  body="Switch to All 10 markets to view global regulations mapped to this workflow."
                  action={
                    ws.isCustomFootprint && scopeMode === 'footprint' ? (
                      <Button variant="primary" onClick={() => setScopeMode('all')}>
                        Show all 10 markets
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <>
                  {visibleSpotlight.length > 0 && (
                    <section className="space-y-2.5" aria-label="Priority workflow regulations">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Priority instruments for {active.shortTitle} ({visibleSpotlight.length})
                      </h3>
                      <div className="space-y-2.5">
                        {visibleSpotlight.map((d) => (
                          <DevelopmentRow
                            key={d.id}
                            d={d}
                            onOpen={onOpen}
                            onTheme={(t) => browseInDevelopments(t)}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {visibleAdditional.length > 0 && (
                    <section className="space-y-2.5 pt-2" aria-label="Additional related developments">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Additional related developments ({visibleAdditional.length})
                      </h3>
                      <div className="space-y-2.5">
                        {visibleAdditional.map((d) => (
                          <DevelopmentRow
                            key={d.id}
                            d={d}
                            onOpen={onOpen}
                            onTheme={(t) => browseInDevelopments(t)}
                            dense
                          />
                        ))}
                      </div>
                    </section>
                  )}
                </>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
