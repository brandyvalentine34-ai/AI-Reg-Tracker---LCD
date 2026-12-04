import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BellDot,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Link2,
  MailOpen,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { Development, Owner, Theme } from '../types';
import { MARKETS } from '../data/markets';
import { useWorkspace } from '../state/workspace';
import { APPLICABILITY, CONFIDENCE, TYPES } from '../lib/taxonomy';
import { daysBetween, formatDate, relativeDays } from '../lib/dates';
import { milestonesToICS } from '../lib/calendar';
import { IS_PREVIEW, exportFile } from '../lib/export';
import { ModalShell } from './Modal';
import { ImpactBadge, OwnerBadge, Pill, StatusBadge, ThemeChip, WatchButton, cx } from './ui';
import { Flag } from './Flag';

export interface DrawerNavContext {
  index: number;
  total: number;
  prevId: string | null;
  nextId: string | null;
}

function Section({
  title,
  badge,
  children,
}: {
  title: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-600">{title}</h3>
        {badge}
      </div>
      {children}
    </section>
  );
}

export function DevelopmentDrawer({
  development: d,
  onClose,
  onTheme,
  onSelectItem,
  navContext,
}: {
  development: Development | null;
  onClose: () => void;
  onTheme: (t: Theme) => void;
  onSelectItem?: (id: string) => void;
  navContext?: DrawerNavContext | null;
}) {
  const ws = useWorkspace();
  const closeRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const lastAutoReadId = useRef<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [icsExported, setIcsExported] = useState(false);
  const [ownerFilter, setOwnerFilter] = useState<Owner | 'all'>('all');
  const { markRead } = ws;

  useEffect(() => {
    setCopied(false);
    setIcsExported(false);
    setOwnerFilter('all');
    if (!d) {
      lastAutoReadId.current = null;
      return;
    }
    if (lastAutoReadId.current !== d.id) {
      lastAutoReadId.current = d.id;
      markRead(d);
    }
    bodyRef.current?.scrollTo({ top: 0 });
  }, [d, markRead]);

  useEffect(() => {
    if (!d || !navContext || !onSelectItem) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft' && navContext.prevId) {
        e.preventDefault();
        onSelectItem(navContext.prevId);
      } else if (e.key === 'ArrowRight' && navContext.nextId) {
        e.preventDefault();
        onSelectItem(navContext.nextId);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [d, navContext, onSelectItem]);

  const market = d ? MARKETS[d.market] : null;
  const unread = d ? ws.isUnread(d) : false;
  const distinctOwners = d ? Array.from(new Set(d.actions.map((a) => a.owner))) : [];
  const visibleActions = d
    ? ownerFilter === 'all'
      ? d.actions
      : d.actions.filter((a) => a.owner === ownerFilter)
    : [];
  const doneCount = d ? d.actions.filter((a) => ws.isActionDone(a.id)).length : 0;
  const noteValue = d ? ws.getNote(d.id) : '';

  return (
    <ModalShell
      open={Boolean(d)}
      onClose={onClose}
      labelledBy="drawer-title"
      initialFocusRef={closeRef}
      align="right"
    >
      {d && market && (
        <>
          {/* Header */}
          <header className="border-b border-slate-200 px-5 pb-4 pt-3.5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <Flag market={d.market} size="md" />
                <span>{market.name}</span>
                <span className="text-slate-300" aria-hidden="true">/</span>
                <span className="font-medium text-slate-600">{TYPES[d.instrumentType].label}</span>
              </div>

              <div className="flex items-center gap-1">
                {navContext && onSelectItem && navContext.total > 1 && (
                  <div className="mr-1 inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
                    <button
                      type="button"
                      disabled={!navContext.prevId}
                      onClick={() => navContext.prevId && onSelectItem(navContext.prevId)}
                      aria-label="Previous development (Left arrow)"
                      title="Previous development (←)"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="px-2 text-[11px] font-semibold text-slate-600 tabular" aria-live="polite">
                      {navContext.index + 1} / {navContext.total}
                    </span>
                    <button
                      type="button"
                      disabled={!navContext.nextId}
                      onClick={() => navContext.nextId && onSelectItem(navContext.nextId)}
                      aria-label="Next development (Right arrow)"
                      title="Next development (→)"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => (unread ? ws.markRead(d) : ws.markUnread(d.id))}
                  aria-pressed={unread}
                  title={unread ? 'Marked as unread (click to mark read)' : 'Mark as unread for follow-up'}
                  aria-label={unread ? 'Mark as read' : 'Mark as unread'}
                  className={cx(
                    'inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors',
                    unread
                      ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700',
                  )}
                >
                  {unread ? <BellDot className="h-5 w-5" /> : <MailOpen className="h-5 w-5" />}
                </button>

                <WatchButton watched={ws.isWatched(d.id)} onToggle={() => ws.toggleWatch(d.id)} size="md" />

                <button
                  type="button"
                  title={copied ? 'Link copied' : 'Copy shareable link'}
                  aria-label={copied ? 'Link copied to clipboard' : 'Copy link to this development'}
                  onClick={() =>
                    navigator.clipboard
                      ?.writeText(window.location.href)
                      .then(() => {
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1800);
                      })
                      .catch(() => {})
                  }
                  className={cx(
                    'inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors',
                    copied ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700',
                  )}
                >
                  {copied ? <Check className="h-5 w-5" /> : <Link2 className="h-5 w-5" />}
                </button>

                <button
                  ref={closeRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close panel"
                  title="Close (Esc)"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <h2 id="drawer-title" className="mt-2.5 text-lg font-bold leading-snug text-slate-900">
              {d.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{d.officialTitle}</p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <ImpactBadge impact={d.impact} />
              <StatusBadge status={d.status} />
              <Pill className={APPLICABILITY[d.applicability].badge} title={APPLICABILITY[d.applicability].description}>
                {APPLICABILITY[d.applicability].label}
              </Pill>
              {unread && <Pill className="bg-blue-50 text-blue-700 ring-blue-200">Marked unread</Pill>}
            </div>
          </header>

          {/* Body */}
          <div ref={bodyRef} className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/70 bg-slate-50/80 p-3.5 text-xs sm:grid-cols-4">
              <div>
                <dt className="font-medium text-slate-600">Regulator</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">{d.regulator}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-600">Published</dt>
                <dd className="mt-0.5 font-semibold text-slate-900 tabular">{formatDate(d.datePublished)}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-600">Effective</dt>
                <dd className="mt-0.5 font-semibold text-slate-900 tabular">{formatDate(d.effectiveDate)}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-600">Last updated</dt>
                <dd className="mt-0.5 font-semibold text-slate-900 tabular">{formatDate(d.lastUpdated)}</dd>
              </div>
            </dl>

            <div className="rounded-xl border border-blue-200/80 bg-blue-50/70 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-800">Latest development</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-800">{d.latestUpdate}</p>
            </div>

            <Section title="Summary">
              <p className="text-sm leading-relaxed text-slate-700">{d.summary}</p>
            </Section>

            <Section title="What it means for a buy-side firm">
              <p className="rounded-r-lg border-l-[3px] border-[#071d49] bg-slate-50/80 py-2 pl-3.5 pr-3 text-sm leading-relaxed text-slate-800">
                {d.buySideImpact}
              </p>
            </Section>

            <Section title="Key requirements & expectations">
              <ul className="space-y-2">
                {d.keyRequirements.map((r, i) => (
                  <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-slate-700">
                    <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </Section>

            <Section
              title="Recommended actions"
              badge={
                <span className="text-xs font-semibold text-slate-600 tabular" aria-live="polite">
                  {doneCount} of {d.actions.length} completed
                </span>
              }
            >
              {distinctOwners.length > 1 && (
                <div className="flex flex-wrap gap-1.5 pb-1" role="group" aria-label="Filter actions by owner">
                  <button
                    type="button"
                    aria-pressed={ownerFilter === 'all'}
                    onClick={() => setOwnerFilter('all')}
                    className={cx(
                      'min-h-[28px] rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors',
                      ownerFilter === 'all'
                        ? 'bg-[#071d49] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                    )}
                  >
                    All owners ({d.actions.length})
                  </button>
                  {distinctOwners.map((owner) => (
                    <button
                      key={owner}
                      type="button"
                      aria-pressed={ownerFilter === owner}
                      onClick={() => setOwnerFilter(owner)}
                      className={cx(
                        'min-h-[28px] rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors',
                        ownerFilter === owner
                          ? 'bg-[#071d49] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                      )}
                    >
                      {owner}
                    </button>
                  ))}
                </div>
              )}

              <ul className="space-y-2">
                {visibleActions.map((a) => {
                  const done = ws.isActionDone(a.id);
                  return (
                    <li key={a.id}>
                      <label
                        className={cx(
                          'flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm leading-relaxed transition-colors',
                          done
                            ? 'border-emerald-200 bg-emerald-50/50 text-slate-600'
                            : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50/80',
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => ws.toggleAction(a.id)}
                          className="mt-1 h-4 w-4 shrink-0 rounded accent-[#071d49]"
                        />
                        <span className="min-w-0 flex-1">
                          <span className={cx('block', done && 'line-through text-slate-500')}>{a.text}</span>
                          <span className="mt-1.5 inline-block">
                            <OwnerBadge owner={a.owner} />
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </Section>

            <Section
              title="Firm assessment note"
              badge={
                <span className="text-[11px] font-medium text-slate-500">
                  {noteValue.trim() ? 'Saved in browser · Optional in Briefing pack' : 'Stored locally in your browser'}
                </span>
              }
            >
              <textarea
                rows={2}
                value={noteValue}
                onChange={(e) => ws.setNote(d.id, e.target.value)}
                placeholder="Record internal posture, committee sign-off, or applicability notes for your firm…"
                aria-label="Firm assessment note"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-2xs placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </Section>

            <Section
              title="Timeline"
              badge={
                d.milestones.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const ics = milestonesToICS(
                        d.milestones.map((m) => ({ ...m, development: d })),
                        { calendarName: d.title, generatedDate: ws.today },
                      );
                      exportFile(`${d.id}-deadlines.ics`, ics, 'text/calendar;charset=utf-8');
                      setIcsExported(true);
                      setTimeout(() => setIcsExported(false), 1800);
                    }}
                    className="inline-flex min-h-[26px] items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    {icsExported ? (IS_PREVIEW ? 'Copied .ics' : 'Downloaded .ics') : 'Add to calendar (.ics)'}
                  </button>
                )
              }
            >
              <ol className="relative ml-1.5 space-y-3.5 border-l-2 border-slate-200 pl-4">
                {d.milestones.map((m, i) => {
                  const days = daysBetween(ws.today, m.date);
                  const past = days < 0;
                  return (
                    <li key={i} className="relative">
                      <span
                        aria-hidden
                        className={cx(
                          'absolute -left-[22px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white',
                          past ? 'bg-slate-400' : m.confirmed ? 'bg-blue-600' : 'border-2 border-blue-600 bg-white',
                        )}
                      />
                      <p className={cx('text-xs font-semibold tabular', past ? 'text-slate-500' : 'text-slate-900')}>
                        {formatDate(m.date)}
                        <span className="ml-1.5 font-normal text-slate-600">({relativeDays(days)})</span>
                        {!m.confirmed && <span className="ml-1.5 font-medium italic text-amber-800">· indicative</span>}
                      </p>
                      <p className={cx('mt-0.5 text-sm', past ? 'text-slate-600' : 'text-slate-800')}>{m.label}</p>
                    </li>
                  );
                })}
              </ol>
            </Section>

            <Section title="Themes">
              <div className="flex flex-wrap gap-1.5">
                {d.themes.map((t) => (
                  <ThemeChip key={t} theme={t} onClick={() => onTheme(t)} />
                ))}
              </div>
            </Section>

            <div
              className={cx(
                'flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed',
                d.confidence === 'low'
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : 'border-slate-200 bg-slate-50 text-slate-700',
              )}
            >
              {d.confidence === 'low' ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              ) : (
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              )}
              <p>
                <span className="font-semibold">{CONFIDENCE[d.confidence].label}.</span> {CONFIDENCE[d.confidence].description}{' '}
                This summary is for internal information only and is not legal advice.
              </p>
            </div>
          </div>

          {/* Footer */}
          <footer className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/50 px-5 py-3.5 sm:px-6">
            <a
              href={d.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 hover:underline"
            >
              Read primary source ({d.sourceLabel})
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </footer>
        </>
      )}
    </ModalShell>
  );
}
