import { BriefcaseBusiness, FileText, Landmark, LayoutDashboard, Newspaper, Search, Settings2 } from 'lucide-react';
import type { ViewId } from '../types';
import { cx } from './ui';
import { BrandCompact, BrandHeader, ContentUpdated } from './Brand';

export const NAV: {
  id: ViewId;
  label: string;
  mobileLabel: string;
  xsLabel: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Overview', mobileLabel: 'Overview', xsLabel: 'Overview', icon: LayoutDashboard },
  { id: 'developments', label: 'Developments', mobileLabel: 'Developments', xsLabel: 'Rules', icon: Landmark },
  { id: 'use-cases', label: 'Industry & Use Cases', mobileLabel: 'Use Cases', xsLabel: 'Sectors', icon: BriefcaseBusiness },
  { id: 'news', label: 'AI News', mobileLabel: 'AI News', xsLabel: 'News', icon: Newspaper },
  { id: 'briefing', label: 'Briefing pack', mobileLabel: 'Briefing', xsLabel: 'Briefing', icon: FileText },
];

export function Sidebar({
  view,
  onNavigate,
  unreadCount,
  footprintLabel,
  onEditFootprint,
  onOpenCommandPalette,
}: {
  view: ViewId;
  onNavigate: (v: ViewId) => void;
  unreadCount: number;
  footprintLabel: string;
  onEditFootprint: () => void;
  onOpenCommandPalette: () => void;
}) {
  return (
    <aside className="no-print sticky top-0 hidden h-screen w-72 shrink-0 flex-col overflow-y-auto bg-[#071d49] px-4 py-5 lg:flex">
      <BrandHeader />

      <button
        type="button"
        onClick={onOpenCommandPalette}
        aria-keyshortcuts="Meta+K Control+K"
        className="mt-4 flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/14 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-300"
      >
        <span className="inline-flex items-center gap-2 truncate">
          <Search className="h-3.5 w-3.5 shrink-0 text-sky-300" aria-hidden="true" />
          <span>Quick jump & actions…</span>
        </span>
        <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-sky-100">
          ⌘K
        </kbd>
      </button>

      <nav className="mt-4 shrink-0 space-y-1" aria-label="Primary">
        {NAV.map(({ id, label, icon: Icon }) => {
          const active = view === id;
          const badge = id === 'developments' ? unreadCount : 0;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={active ? 'page' : undefined}
              className={cx(
                'flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-sky-300',
                active ? 'bg-white/14 font-semibold text-white shadow-2xs' : 'text-slate-200 hover:bg-white/8 hover:text-white',
              )}
            >
              <Icon className={cx('h-4 w-4 shrink-0', active ? 'text-sky-300' : 'text-slate-300')} aria-hidden="true" />
              <span className="flex-1 text-left">{label}</span>
              {badge > 0 && (
                <span
                  aria-label={`${badge} unread updates`}
                  className="rounded-full bg-sky-400/20 px-2 py-0.5 text-[11px] font-bold text-sky-100 ring-1 ring-inset ring-sky-300/30 tabular"
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto shrink-0 space-y-3 pt-6">
        <button
          type="button"
          onClick={onEditFootprint}
          className="w-full rounded-xl border border-white/15 bg-white/6 p-3.5 text-left transition-colors hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-sky-300"
        >
          <span className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-sky-200/90">
            My footprint
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="mt-1 block text-xs font-semibold text-white">{footprintLabel}</span>
        </button>
        <ContentUpdated tone="dark" className="px-1" />
      </div>
    </aside>
  );
}

export function MobileNav({
  view,
  onNavigate,
  unreadCount,
  footprintLabel,
  onEditFootprint,
  onOpenCommandPalette,
}: {
  view: ViewId;
  onNavigate: (v: ViewId) => void;
  unreadCount: number;
  footprintLabel: string;
  onEditFootprint: () => void;
  onOpenCommandPalette: () => void;
}) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-gradient-to-r from-[#0a2559] to-[#071d49] shadow-sm lg:hidden">
      <div className="flex items-center justify-between gap-1.5 px-3 py-2.5">
        <BrandCompact />
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Search regulations and actions"
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white transition-colors hover:bg-white/14 focus-visible:outline-2 focus-visible:outline-sky-300"
          >
            <Search className="h-4 w-4 text-sky-200" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onEditFootprint}
            aria-label={`Edit market footprint (currently ${footprintLabel})`}
            className="inline-flex min-h-[38px] max-w-[128px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/14 focus-visible:outline-2 focus-visible:outline-sky-300 sm:max-w-[180px]"
          >
            <Settings2 className="h-3.5 w-3.5 shrink-0 text-sky-300" aria-hidden="true" />
            <span className="truncate">{footprintLabel}</span>
          </button>
        </div>
      </div>
      <nav className="grid grid-cols-5 gap-1 px-2 pb-2" aria-label="Primary">
        {NAV.map(({ id, mobileLabel, xsLabel, icon: Icon }) => {
          const active = view === id;
          const badge = id === 'developments' ? unreadCount : 0;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={active ? 'page' : undefined}
              className={cx(
                'relative flex min-h-[42px] flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 py-1 text-[10.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-sky-300 sm:flex-row sm:gap-1.5 sm:px-2 sm:text-xs',
                active ? 'bg-white text-[#071d49] shadow-2xs' : 'text-slate-200 hover:bg-white/10 hover:text-white',
              )}
            >
              <span className="inline-flex items-center gap-0.5">
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {badge > 0 && (
                  <span
                    aria-label={`${badge} unread`}
                    className={cx(
                      'rounded-full px-1 text-[9.5px] font-bold leading-3.5 tabular sm:hidden',
                      active ? 'bg-[#071d49] text-white' : 'bg-sky-400/25 text-sky-100',
                    )}
                  >
                    {badge}
                  </span>
                )}
              </span>
              <span className="max-w-full truncate sm:hidden">{xsLabel}</span>
              <span className="hidden max-w-full truncate sm:inline">{mobileLabel}</span>
              {badge > 0 && (
                <span
                  aria-hidden="true"
                  className={cx(
                    'hidden rounded-full px-1.5 text-[10px] font-bold leading-4 tabular sm:inline-block',
                    active ? 'bg-[#071d49] text-white' : 'bg-sky-400/25 text-sky-100',
                  )}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
