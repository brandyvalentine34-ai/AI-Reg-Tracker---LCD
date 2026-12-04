import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import type { Filters, Owner, SortKey, Theme, UseCaseId, ViewId } from './types';
import { DEVELOPMENTS, DEVELOPMENTS_BY_ID } from './data';
import { MARKETS } from './data/markets';
import { USE_CASES, USE_CASES_BY_ID, getUseCaseDevelopments } from './data/useCases';
import { useWorkspace } from './state/workspace';
import { useHashRoute } from './state/router';
import {
  EMPTY_FILTERS,
  collectMilestones,
  matchesFilters,
  parseDevelopmentsState,
  serializeDevelopmentsState,
  sortDevelopments,
} from './lib/filters';
import { milestonesToICS } from './lib/calendar';
import { developmentsCSV, exportFile } from './lib/export';
import { APP_TITLE } from './components/Brand';
import { MobileNav, Sidebar } from './components/Sidebar';
import { DevelopmentDrawer, type DrawerNavContext } from './components/DevelopmentDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FootprintDialog } from './components/FootprintDialog';
import { Overview } from './views/Overview';
import { Developments, type DevelopmentsMode } from './views/Developments';

const CommandPalette = lazy(() => import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette })));
const UseCases = lazy(() => import('./views/UseCases').then((m) => ({ default: m.UseCases })));
const News = lazy(() => import('./views/News').then((m) => ({ default: m.News })));
const Briefing = lazy(() => import('./views/Briefing').then((m) => ({ default: m.Briefing })));

const VIEW_TITLES: Record<ViewId, string> = {
  overview: 'Overview',
  developments: 'Developments',
  'use-cases': 'Industry & Use Cases',
  news: 'AI News',
  briefing: 'Briefing Pack',
};

function ViewFallback() {
  return (
    <div className="space-y-4 py-2" role="status" aria-label="Loading view">
      <div className="h-7 w-56 animate-pulse rounded-lg bg-slate-200/80" />
      <div className="h-4 w-96 max-w-full animate-pulse rounded-md bg-slate-200/60" />
      <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-3">
        <div className="h-48 animate-pulse rounded-2xl bg-white shadow-2xs" />
        <div className="h-48 animate-pulse rounded-2xl bg-white shadow-2xs" />
        <div className="h-48 animate-pulse rounded-2xl bg-white shadow-2xs" />
      </div>
    </div>
  );
}

