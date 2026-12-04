import { CalendarClock, CheckCircle2, StickyNote } from 'lucide-react';
import type { Development, Theme } from '../types';
import { useWorkspace } from '../state/workspace';
import { nextMilestone } from '../lib/filters';
import { daysBetween, formatDate, relativeDays } from '../lib/dates';
import { Highlight } from './Highlight';
import { DevelopmentMeta, ImpactBadge, StatusBadge, ThemeChip, UnreadDot, WatchButton, cx } from './ui';

export function DevelopmentRow({
  d,
  onOpen,
  onTheme,
  dense,
  highlightQuery,
}: {
  d: Development;
  onOpen: (id: string) => void;
  onTheme?: (t: Theme) => void;
  dense?: boolean;
  highlightQuery?: string;
}) {
  const ws = useWorkspace();
  const next = nextMilestone(d, ws.today);
  const unread = ws.isUnread(d);
  const doneCount = d.actions.reduce((acc, a) => acc + (ws.isActionDone(a.id) ? 1 : 0), 0);
  const hasNote = Boolean(ws.getNote(d.id).trim());

  return (
    <article
      className={cx(
        'group relative rounded-xl border bg-white transition-all hover:border-slate-300 hover:shadow-[var(--shadow-card-hover)]',
        unread ? 'border-slate-200 border-l-[3px] border-l-blue-600' : 'border-slate-200/80',
        dense ? 'p-3.5' : 'p-4',
      )}
    >
      <div className="flex items-start gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <DevelopmentMeta d={d} />
            <time dateTime={d.lastUpdated} className="shrink-0 text-[11px] font-medium text-slate-500 tabular">
              {formatDate(d.lastUpdated)}
            </time>
          </div>
          <h3 className="mt-1.5 flex items-start gap-2 text-sm font-bold leading-snug text-slate-900">
            {unread && <span className="mt-1.5"><UnreadDot show={unread} /></span>}
            <button
              type="button"
              onClick={() => onOpen(d.id)}
              className="rounded text-left after:absolute after:inset-0 after:content-[''] hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Highlight text={d.title} query={highlightQuery} />
            </button>
          </h3>
          <p className={cx('mt-1 text-xs leading-relaxed text-slate-600', dense ? 'line-clamp-2' : 'line-clamp-3')}>
            <Highlight text={d.latestUpdate} query={highlightQuery} />
          </p>

          <div className="relative z-10 mt-3 flex flex-wrap items-center gap-1.5">
            <ImpactBadge impact={d.impact} />
            <StatusBadge status={d.status} />
            {!dense && d.themes.slice(0, 3).map((t) => (
              <ThemeChip key={t} theme={t} onClick={onTheme ? () => onTheme(t) : undefined} />
            ))}
            {doneCount > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200 tabular"
                title={`${doneCount} of ${d.actions.length} recommended actions completed`}
              >
                <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                {doneCount}/{d.actions.length}
              </span>
            )}
            {hasNote && (
              <span
                className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 ring-1 ring-inset ring-amber-200"
                title="Has firm assessment note"
              >
                <StickyNote className="h-3 w-3 text-amber-700" aria-hidden="true" />
                Note
              </span>
            )}
          </div>

          {!dense && next && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
              <span className="flex min-w-0 max-w-full items-center gap-1.5" title={next.label}>
                <CalendarClock className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                <span className="shrink-0 whitespace-nowrap font-semibold text-slate-800 tabular">{formatDate(next.date)}</span>
                <span className="shrink-0 whitespace-nowrap text-slate-500">({relativeDays(daysBetween(ws.today, next.date))})</span>
                <span className="hidden min-w-0 truncate sm:inline">– {next.label}</span>
              </span>
            </div>
          )}
        </div>
        <div className="relative z-10 -mr-1.5 -mt-1">
          <WatchButton watched={ws.isWatched(d.id)} onToggle={() => ws.toggleWatch(d.id)} />
        </div>
      </div>
    </article>
  );
}
