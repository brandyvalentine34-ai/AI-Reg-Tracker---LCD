import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import type { Development, MarketId } from '../types';
import { usePersistentState } from '../lib/storage';
import { MARKETS, MARKET_ORDER } from '../data/markets';
import { DEVELOPMENTS, DEVELOPMENTS_BY_ID } from '../data';
import { todayISO } from '../lib/dates';

const VALID_ACTION_IDS = new Set(DEVELOPMENTS.flatMap((d) => d.actions.map((a) => a.id)));

interface Workspace {
  today: string;
  /** Markets the firm operates or distributes in. Global items are always in scope. */
  footprint: MarketId[];
  /** True when the user has scoped their footprint to fewer than all 9 national/regional markets. */
  isCustomFootprint: boolean;
  setFootprint: (m: MarketId[]) => void;
  inFootprint: (d: Development) => boolean;

  watchlist: string[];
  isWatched: (id: string) => boolean;
  toggleWatch: (id: string) => void;

  isUnread: (d: Development) => boolean;
  markRead: (d: Development) => void;
  markUnread: (id: string) => void;
  /** Marks every development in `list` as read and returns a restore callback for Undo. */
  markAllRead: (list: Development[]) => () => void;

  completedActions: string[];
  isActionDone: (actionId: string) => boolean;
  toggleAction: (actionId: string) => void;

  notes: Record<string, string>;
  getNote: (developmentId: string) => string;
  setNote: (developmentId: string, text: string) => void;

  resetWorkspace: () => void;
}

const WorkspaceContext = createContext<Workspace | null>(null);

const DEFAULT_FOOTPRINT: MarketId[] = MARKET_ORDER;
const EMPTY_LIST: string[] = [];
const EMPTY_MAP: Record<string, string> = {};

export function WorkspaceProvider({ children, today = todayISO() }: { children: ReactNode; today?: string }) {
  const [storedFootprint, setFootprint, resetFootprint] = usePersistentState<MarketId[]>('footprint', DEFAULT_FOOTPRINT);
  const [storedWatchlist, setWatchlist, resetWatchlist] = usePersistentState<string[]>('watchlist', EMPTY_LIST);
  // Maps development id -> the lastUpdated value the user has seen.
  const [readMap, setReadMap, resetRead] = usePersistentState<Record<string, string>>('read', EMPTY_MAP);
  // Tracks completed action item IDs (e.g. "eu-ai-act-a1").
  const [storedActions, setStoredActions, resetActions] = usePersistentState<string[]>('actions', EMPTY_LIST);
  // Maps development id -> firm-specific compliance assessment note.
  const [storedNotes, setStoredNotes, resetNotes] = usePersistentState<Record<string, string>>('notes', EMPTY_MAP);

  // Saved state can reference markets, developments, or action IDs removed from the dataset.
  const footprint = useMemo(() => {
    const valid = storedFootprint.filter((m) => m in MARKETS);
    return valid.some((m) => m !== 'global') ? valid : DEFAULT_FOOTPRINT;
  }, [storedFootprint]);

  const isCustomFootprint = useMemo(
    () => footprint.filter((m) => m !== 'global').length < MARKET_ORDER.length - 1,
    [footprint],
  );

  const watchlist = useMemo(() => storedWatchlist.filter((id) => id in DEVELOPMENTS_BY_ID), [storedWatchlist]);
  const completedActions = useMemo(() => storedActions.filter((id) => VALID_ACTION_IDS.has(id)), [storedActions]);
  const notes = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(storedNotes).filter(([id, val]) => id in DEVELOPMENTS_BY_ID && typeof val === 'string' && val.trim().length > 0),
      ),
    [storedNotes],
  );

  const toggleWatch = useCallback(
    (id: string) => setWatchlist((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id])),
    [setWatchlist],
  );

  const isUnread = useCallback((d: Development) => readMap[d.id] !== d.lastUpdated, [readMap]);

  const markRead = useCallback(
    (d: Development) => setReadMap((m) => (m[d.id] === d.lastUpdated ? m : { ...m, [d.id]: d.lastUpdated })),
    [setReadMap],
  );

  const markUnread = useCallback(
    (id: string) =>
      setReadMap((m) => {
        if (!(id in m)) return m;
        const next = { ...m };
        delete next[id];
        return next;
      }),
    [setReadMap],
  );

  const markAllRead = useCallback(
    (list: Development[]) => {
      let snapshot: Record<string, string> | null = null;
      setReadMap((m) => {
        snapshot = m;
        return { ...m, ...Object.fromEntries(list.map((d) => [d.id, d.lastUpdated])) };
      });
      return () => {
        if (snapshot !== null) setReadMap(snapshot);
      };
    },
    [setReadMap],
  );

  const toggleAction = useCallback(
    (actionId: string) =>
      setStoredActions((prev) =>
        prev.includes(actionId) ? prev.filter((id) => id !== actionId) : [...prev, actionId],
      ),
    [setStoredActions],
  );

  const getNote = useCallback((id: string) => storedNotes[id] ?? '', [storedNotes]);

  const setNote = useCallback(
    (id: string, text: string) =>
      setStoredNotes((prev) => {
        if (!text.trim()) {
          if (!(id in prev)) return prev;
          const next = { ...prev };
          delete next[id];
          return next;
        }
        return { ...prev, [id]: text };
      }),
    [setStoredNotes],
  );

  const value = useMemo<Workspace>(
    () => ({
      today,
      footprint,
      isCustomFootprint,
      setFootprint,
      inFootprint: (d) => d.market === 'global' || footprint.includes(d.market),
      watchlist,
      isWatched: (id) => watchlist.includes(id),
      toggleWatch,
      isUnread,
      markRead,
      markUnread,
      markAllRead,
      completedActions,
      isActionDone: (actionId) => completedActions.includes(actionId),
      toggleAction,
      notes,
      getNote,
      setNote,
      resetWorkspace: () => {
        resetFootprint();
        resetWatchlist();
        resetRead();
        resetActions();
        resetNotes();
      },
    }),
    [
      today,
      footprint,
      isCustomFootprint,
      setFootprint,
      watchlist,
      toggleWatch,
      isUnread,
      markRead,
      markUnread,
      markAllRead,
      completedActions,
      toggleAction,
      notes,
      getNote,
      setNote,
      resetFootprint,
      resetWatchlist,
      resetRead,
      resetActions,
      resetNotes,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): Workspace {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside <WorkspaceProvider>');
  return ctx;
}
