import { useMemo, useState } from 'react';
import { CalendarPlus, Check, Copy, Download, Printer, Settings2 } from 'lucide-react';
import type { Development } from '../types';
import { useWorkspace } from '../state/workspace';
import { MARKETS } from '../data/markets';
import { APPLICABILITY, IMPACTS, STATUSES, THEMES } from '../lib/taxonomy';
import { collectMilestones, sortDevelopments } from '../lib/filters';
import { addDays, formatDate } from '../lib/dates';
import { milestonesToICS } from '../lib/calendar';
import { IS_PREVIEW, briefingMarkdown, downloadFile, exportFile } from '../lib/export';
import { Button, Card, EmptyState, PageHeader } from '../components/ui';
import { Flag } from '../components/Flag';

const PERIODS: { days: number; label: string }[] = [
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
  { days: 180, label: 'Last 6 months' },
  { days: 365, label: 'Last 12 months' },
];

export function Briefing({
  scoped,
  footprintLabel,
  onEditFootprint,
}: {
  scoped: Development[];
  footprintLabel: string;
  onEditFootprint: () => void;
}) {
  const ws = useWorkspace();
  const [days, setDays] = useState(90);
  const [title, setTitle] = useState('AI regulatory update');
  const [includeNotes, setIncludeNotes] = useState(true);
  const [copied, setCopied] = useState(false);
  const [icsSaved, setIcsSaved] = useState(false);

  const itemsByPeriod = useMemo(
    () =>
      Object.fromEntries(
        PERIODS.map((p) => {
          const since = addDays(ws.today, -p.days);
          return [p.days, scoped.filter((d) => d.lastUpdated >= since).length];
        }),
      ) as Record<number, number>,
    [scoped, ws.today],
  );

  const items = useMemo(() => {
    const since = addDays(ws.today, -days);
    return sortDevelopments(scoped.filter((d) => d.lastUpdated >= since), 'impact', ws.today);
  }, [scoped, days, ws.today]);

  const completedSet = useMemo(() => new Set(ws.completedActions), [ws.completedActions]);
  const upcoming = useMemo(() => collectMilestones(items, ws.today, addDays(ws.today, 180)), [items, ws.today]);

  const markdown = () =>
    briefingMarkdown(items, {
      title: title.trim() || 'AI regulatory update',
      today: ws.today,
      upcoming,
      includeWorkspaceNotes: includeNotes,
      notes: ws.notes,
      completedActionIds: completedSet,
    });

  const high = items.filter((d) => d.impact === 'high');
  const annotatedCount = items.filter((d) => Boolean(ws.notes[d.id]?.trim())).length;
  const trackedActionsCount = items.reduce(
    (sum, d) => sum + d.actions.filter((a) => completedSet.has(a.id)).length,
    0,
  );

  const inputCls =
    'min-h-[38px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-2xs focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20';

  return (
    <div className="space-y-5">
      <div className="no-print">
        <PageHeader
          title="Briefing pack"
          description="Turn tracked developments into a committee-ready update. Copy it into an email, download Markdown, export deadlines (.ics), or print to PDF."
          actions={
            <>
              {upcoming.length > 0 && (
                <Button
                  onClick={() => {
                    const ics = milestonesToICS(upcoming, {
                      calendarName: title.trim() || 'AI Regulatory Deadlines',
                      generatedDate: ws.today,
                    });
                    exportFile(`ai-briefing-deadlines-${ws.today}.ics`, ics, 'text/calendar;charset=utf-8');
                    setIcsSaved(true);
                    setTimeout(() => setIcsSaved(false), 1800);
                  }}
                >
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                  {icsSaved ? (IS_PREVIEW ? 'Copied .ics' : 'Saved .ics') : 'Deadlines .ics'}
                </Button>
              )}
              <Button
                disabled={!items.length}
                onClick={() =>
                  navigator.clipboard
                    ?.writeText(markdown())
                    .then(() => {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    })
                    .catch(() => {})
                }
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied Markdown' : 'Copy Markdown'}
              </Button>
              {!IS_PREVIEW && (
                <>
                  <Button
                    disabled={!items.length}
                    onClick={() =>
                      downloadFile(`ai-regulatory-briefing-${ws.today}.md`, markdown(), 'text/markdown;charset=utf-8')
                    }
                  >
                    <Download className="h-4 w-4" /> Download .md
                  </Button>
                  <Button variant="primary" disabled={!items.length} onClick={() => window.print()}>
                    <Printer className="h-4 w-4" /> Print / PDF
                  </Button>
                </>
              )}
            </>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[288px_minmax(0,1fr)]">
        <Card className="no-print h-fit space-y-4 p-4">
          <fieldset>
            <legend className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-600">Reporting window</legend>
            <p className="mb-2 text-xs text-slate-600">Developments updated in the:</p>
            <div className="space-y-1">
              {PERIODS.map((p) => (
                <label
                  key={p.days}
                  className="flex min-h-[38px] cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm text-slate-800 transition-colors hover:bg-slate-50"
                >
                  <span className="inline-flex items-center gap-2">
                    <input
                      type="radio"
                      name="period"
                      checked={days === p.days}
                      onChange={() => setDays(p.days)}
                      className="h-4 w-4 accent-[#071d49]"
                    />
                    <span className={days === p.days ? 'font-semibold text-slate-900' : ''}>{p.label}</span>
                  </span>
                  <span className="text-xs font-medium text-slate-500 tabular">{itemsByPeriod[p.days]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="block border-t border-slate-100 pt-4">
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Document title
            </span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="AI regulatory update"
              className={inputCls}
            />
          </label>

          <div className="border-t border-slate-100 pt-4">
            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={includeNotes}
                onChange={(e) => setIncludeNotes(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#071d49]"
              />
              <span>
                <span className="block font-semibold text-slate-900">Include firm notes & action status</span>
                <span className="mt-0.5 block text-[11px] text-slate-500">
                  {annotatedCount} note{annotatedCount === 1 ? '' : 's'} · {trackedActionsCount} completed action
                  {trackedActionsCount === 1 ? '' : 's'} in window
                </span>
              </span>
            </label>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">Market scope</span>
              <button
                type="button"
                onClick={onEditFootprint}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
              >
                <Settings2 className="h-3 w-3" aria-hidden="true" />
                Edit
              </button>
            </div>
            <p className="mt-1 text-xs font-medium text-slate-700">{footprintLabel}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">Global standard-setters are always included.</p>
          </div>
        </Card>

        {items.length === 0 ? (
          <EmptyState
            title="No developments updated in this period"
            body="Select a longer reporting window or broaden your market footprint."
            action={
              <>
                {days < 365 && (
                  <Button variant="primary" onClick={() => setDays(365)}>
                    Switch to Last 12 months
                  </Button>
                )}
                <Button onClick={onEditFootprint}>Edit market footprint</Button>
              </>
            }
          />
        ) : (
          <article className="print-area rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[var(--shadow-card)] sm:p-10">
            <header className="border-b border-slate-200 pb-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-blue-700">
                Internal briefing · Confidential
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                {title.trim() || 'AI regulatory update'}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Prepared {formatDate(ws.today)} · {PERIODS.find((p) => p.days === days)?.label} · {items.length}{' '}
                developments · {high.length} high impact
              </p>
            </header>

            <section className="mt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Key messages</h3>
              <ul className="mt-3 space-y-2.5">
                {(high.length ? high : items.slice(0, 3)).map((d) => (
                  <li key={d.id} className="text-sm leading-relaxed text-slate-700">
                    <span className="font-semibold text-slate-900">
                      <Flag market={d.market} /> {MARKETS[d.market].shortName} – {d.title}:
                    </span>{' '}
                    {d.latestUpdate}
                  </li>
                ))}
              </ul>
            </section>

            {upcoming.length > 0 && (
              <section className="mt-8">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Deadlines in the next 6 months
                </h3>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                        <th scope="col" className="w-28 py-2 pr-3">Date</th>
                        <th scope="col" className="w-24 py-2 pr-3">Market</th>
                        <th scope="col" className="py-2">Milestone</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {upcoming.map((m, i) => (
                        <tr key={`${m.development.id}-${m.date}-${i}`}>
                          <td className="w-28 whitespace-nowrap py-2.5 pr-3 font-semibold text-slate-900 tabular">
                            {formatDate(m.date)}
                          </td>
                          <td className="w-24 whitespace-nowrap py-2.5 pr-3 text-slate-600">
                            {MARKETS[m.development.market].shortName}
                          </td>
                          <td className="py-2.5 text-slate-800">
                            {m.label}
                            {!m.confirmed && <span className="ml-1.5 text-xs italic text-amber-800">(indicative)</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            <section className="mt-8 space-y-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Developments</h3>
              {items.map((d) => {
                const doneActions = d.actions.filter((a) => completedSet.has(a.id)).length;
                const firmNote = ws.notes[d.id]?.trim();
                return (
                  <div
                    key={d.id}
                    className="break-inside-avoid border-l-4 pl-4"
                    style={{
                      borderColor: d.impact === 'high' ? '#e11d48' : d.impact === 'medium' ? '#f59e0b' : '#94a3b8',
                    }}
                  >
                    <h4 className="text-base font-bold text-slate-900">
                      <Flag market={d.market} size="md" className="mr-1.5" />
                      {d.title}
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {d.regulator} · {STATUSES[d.status].label} · {IMPACTS[d.impact].label} ·{' '}
                      {APPLICABILITY[d.applicability].label} · Updated {formatDate(d.lastUpdated)}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">
                      <span className="font-semibold text-slate-900">Latest: </span>
                      {d.latestUpdate}
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      <span className="font-semibold text-slate-900">What it means for us: </span>
                      {d.buySideImpact}
                    </p>
                    {includeNotes && doneActions > 0 && (
                      <p className="mt-1.5 text-xs font-semibold text-emerald-800 tabular">
                        Action readiness: {doneActions} of {d.actions.length} recommended actions completed
                      </p>
                    )}
                    {includeNotes && firmNote && (
                      <p className="mt-1.5 rounded-lg bg-amber-50/80 px-3 py-2 text-xs leading-relaxed text-slate-800 ring-1 ring-inset ring-amber-200/80">
                        <span className="font-bold text-amber-900">Firm assessment note: </span>
                        {firmNote}
                      </p>
                    )}
                    <p className="mt-1.5 text-xs text-slate-600">
                      Themes: {d.themes.map((t) => THEMES[t].short).join(', ')}
                    </p>
                    <p className="mt-2 break-all text-xs text-blue-700">
                      <a href={d.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {d.sourceUrl}
                      </a>
                    </p>
                  </div>
                );
              })}
            </section>

            <footer className="mt-10 border-t border-slate-200 pt-4 text-xs text-slate-600">
              For internal information purposes only. Not legal advice. Verify against primary sources before relying on
              any item.
            </footer>
          </article>
        )}
      </div>
    </div>
  );
}