export default function App() {
  const ws = useWorkspace();
  const { route, navigate } = useHashRoute();
  const [footprintOpen, setFootprintOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  // Mount the palette chunk on first open only, then keep it mounted for instant re-open.
  const [paletteLoaded, setPaletteLoaded] = useState(false);
  useEffect(() => {
    if (paletteOpen) setPaletteLoaded(true);
  }, [paletteOpen]);

  const view = route.view;
  const itemId = route.params.get('item');
  const openItem = itemId ? DEVELOPMENTS_BY_ID[itemId] ?? null : null;

  const devRouteState = useMemo(() => parseDevelopmentsState(route.params), [route.params]);
  const { filters, sort, mode, owner: ownerFilter, actionStatus } = devRouteState;

  const rawWorkflow = route.params.get('workflow');
  const selectedWorkflow: UseCaseId =
    rawWorkflow && rawWorkflow in USE_CASES_BY_ID ? (rawWorkflow as UseCaseId) : USE_CASES[0].id;

  // Global Cmd+K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (openItem) {
      document.title = `${openItem.title} · ${APP_TITLE}`;
    } else if (view === 'use-cases') {
      document.title = `${USE_CASES_BY_ID[selectedWorkflow].shortTitle} · ${VIEW_TITLES[view]} · ${APP_TITLE}`;
    } else if (view === 'developments' && mode === 'actions') {
      document.title = `Action Register · ${APP_TITLE}`;
    } else if (view === 'developments' && mode === 'compare') {
      document.title = `Compare Jurisdictions · ${APP_TITLE}`;
    } else {
      document.title = `${VIEW_TITLES[view]} · ${APP_TITLE}`;
    }
  }, [view, openItem, selectedWorkflow, mode]);

  /** Developments in the user's market footprint – drives the overview and briefings. */
  const scoped = useMemo(() => DEVELOPMENTS.filter(ws.inFootprint), [ws.inFootprint]);

  const filterCtx = useMemo(
    () => ({ watchlist: ws.watchlist, isUnread: ws.isUnread }),
    [ws.watchlist, ws.isUnread],
  );

  const filteredResults = useMemo(
    () => sortDevelopments(DEVELOPMENTS.filter((d) => matchesFilters(d, filters, filterCtx)), sort, ws.today),
    [filters, filterCtx, sort, ws.today],
  );

  const updateDevRoute = useCallback(
    (
      patch: Partial<{
        filters: Filters;
        sort: SortKey;
        mode: DevelopmentsMode;
        owner: Owner | 'all';
        actionStatus: 'all' | 'pending' | 'done';
        item?: string;
      }>,
      opts?: { replace?: boolean },
    ) => {
      const next = serializeDevelopmentsState({
        filters: patch.filters ?? filters,
        sort: patch.sort ?? sort,
        mode: patch.mode ?? mode,
        owner: patch.owner ?? ownerFilter,
        actionStatus: patch.actionStatus ?? actionStatus,
        item: 'item' in patch ? patch.item : itemId ?? undefined,
      });
      navigate('developments', next, opts);
    },
    [filters, sort, mode, ownerFilter, actionStatus, itemId, navigate],
  );

  const setFilters = useCallback(
    (next: Filters | ((prev: Filters) => Filters), opts?: { replace?: boolean }) => {
      const resolved = typeof next === 'function' ? next(filters) : next;
      updateDevRoute({ filters: resolved }, opts);
    },
    [filters, updateDevRoute],
  );

  const setSort = useCallback((s: SortKey) => updateDevRoute({ sort: s }), [updateDevRoute]);
  const setMode = useCallback((m: DevelopmentsMode) => updateDevRoute({ mode: m }), [updateDevRoute]);
  const setOwnerFilter = useCallback((o: Owner | 'all') => updateDevRoute({ owner: o }), [updateDevRoute]);
  const setActionStatus = useCallback(
    (s: 'all' | 'pending' | 'done') => updateDevRoute({ actionStatus: s }),
    [updateDevRoute],
  );

  const drawerNavContext = useMemo<DrawerNavContext | null>(() => {
    if (!openItem) return null;
    const list =
      view === 'developments'
        ? filteredResults
        : view === 'use-cases'
          ? getUseCaseDevelopments(USE_CASES_BY_ID[selectedWorkflow], scoped).all
          : sortDevelopments(scoped, 'latest', ws.today);
    const index = list.findIndex((d) => d.id === openItem.id);
    if (index === -1) return null;
    return {
      index,
      total: list.length,
      prevId: list[index - 1]?.id ?? null,
      nextId: list[index + 1]?.id ?? null,
    };
  }, [openItem, view, filteredResults, selectedWorkflow, scoped, ws.today]);

  const go = useCallback((v: ViewId) => navigate(v), [navigate]);
  const openWorkflow = useCallback((id: UseCaseId) => navigate('use-cases', { workflow: id }), [navigate]);

  const onOpen = useCallback(
    (id: string) => {
      if (view === 'developments') {
        updateDevRoute({ item: id });
      } else if (view === 'use-cases') {
        navigate('use-cases', { workflow: selectedWorkflow, item: id });
      } else {
        navigate(view, { item: id });
      }
    },
    [view, updateDevRoute, navigate, selectedWorkflow],
  );

  const closeItem = useCallback(() => {
    if (view === 'developments') {
      updateDevRoute({ item: undefined });
    } else if (view === 'use-cases') {
      navigate('use-cases', { workflow: selectedWorkflow });
    } else {
      navigate(view);
    }
  }, [view, updateDevRoute, navigate, selectedWorkflow]);

  const browse = useCallback(
    (f: Partial<Filters>, sortBy?: SortKey) => {
      const params = serializeDevelopmentsState({
        filters: { ...EMPTY_FILTERS, ...f },
        sort: sortBy ?? 'latest',
        mode: 'items',
      });
      navigate('developments', params);
    },
    [navigate],
  );

  const openDevMode = useCallback(
    (targetMode: 'actions' | 'compare', f?: Partial<Filters>) => {
      const params = serializeDevelopmentsState({
        filters: f ? { ...EMPTY_FILTERS, ...f } : filters,
        sort,
        mode: targetMode,
      });
      navigate('developments', params);
    },
    [filters, sort, navigate],
  );

  const browseTheme = useCallback((t: Theme) => browse({ themes: [t] }), [browse]);

  const unreadCount = scoped.filter(ws.isUnread).length;

  const selectable = ws.footprint.filter((m) => m !== 'global');
  const footprintLabel =
    selectable.length >= Object.keys(MARKETS).length - 1
      ? 'All markets'
      : selectable.map((m) => MARKETS[m].shortName).join(', ');

  const sortedAll = useMemo(() => sortDevelopments(DEVELOPMENTS, 'latest', ws.today), [ws.today]);

  const handleExportDeadlinesICS = useCallback(() => {
    const upcoming = collectMilestones(scoped, ws.today);
    const ics = milestonesToICS(upcoming, {
      calendarName: 'AI Regulatory Deadlines',
      generatedDate: ws.today,
    });
    exportFile(`ai-regulatory-deadlines-${ws.today}.ics`, ics, 'text/calendar;charset=utf-8');
  }, [scoped, ws.today]);

  const handleExportCSV = useCallback(() => {
    exportFile(
      `ai-reg-developments-${ws.today}.csv`,
      developmentsCSV(scoped, ws.notes),
      'text/csv;charset=utf-8',
    );
  }, [scoped, ws.today, ws.notes]);

  return (
    <div className="flex min-h-screen">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Sidebar
        view={view}
        onNavigate={go}
        unreadCount={unreadCount}
        footprintLabel={footprintLabel}
        onEditFootprint={() => setFootprintOpen(true)}
        onOpenCommandPalette={() => setPaletteOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <MobileNav
          view={view}
          onNavigate={go}
          unreadCount={unreadCount}
          footprintLabel={footprintLabel}
          onEditFootprint={() => setFootprintOpen(true)}
          onOpenCommandPalette={() => setPaletteOpen(true)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="animate-view-enter mx-auto w-full max-w-7xl flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8"
          key={view}
        >
          <ErrorBoundary onReset={() => navigate('overview')}>
            {view === 'overview' && (
              <Overview
                scoped={scoped}
                onOpen={onOpen}
                onNavigate={go}
                onOpenWorkflow={openWorkflow}
                onBrowse={browse}
              />
            )}
            {view === 'developments' && (
              <Developments
                all={DEVELOPMENTS}
                results={filteredResults}
                filters={filters}
                setFilters={setFilters}
                sort={sort}
                setSort={setSort}
                mode={mode}
                setMode={setMode}
                ownerFilter={ownerFilter}
                setOwnerFilter={setOwnerFilter}
                actionStatus={actionStatus}
                setActionStatus={setActionStatus}
                onOpen={onOpen}
              />
            )}
            {view === 'use-cases' && (
              <Suspense fallback={<ViewFallback />}>
                <UseCases
                  all={DEVELOPMENTS}
                  scoped={scoped}
                  selectedId={selectedWorkflow}
                  onSelectWorkflow={openWorkflow}
                  onOpen={onOpen}
                  onBrowse={browse}
                />
              </Suspense>
            )}
            {view === 'news' && (
              <Suspense fallback={<ViewFallback />}>
                <News />
              </Suspense>
            )}
            {view === 'briefing' && (
              <Suspense fallback={<ViewFallback />}>
                <Briefing
                  scoped={scoped}
                  footprintLabel={footprintLabel}
                  onEditFootprint={() => setFootprintOpen(true)}
                />
              </Suspense>
            )}
          </ErrorBoundary>
        </main>

        <footer className="no-print border-t border-slate-200 px-4 py-5 text-center text-xs text-slate-600 sm:px-6 lg:px-8">
          For internal information purposes only. Please refer and verify against primary source.
        </footer>
      </div>

      <DevelopmentDrawer
        development={openItem}
        onClose={closeItem}
        onTheme={(t) => browseTheme(t)}
        onSelectItem={onOpen}
        navContext={drawerNavContext}
      />
      <FootprintDialog open={footprintOpen} onClose={() => setFootprintOpen(false)} />
      {paletteLoaded && (
      <Suspense fallback={null}>
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        developments={sortedAll}
        onOpenDevelopment={onOpen}
        onNavigate={go}
        onBrowse={browse}
        onOpenMode={openDevMode}
        onOpenWorkflow={openWorkflow}
        onEditFootprint={() => setFootprintOpen(true)}
        onExportDeadlinesICS={handleExportDeadlinesICS}
        onExportCSV={handleExportCSV}
      />
      </Suspense>
      )}
    </div>
  );
}
