import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarPlus,
  CheckSquare,
  Columns3,
  Download,
  FileText,
  Flame,
  Landmark,
  Newspaper,
  Search,
  Settings2,
  X,
} from 'lucide-react';
import type { Development, Filters, MarketId, SortKey, UseCaseId, ViewId } from '../types';
import { MARKETS, MARKET_ORDER } from '../data/markets';
import { USE_CASES } from '../data/useCases';
import { NEWS } from '../data/news';
import { formatDate } from '../lib/dates';
import { ModalShell } from './Modal';
import { Highlight } from './Highlight';
import { Flag } from './Flag';
import { ImpactBadge, cx } from './ui';

interface CommandItem {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  badge?: React.ReactNode;
  onSelect: () => void;
}

function matchesQuery(q: string, ...fields: (string | undefined)[]): boolean {
  if (!q) return true;
  const hay = fields.filter(Boolean).join(' ').toLowerCase();
  return q.split(/\s+/).every((term) => hay.includes(term));
}

export function CommandPalette({
  open,
  onClose,
  developments,
  onOpenDevelopment,
  onNavigate,
  onBrowse,
  onOpenMode,
  onOpenWorkflow,
  onEditFootprint,
  onExportDeadlinesICS,
  onExportCSV,
}: {
  open: boolean;
  onClose: () => void;
  developments: Development[];
  onOpenDevelopment: (id: string) => void;
  onNavigate: (v: ViewId) => void;
  onBrowse: (f: Partial<Filters>, sort?: SortKey) => void;
  onOpenMode: (mode: 'actions' | 'compare', f?: Partial<Filters>) => void;
  onOpenWorkflow: (id: UseCaseId) => void;
  onEditFootprint: () => void;
  onExportDeadlinesICS: () => void;
  onExportCSV: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  const q = query.trim().toLowerCase();

  const items = useMemo<CommandItem[]>(() => {
    const out: CommandItem[] = [];

    const run = (fn: () => void) => () => {
      onClose();
      fn();
    };

    // 1. Quick Actions
    const actions: { id: string; title: string; subtitle: string; keywords: string; icon: React.ReactNode; fn: () => void }[] = [
      {
        id: 'act-register',
        title: 'Open Compliance Action Register',
        subtitle: 'Track and export recommended actions by stakeholder owner',
        keywords: 'actions checklist owner compliance technology legal risk readiness todo',
        icon: <CheckSquare className="h-4 w-4 text-emerald-600" aria-hidden="true" />,
        fn: () => onOpenMode('actions'),
      },
      {
        id: 'act-compare',
        title: 'Compare Jurisdictions Side-by-Side',
        subtitle: 'Compare regulatory models, supervisors, and binding exposure across markets',
        keywords: 'compare matrix jurisdictions markets side by side benchmark',
        icon: <Columns3 className="h-4 w-4 text-blue-600" aria-hidden="true" />,
        fn: () => onOpenMode('compare'),
      },
      {
        id: 'act-high-unread',
        title: 'Triage Unread High-Impact Developments',
        subtitle: 'Filter library to unread high-impact instruments',
        keywords: 'high impact unread triage priority urgent',
        icon: <Flame className="h-4 w-4 text-rose-600" aria-hidden="true" />,
        fn: () => onBrowse({ impacts: ['high'], unreadOnly: true }, 'latest'),
      },
      {
        id: 'act-ics',
        title: 'Export Upcoming Deadlines to Calendar (.ics)',
        subtitle: 'Download RFC 5545 iCalendar file for Outlook, Google, or Apple Calendar',
        keywords: 'calendar ics deadlines milestones outlook export schedule',
        icon: <CalendarPlus className="h-4 w-4 text-amber-700" aria-hidden="true" />,
        fn: onExportDeadlinesICS,
      },
      {
        id: 'act-briefing',
        title: 'Build Committee Briefing Pack',
        subtitle: 'Generate a 30/90/180-day Markdown or PDF update',
        keywords: 'briefing pack committee board pdf markdown report',
        icon: <FileText className="h-4 w-4 text-indigo-600" aria-hidden="true" />,
        fn: () => onNavigate('briefing'),
      },
      {
        id: 'act-csv',
        title: 'Export Tracked Developments (CSV)',
        subtitle: 'Download spreadsheet register of tracked developments',
        keywords: 'csv excel spreadsheet download export register',
        icon: <Download className="h-4 w-4 text-slate-600" aria-hidden="true" />,
        fn: onExportCSV,
      },
      {
        id: 'act-footprint',
        title: 'Edit Firm Market Footprint',
        subtitle: 'Configure licensed and distribution jurisdictions',
        keywords: 'footprint markets settings scope jurisdictions',
        icon: <Settings2 className="h-4 w-4 text-slate-600" aria-hidden="true" />,
        fn: onEditFootprint,
      },
    ];

    for (const a of actions) {
      if (matchesQuery(q, a.title, a.subtitle, a.keywords)) {
        out.push({
          id: a.id,
          group: 'Quick actions',
          title: a.title,
          subtitle: a.subtitle,
          icon: a.icon,
          onSelect: run(a.fn),
        });
      }
    }

    // 2. Buy-Side AI Workflows
    for (const uc of USE_CASES) {
      if (matchesQuery(q, uc.title, uc.shortTitle, uc.tagline, uc.scrutinyLabel, ...uc.examples)) {
        out.push({
          id: `uc-${uc.id}`,
          group: 'Buy-side AI workflows',
          title: uc.title,
          subtitle: uc.tagline,
          icon: <BriefcaseBusiness className="h-4 w-4 text-blue-700" aria-hidden="true" />,
          onSelect: run(() => onOpenWorkflow(uc.id)),
        });
      }
    }

    // 3. Markets & Jurisdictions
    for (const mId of MARKET_ORDER) {
      const m = MARKETS[mId];
      if (matchesQuery(q, m.name, m.shortName, m.region, m.approach, ...m.keyRegulators)) {
        if (!q && out.filter((x) => x.group === 'Jurisdictions').length >= 5) continue;
        out.push({
          id: `mkt-${m.id}`,
          group: 'Jurisdictions',
          title: `${m.name} (${m.shortName})`,
          subtitle: `${m.approach} · ${m.keyRegulators.slice(0, 3).join(', ')}`,
          icon: <Flag market={m.id as MarketId} size="md" />,
          onSelect: run(() => onBrowse({ markets: [m.id] })),
        });
      }
    }

    // 4. Developments (shown when searching, or top 5 latest when empty)
    const matchedDevs = q
      ? developments
          .filter((d) =>
            matchesQuery(
              q,
              d.title,
              d.officialTitle,
              d.regulator,
              MARKETS[d.market].name,
              MARKETS[d.market].shortName,
              d.latestUpdate,
              d.summary,
              ...d.keyRequirements,
            ),
          )
          .slice(0, 12)
      : developments.slice(0, 5);

    for (const d of matchedDevs) {
      out.push({
        id: `dev-${d.id}`,
        group: q ? 'Matching developments' : 'Recent developments',
        title: d.title,
        subtitle: `${MARKETS[d.market].shortName} · ${d.regulator} · Updated ${formatDate(d.lastUpdated)}`,
        icon: <Landmark className="h-4 w-4 text-slate-600" aria-hidden="true" />,
        badge: <ImpactBadge impact={d.impact} />,
        onSelect: run(() => onOpenDevelopment(d.id)),
      });
    }

    // 5. AI News (when query is non-empty)
    if (q) {
      const matchedNews = NEWS.filter((n) => matchesQuery(q, n.title, n.publisher, n.category)).slice(0, 5);
      for (const n of matchedNews) {
        out.push({
          id: `news-${n.id}`,
          group: 'AI News headlines',
          title: n.title,
          subtitle: `${n.publisher} · ${formatDate(n.date)}`,
          icon: <Newspaper className="h-4 w-4 text-emerald-700" aria-hidden="true" />,
          badge: n.url ? <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" /> : undefined,
          onSelect: run(() => {
            if (n.url) window.open(n.url, '_blank', 'noopener,noreferrer');
            else onNavigate('news');
          }),
        });
      }
    }

    return out;
  }, [
    q,
    developments,
    onClose,
    onOpenDevelopment,
    onNavigate,
    onBrowse,
    onOpenMode,
    onOpenWorkflow,
    onEditFootprint,
    onExportDeadlinesICS,
    onExportCSV,
  ]);

  const safeIndex = items.length === 0 ? -1 : Math.min(activeIndex, items.length - 1);
  const activeItem = safeIndex >= 0 ? items[safeIndex] : null;

  useEffect(() => {
    if (activeItem) {
      itemRefs.current[activeItem.id]?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeItem]);

  const groups = useMemo(() => {
    const out: { name: string; entries: { item: CommandItem; index: number }[] }[] = [];
    items.forEach((item, index) => {
      const last = out.at(-1);
      if (last?.name === item.group) last.entries.push({ item, index });
      else out.push({ name: item.group, entries: [{ item, index }] });
    });
    return out;
  }, [items]);

  const onInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (items.length > 0) setActiveIndex((i) => (i + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length > 0) setActiveIndex((i) => (i - 1 + items.length) % items.length);
    } else if (e.key === 'Enter' && activeItem) {
      e.preventDefault();
      activeItem.onSelect();
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      labelledBy="cmdk-label"
      initialFocusRef={inputRef}
      align="top"
    >
      <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
        <Search className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        <label id="cmdk-label" htmlFor="cmdk-input" className="sr-only">
          Search regulations, jurisdictions, workflows, news, and quick actions
        </label>
        <input
          ref={inputRef}
          id="cmdk-input"
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls="cmdk-listbox"
          aria-activedescendant={activeItem ? `cmdk-opt-${activeItem.id}` : undefined}
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={onInputKeyDown}
          placeholder="Jump to regulation, regulator (ESMA, SEC, MAS…), workflow, or action…"
          className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveIndex(0);
              inputRef.current?.focus();
            }}
            aria-label="Clear search query"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
        >
          Esc
        </button>
      </div>

      <div id="cmdk-listbox" role="listbox" aria-label="Command results" className="flex-1 overflow-y-auto p-2">
        {groups.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm font-semibold text-slate-800">No matching regulations or commands</p>
            <p className="mt-1 text-xs text-slate-600">Try a regulator acronym (SFC, MAS, SEC), market, or AI theme.</p>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.name} className="mb-2 last:mb-0">
              <p className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {group.name}
              </p>
              <div className="space-y-0.5">
                {group.entries.map(({ item, index }) => {
                  const selected = index === safeIndex;
                  return (
                    <button
                      key={item.id}
                      ref={(el) => {
                        itemRefs.current[item.id] = el;
                      }}
                      id={`cmdk-opt-${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={item.onSelect}
                      className={cx(
                        'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors',
                        selected ? 'bg-blue-50/90 text-slate-900 ring-1 ring-inset ring-blue-200/80' : 'text-slate-800 hover:bg-slate-50',
                      )}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white shadow-2xs ring-1 ring-slate-200/80">
                        {item.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-slate-900 sm:text-[13px]">
                          <Highlight text={item.title} query={query} />
                        </span>
                        {item.subtitle && (
                          <span className="block truncate text-[11px] text-slate-600">
                            <Highlight text={item.subtitle} query={query} />
                          </span>
                        )}
                      </span>
                      {item.badge && <span className="shrink-0">{item.badge}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      <footer className="flex items-center justify-between border-t border-slate-200 bg-slate-50/80 px-4 py-2 text-[11px] text-slate-600">
        <div className="flex items-center gap-3">
          <span><strong className="font-semibold text-slate-800">↑↓</strong> Navigate</span>
          <span><strong className="font-semibold text-slate-800">↵</strong> Select</span>
          <span><strong className="font-semibold text-slate-800">Esc</strong> Dismiss</span>
        </div>
        <span className="hidden sm:inline">{items.length} result{items.length === 1 ? '' : 's'}</span>
      </footer>
    </ModalShell>
  );
}
