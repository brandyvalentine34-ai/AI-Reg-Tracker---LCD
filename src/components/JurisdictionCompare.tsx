import { useMemo } from 'react';
import { ArrowRight, CalendarClock, Columns3 } from 'lucide-react';
import type { Development, MarketId } from '../types';
import { MARKETS, MARKET_ORDER } from '../data/markets';
import { collectMilestones, sortDevelopments } from '../lib/filters';
import { daysBetween, formatDate, relativeDays } from '../lib/dates';
import { Flag } from './Flag';
import { Card, CardHeader, ImpactBadge, Pill, cx } from './ui';

const MAX_COMPARE = 4;
const DEFAULT_COMPARE: MarketId[] = ['eu', 'uk', 'us', 'sg'];

export function JurisdictionCompare({
  all,
  selectedMarkets,
  onChangeMarkets,
  today,
  onOpenDevelopment,
  onDrillMarket,
}: {
  all: Development[];
  selectedMarkets: MarketId[];
  onChangeMarkets: (markets: MarketId[]) => void;
  today: string;
  onOpenDevelopment: (id: string) => void;
  onDrillMarket: (market: MarketId) => void;
}) {
  const columns = useMemo<MarketId[]>(() => {
    if (selectedMarkets.length >= 2) return selectedMarkets.slice(0, MAX_COMPARE);
    if (selectedMarkets.length === 1) {
      const first = selectedMarkets[0];
      const extras = DEFAULT_COMPARE.filter((m) => m !== first).slice(0, 2);
      return [first, ...extras];
    }
    return DEFAULT_COMPARE;
  }, [selectedMarkets]);

  const toggleMarket = (m: MarketId) => {
    if (columns.includes(m)) {
      if (columns.length <= 2) return; // Keep at least 2 jurisdictions for comparison
      onChangeMarkets(columns.filter((x) => x !== m));
    } else {
      const next = columns.length >= MAX_COMPARE ? [...columns.slice(1), m] : [...columns, m];
      onChangeMarkets(next);
    }
  };

  const statsByMarket = useMemo(() => {
    return Object.fromEntries(
      columns.map((m) => {
        const list = all.filter((d) => d.market === m);
        const high = list.filter((d) => d.impact === 'high').length;
        const direct = list.filter((d) => d.applicability === 'direct').length;
        const inForce = list.filter((d) => d.status === 'in_force' || d.status === 'adopted').length;
        const guidance = list.filter((d) => d.status === 'guidance' || d.status === 'consultation').length;
        const nextMs = collectMilestones(list, today)[0] ?? null;
        const topDevs = sortDevelopments(list, 'impact', today).slice(0, 3);
        return [m, { total: list.length, high, direct, inForce, guidance, nextMs, topDevs }];
      }),
    ) as Record<
      MarketId,
      {
        total: number;
        high: number;
        direct: number;
        inForce: number;
        guidance: number;
        nextMs: ReturnType<typeof collectMilestones>[number] | null;
        topDevs: Development[];
      }
    >;
  }, [all, columns, today]);

  return (
    <Card>
      <CardHeader
        title="Side-by-side jurisdiction comparison"
        subtitle={`Comparing ${columns.length} markets (select 2 to ${MAX_COMPARE} jurisdictions below)`}
        icon={<Columns3 className="h-4 w-4 text-blue-700" aria-hidden="true" />}
      />

      {/* Market Selector Strip */}
      <div
        className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50/70 px-5 py-3"
        role="group"
        aria-label="Select markets to compare (2 to 4)"
      >
        {MARKET_ORDER.map((m) => {
          const active = columns.includes(m);
          const locked = active && columns.length <= 2;
          return (
            <button
              key={m}
              type="button"
              aria-pressed={active}
              disabled={locked}
              title={locked ? 'Keep at least 2 jurisdictions to compare' : `Toggle ${MARKETS[m].name}`}
              onClick={() => toggleMarket(m)}
              className={cx(
                'inline-flex min-h-[30px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                active
                  ? 'bg-[#071d49] text-white disabled:opacity-90'
                  : 'bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-100',
              )}
            >
              <Flag market={m} size="xs" />
              <span>{MARKETS[m].shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Comparison Matrix Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left text-xs xl:table-fixed">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/40">
              <th scope="col" className="sticky left-0 z-10 w-32 bg-slate-50 px-3.5 py-3.5 font-bold uppercase tracking-wider text-slate-600">
                Dimension
              </th>
              {columns.map((m) => (
                <th key={m} scope="col" className="min-w-[180px] border-l border-slate-100 px-3.5 py-3.5 align-top">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                      <Flag market={m} size="md" />
                      {MARKETS[m].name}
                    </span>
                    <Pill className="bg-slate-100 text-slate-700 ring-slate-200">{MARKETS[m].region}</Pill>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 align-top">
            <tr>
              <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-3.5 font-semibold text-slate-700">
                Regulatory model
              </th>
              {columns.map((m) => (
                <td key={m} className="border-l border-slate-100 px-4 py-3.5 font-medium leading-relaxed text-blue-900">
                  {MARKETS[m].approach}
                </td>
              ))}
            </tr>

            <tr>
              <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-3.5 font-semibold text-slate-700">
                Buy-side posture
              </th>
              {columns.map((m) => (
                <td key={m} className="border-l border-slate-100 px-4 py-3.5 leading-relaxed text-slate-700">
                  {MARKETS[m].posture}
                </td>
              ))}
            </tr>

            <tr>
              <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-3.5 font-semibold text-slate-700">
                Key supervisors
              </th>
              {columns.map((m) => (
                <td key={m} className="border-l border-slate-100 px-4 py-3.5">
                  <div className="flex flex-wrap gap-1">
                    {MARKETS[m].keyRegulators.map((reg) => (
                      <Pill key={reg} className="bg-slate-50 text-slate-700 ring-slate-200">
                        {reg}
                      </Pill>
                    ))}
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-3.5 font-semibold text-slate-700">
                Binding & impact mix
              </th>
              {columns.map((m) => {
                const st = statsByMarket[m];
                return (
                  <td key={m} className="border-l border-slate-100 px-4 py-3.5">
                    <dl className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50/80 p-2.5 tabular">
                      <div>
                        <dt className="text-[11px] text-slate-600">Tracked</dt>
                        <dd className="text-sm font-bold text-slate-900">{st.total}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-600">High impact</dt>
                        <dd className="text-sm font-bold text-rose-700">{st.high}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-600">Direct on buy-side</dt>
                        <dd className="text-xs font-semibold text-slate-800">{st.direct} of {st.total}</dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-600">In force / Adopted</dt>
                        <dd className="text-xs font-semibold text-slate-800">{st.inForce} ({st.guidance} soft/consult)</dd>
                      </div>
                    </dl>
                  </td>
                );
              })}
            </tr>

            <tr>
              <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-3.5 font-semibold text-slate-700">
                Next milestone
              </th>
              {columns.map((m) => {
                const ms = statsByMarket[m].nextMs;
                return (
                  <td key={m} className="border-l border-slate-100 px-4 py-3.5">
                    {ms ? (
                      <button
                        type="button"
                        onClick={() => onOpenDevelopment(ms.development.id)}
                        className="group w-full rounded-xl border border-slate-200/80 bg-white p-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/30"
                      >
                        <p className="flex items-center gap-1.5 font-semibold text-slate-900 tabular">
                          <CalendarClock className="h-3.5 w-3.5 shrink-0 text-blue-700" aria-hidden="true" />
                          {formatDate(ms.date)}
                          <span className="font-normal text-slate-600">({relativeDays(daysBetween(today, ms.date))})</span>
                        </p>
                        <p className="mt-1 line-clamp-2 text-slate-700 group-hover:text-blue-800">{ms.label}</p>
                      </button>
                    ) : (
                      <span className="text-slate-500">No upcoming dated milestone</span>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-3.5 font-semibold text-slate-700">
                Flagship instruments
              </th>
              {columns.map((m) => {
                const st = statsByMarket[m];
                return (
                  <td key={m} className="border-l border-slate-100 px-4 py-3.5">
                    <ul className="space-y-2">
                      {st.topDevs.map((d) => (
                        <li key={d.id}>
                          <button
                            type="button"
                            onClick={() => onOpenDevelopment(d.id)}
                            className="w-full rounded-lg border border-slate-200/80 p-2 text-left transition-colors hover:border-slate-300 hover:bg-slate-50"
                          >
                            <p className="line-clamp-2 font-semibold text-slate-900 hover:text-blue-700">{d.title}</p>
                            <div className="mt-1.5 flex items-center justify-between gap-1">
                              <ImpactBadge impact={d.impact} />
                              <span className="text-[11px] text-slate-500 tabular">{formatDate(d.lastUpdated)}</span>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => onDrillMarket(m)}
                      className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                    >
                      View all {st.total} {MARKETS[m].shortName} rules <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  );
}
