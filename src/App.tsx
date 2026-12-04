import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import type { Filters, SortKey, Theme, UseCaseId, ViewId } from './types';
import { DEVELOPMENTS, DEVELOPMENTS_BY_ID } from './data';
import { MARKETS } from './data/markets';
import { USE_CASES, USE_CASES_BY_ID, getUseCaseDevelopments } from './data/useCases';
import { useWorkspace } from './state/workspace';
import { useHashRoute } from './state/router';
import { EMPTY_FILTERS, matchesFilters, sortDevelopments } from './lib/filters';
import { APP_TITLE } from './components/Brand';
import { MobileNav, Sidebar } from './components/Sidebar';
import { DevelopmentDrawer, type DrawerNavContext } from './components/DevelopmentDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FootprintDialog } from './components/FootprintDialog';
import { Overview } from './views/Overview';
import { Developments } from './views/Developments';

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
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortKey>('latest');
  const [footprintOpen, setFootprintOpen] = useState(false);

  const view = route.view;
  const itemId = route.params.get('item');
  const openItem = itemId ? DEVELOPMENTS_BY_ID[itemId] ?? null : null;

  const rawWorkflow = route.params.get('workflow');
  const selectedWorkflow: UseCaseId =
    rawWorkflow && rawWorkflow in USE_CASES_BY_ID ? (rawWorkflow as UseCaseId) : USE_CASES[0].id;

  useEffect(() => {
    if (openItem) {
      document.title = `${openItem.title} · ${APP_TITLE}`;
    } else if (view === 'use-cases') {
      document.title = `${USE_CASES_BY_ID[selectedWorkflow].shortTitle} · ${VIEW_TITLES[view]} · ${APP_TITLE}`;
    } else {
      document.title = `${VIEW_TITLES[view]} · ${APP_TITLE}`;
    }
  }, [view, openItem, selectedWorkflow]);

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
  const openWorkflow = useCallback(
    (id: UseCaseId) => navigate('use-cases', { workflow: id }),
    [navigate],
  );
  const onOpen = useCallback(
    (id: string) => {
      const preserved: Record<string, string | undefined> =
        view === 'use-cases' ? { workflow: selectedWorkflow, item: id } : { item: id };
      navigate(view, preserved);
    },
    [navigate, view, selectedWorkflow],
  );
  const closeItem = useCallback(() => {
    const preserved: Record<string, string | undefined> | undefined =
      view === 'use-cases' ? { workflow: selectedWorkflow } : undefined;
    navigate(view, preserved);
  }, [navigate, view, selectedWorkflow]);

  const browse = useCallback(
    (f: Partial<Filters>, sortBy?: SortKey) => {
      setFilters({ ...EMPTY_FILTERS, ...f });
      if (sortBy) setSort(sortBy);
      navigate('developments');
    },
    [navigate],
  );
  const browseTheme = useCallback((t: Theme) => browse({ themes: [t] }), [browse]);

  const unreadCount = scoped.filter(ws.isUnread).length;

  const selectable = ws.footprint.filter((m) => m !== 'global');
  const footprintLabel =
    selectable.length >= Object.keys(MARKETS).length - 1
      ? 'All markets'
      : selectable.map((m) => MARKETS[m].shortName).join(', ');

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
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <MobileNav
          view={view}
          onNavigate={go}
          unreadCount={unreadCount}
          footprintLabel={footprintLabel}
          onEditFootprint={() => setFootprintOpen(true)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="animate-view-enter mx-auto w-full max-w-7xl flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8"
          key={view}
        >
          <ErrorBoundary onReset={() => setFilters(EMPTY_FILTERS)}>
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
    </div>
  );
}
