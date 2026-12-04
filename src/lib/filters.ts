import type {
  Applicability,
  Development,
  Filters,
  Impact,
  InstrumentType,
  MarketId,
  Milestone,
  Owner,
  SortKey,
  Status,
  Theme,
} from '../types';
import { APPLICABILITY, IMPACTS, OWNERS, STATUSES, THEMES, TYPES } from './taxonomy';
import { MARKETS, MARKET_ORDER } from '../data/markets';

export const EMPTY_FILTERS: Filters = {
  query: '',
  markets: [],
  themes: [],
  statuses: [],
  impacts: [],
  applicability: [],
  types: [],
  watchedOnly: false,
  unreadOnly: false,
};

export interface FilterContext {
  watchlist: string[];
  isUnread: (d: Development) => boolean;
}

const haystackCache = new WeakMap<Development, string>();

function haystack(d: Development): string {
  let cached = haystackCache.get(d);
  if (cached === undefined) {
    cached = [
      d.title,
      d.officialTitle,
      d.regulator,
      d.summary,
      d.buySideImpact,
      d.latestUpdate,
      ...d.keyRequirements,
    ]
      .join(' ')
      .toLowerCase();
    haystackCache.set(d, cached);
  }
  return cached;
}

export function matchesFilters(d: Development, f: Filters, ctx: FilterContext): boolean {
  if (f.markets.length && !f.markets.includes(d.market)) return false;
  if (f.themes.length && !d.themes.some((t) => f.themes.includes(t))) return false;
  if (f.statuses.length && !f.statuses.includes(d.status)) return false;
  if (f.impacts.length && !f.impacts.includes(d.impact)) return false;
  if (f.applicability.length && !f.applicability.includes(d.applicability)) return false;
  if (f.types.length && !f.types.includes(d.instrumentType)) return false;
  if (f.watchedOnly && !ctx.watchlist.includes(d.id)) return false;
  if (f.unreadOnly && !ctx.isUnread(d)) return false;
  const q = f.query.trim().toLowerCase();
  if (q) {
    const text = haystack(d);
    if (!q.split(/\s+/).every((term) => text.includes(term))) return false;
  }
  return true;
}

export function activeFilterCount(f: Filters): number {
  return (
    f.markets.length +
    f.themes.length +
    f.statuses.length +
    f.impacts.length +
    f.applicability.length +
    f.types.length +
    (f.watchedOnly ? 1 : 0) +
    (f.unreadOnly ? 1 : 0) +
    (f.query.trim() ? 1 : 0)
  );
}

/** Next milestone on or after `today`, if any. */
export function nextMilestone(d: Development, today: string): Milestone | undefined {
  return d.milestones.find((m) => m.date >= today);
}

export function sortDevelopments(list: Development[], key: SortKey, today: string): Development[] {
  const out = [...list];
  const byLatest = (a: Development, b: Development) => b.lastUpdated.localeCompare(a.lastUpdated);
  switch (key) {
    case 'latest':
      return out.sort(byLatest);
    case 'impact':
      return out.sort((a, b) => IMPACTS[b.impact].rank - IMPACTS[a.impact].rank || byLatest(a, b));
    case 'next_deadline':
      return out.sort((a, b) => {
        const na = nextMilestone(a, today)?.date ?? '9999-12-31';
        const nb = nextMilestone(b, today)?.date ?? '9999-12-31';
        return na.localeCompare(nb) || byLatest(a, b);
      });
    case 'market':
      return out.sort(
        (a, b) => MARKET_ORDER.indexOf(a.market) - MARKET_ORDER.indexOf(b.market) || byLatest(a, b),
      );
  }
}

export interface MilestoneEntry extends Milestone {
  development: Development;
}

/** Flatten milestones across developments, sorted by date. */
export function collectMilestones(list: Development[], from?: string, to?: string): MilestoneEntry[] {
  return list
    .flatMap((d) => d.milestones.map((m) => ({ ...m, development: d })))
    .filter((m) => (!from || m.date >= from) && (!to || m.date <= to))
    .sort((a, b) => a.date.localeCompare(b.date) || IMPACTS[b.development.impact].rank - IMPACTS[a.development.impact].rank);
}

const VALID_SORTS: SortKey[] = ['latest', 'impact', 'next_deadline', 'market'];

function parseEnumList<T extends string>(raw: string | null, valid: Record<string, unknown>): T[] {
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((s) => s.trim())
        .filter((s): s is T => Boolean(s) && s in valid),
    ),
  );
}

export interface DevelopmentsRouteState {
  filters: Filters;
  sort: SortKey;
  mode: 'items' | 'actions' | 'compare';
  owner: Owner | 'all';
  actionStatus: 'all' | 'pending' | 'done';
}

export function serializeDevelopmentsState(
  state: Partial<DevelopmentsRouteState> & { item?: string },
): Record<string, string | undefined> {
  const f = state.filters ?? EMPTY_FILTERS;
  return {
    q: f.query.trim() || undefined,
    markets: f.markets.length ? f.markets.join(',') : undefined,
    themes: f.themes.length ? f.themes.join(',') : undefined,
    statuses: f.statuses.length ? f.statuses.join(',') : undefined,
    impacts: f.impacts.length ? f.impacts.join(',') : undefined,
    applicability: f.applicability.length ? f.applicability.join(',') : undefined,
    types: f.types.length ? f.types.join(',') : undefined,
    watched: f.watchedOnly ? '1' : undefined,
    unread: f.unreadOnly ? '1' : undefined,
    sort: state.sort && state.sort !== 'latest' ? state.sort : undefined,
    mode: state.mode && state.mode !== 'items' ? state.mode : undefined,
    owner: state.owner && state.owner !== 'all' ? state.owner : undefined,
    status: state.actionStatus && state.actionStatus !== 'all' ? state.actionStatus : undefined,
    item: state.item || undefined,
  };
}

export function parseDevelopmentsState(params: URLSearchParams): DevelopmentsRouteState {
  const sortParam = params.get('sort');
  const sort: SortKey = VALID_SORTS.includes(sortParam as SortKey) ? (sortParam as SortKey) : 'latest';

  const modeParam = params.get('mode');
  const mode: 'items' | 'actions' | 'compare' =
    modeParam === 'actions' || modeParam === 'compare' ? modeParam : 'items';

  const ownerParam = params.get('owner');
  const owner: Owner | 'all' = OWNERS.includes(ownerParam as Owner) ? (ownerParam as Owner) : 'all';

  const statusParam = params.get('status');
  const actionStatus: 'all' | 'pending' | 'done' =
    statusParam === 'pending' || statusParam === 'done' ? statusParam : 'all';

  return {
    filters: {
      query: params.get('q') ?? '',
      markets: parseEnumList<MarketId>(params.get('markets'), MARKETS),
      themes: parseEnumList<Theme>(params.get('themes'), THEMES),
      statuses: parseEnumList<Status>(params.get('statuses'), STATUSES),
      impacts: parseEnumList<Impact>(params.get('impacts'), IMPACTS),
      applicability: parseEnumList<Applicability>(params.get('applicability'), APPLICABILITY),
      types: parseEnumList<InstrumentType>(params.get('types'), TYPES),
      watchedOnly: params.get('watched') === '1',
      unreadOnly: params.get('unread') === '1',
    },
    sort,
    mode,
    owner,
    actionStatus,
  };
}
