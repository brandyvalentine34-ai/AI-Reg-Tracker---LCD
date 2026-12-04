import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Development } from '../types';
import { DEVELOPMENTS, DEVELOPMENTS_BY_ID } from '../data';
import { milestonesToICS } from '../lib/calendar';
import {
  EMPTY_FILTERS,
  collectMilestones,
  parseDevelopmentsState,
  serializeDevelopmentsState,
} from '../lib/filters';
import { actionsCSV, briefingMarkdown, developmentsCSV } from '../lib/export';
import { Highlight } from '../components/Highlight';
import { JurisdictionCompare } from '../components/JurisdictionCompare';
import { CommandPalette } from '../components/CommandPalette';
import { WorkspaceProvider } from '../state/workspace';

const noop = () => {};

describe('RFC 5545 calendar export', () => {
  const euAiAct = DEVELOPMENTS_BY_ID['eu-ai-act'];
  const entries = collectMilestones([euAiAct], '2026-11-06');
  const ics = milestonesToICS(entries, { calendarName: 'Test, Calendar; One', generatedDate: '2026-11-06' });

  it('produces a well-formed VCALENDAR with one VEVENT per milestone', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(entries.length);
    expect(ics.match(/END:VEVENT/g)?.length).toBe(entries.length);
    // CRLF line endings throughout
    expect(ics.split('\r\n').every((line) => !line.includes('\n'))).toBe(true);
  });

  it('uses all-day DATE values with exclusive DTEND and escapes text', () => {
    expect(ics).toContain('DTSTART;VALUE=DATE:20261202');
    expect(ics).toContain('DTEND;VALUE=DATE:20261203');
    expect(ics).toContain('X-WR-CALNAME:Test\\, Calendar\\; One');
    expect(ics).toContain('STATUS:CONFIRMED');
  });

  it('generates unique UIDs', () => {
    const uids = ics.match(/^UID:.*$/gm) ?? [];
    expect(new Set(uids).size).toBe(uids.length);
  });

  it('marks indicative milestones as TENTATIVE', () => {
    const indicative = DEVELOPMENTS.flatMap((d) => d.milestones.map((m) => ({ ...m, development: d }))).find(
      (m) => !m.confirmed,
    );
    if (!indicative) return;
    const out = milestonesToICS([indicative]);
    expect(out).toContain('STATUS:TENTATIVE');
    expect(out).toContain('(Indicative)');
  });
});

describe('URL-synced Developments state', () => {
  it('round-trips filters, sort, mode, owner, and status through the hash', () => {
    const state = {
      filters: {
        ...EMPTY_FILTERS,
        query: 'model risk',
        markets: ['eu', 'sg'] as Development['market'][],
        themes: ['genai'] as Development['themes'],
        impacts: ['high'] as Development['impact'][],
        unreadOnly: true,
      },
      sort: 'next_deadline' as const,
      mode: 'actions' as const,
      owner: 'Compliance' as const,
      actionStatus: 'pending' as const,
      item: 'eu-ai-act',
    };
    const params = serializeDevelopmentsState(state);
    const qs = new URLSearchParams(
      Object.entries(params).filter((e): e is [string, string] => Boolean(e[1])),
    );
    const parsed = parseDevelopmentsState(qs);
    expect(parsed.filters.query).toBe('model risk');
    expect(parsed.filters.markets).toEqual(['eu', 'sg']);
    expect(parsed.filters.themes).toEqual(['genai']);
    expect(parsed.filters.impacts).toEqual(['high']);
    expect(parsed.filters.unreadOnly).toBe(true);
    expect(parsed.sort).toBe('next_deadline');
    expect(parsed.mode).toBe('actions');
    expect(parsed.owner).toBe('Compliance');
    expect(parsed.actionStatus).toBe('pending');
    expect(qs.get('item')).toBe('eu-ai-act');
  });

  it('omits defaults and rejects unknown or malicious values', () => {
    const empty = serializeDevelopmentsState({ filters: EMPTY_FILTERS, sort: 'latest', mode: 'items' });
    expect(Object.values(empty).filter(Boolean)).toHaveLength(0);

    const parsed = parseDevelopmentsState(
      new URLSearchParams('markets=eu,mars,<script>&themes=nope&sort=evil&mode=hack&owner=CEO&status=x'),
    );
    expect(parsed.filters.markets).toEqual(['eu']);
    expect(parsed.filters.themes).toEqual([]);
    expect(parsed.sort).toBe('latest');
    expect(parsed.mode).toBe('items');
    expect(parsed.owner).toBe('all');
    expect(parsed.actionStatus).toBe('all');
  });
});

describe('Search highlighting', () => {
  it('wraps every matching term in <mark> without injecting HTML', () => {
    const html = renderToStaticMarkup(<p><Highlight text="SEC AI-washing enforcement" query="sec washing" /></p>);
    expect(html.match(/<mark/g)?.length).toBe(2);
    expect(html).toContain('>SEC</mark>');
    expect(html).toContain('>washing</mark>');
  });

  it('escapes regex metacharacters and user-supplied markup', () => {
    const html = renderToStaticMarkup(<p><Highlight text="Reg (EU) 2024/1689 <b>" query="(eu) <b>" /></p>);
    expect(html).toContain('<mark');
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;b&gt;');
  });

  it('returns plain text for empty queries', () => {
    expect(renderToStaticMarkup(<p><Highlight text="Plain" query="  " /></p>)).toBe('<p>Plain</p>');
  });
});

describe('Action register & annotated exports', () => {
  const d = DEVELOPMENTS_BY_ID['eu-ai-act'];

  it('exports a stakeholder action plan CSV with completion status', () => {
    const csv = actionsCSV(d.actions.map((action, i) => ({ action, development: d, done: i === 0 })));
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('Status,Owner,Recommended Action,Market,Development,Impact,Regulatory Status,Next Deadline,Source URL');
    expect(lines).toHaveLength(d.actions.length + 1);
    expect(lines[1].startsWith('Completed,Compliance,')).toBe(true);
    expect(lines[2].startsWith('Pending,')).toBe(true);
  });

  it('adds a firm-note column to developments CSV only when notes exist', () => {
    expect(developmentsCSV([d]).split('\r\n')[0]).not.toContain('Firm Assessment Note');
    const withNotes = developmentsCSV([d], { 'eu-ai-act': 'Deployer only, signed off by RiskCo' });
    expect(withNotes.split('\r\n')[0]).toContain('Firm Assessment Note');
    expect(withNotes).toContain('"Deployer only, signed off by RiskCo"');
  });

  it('includes notes and action readiness in briefing Markdown when enabled', () => {
    const opts = {
      title: 'Q4',
      today: '2026-11-06',
      upcoming: [],
      notes: { 'eu-ai-act': 'Board approved inventory' },
      completedActionIds: new Set([d.actions[0].id]),
    };
    const on = briefingMarkdown([d], { ...opts, includeWorkspaceNotes: true });
    expect(on).toContain('**Firm assessment note:** Board approved inventory');
    expect(on).toContain(`**Action readiness:** 1 of ${d.actions.length}`);
    const off = briefingMarkdown([d], { ...opts, includeWorkspaceNotes: false });
    expect(off).not.toContain('Firm assessment note');
  });
});

describe('Jurisdiction comparator & command palette', () => {
  it('renders 2–4 market columns with semantic table headers and locks the minimum', () => {
    const html = renderToStaticMarkup(
      <JurisdictionCompare
        all={DEVELOPMENTS}
        selectedMarkets={['eu', 'sg']}
        onChangeMarkets={noop}
        today="2026-11-06"
        onOpenDevelopment={noop}
        onDrillMarket={noop}
      />,
    );
    expect(html).toContain('European Union');
    expect(html).toContain('Singapore');
    expect(html.match(/<th scope="row"/g)?.length).toBe(6);
    // with only 2 selected, both active pills are disabled to keep the comparison valid
    expect(html.match(/aria-pressed="true"[^>]*disabled/g)?.length).toBe(2);
  });

  it('defaults to EU, UK, US and Singapore when nothing is selected', () => {
    const html = renderToStaticMarkup(
      <JurisdictionCompare
        all={DEVELOPMENTS}
        selectedMarkets={[]}
        onChangeMarkets={noop}
        today="2026-11-06"
        onOpenDevelopment={noop}
        onDrillMarket={noop}
      />,
    );
    expect(html).toContain('Comparing 4 markets');
    expect(html).toContain('United States');
    expect(html).toContain('United Kingdom');
  });

  it('exposes an accessible combobox + listbox when open', () => {
    const prev = globalThis.document;
    // ModalShell touches document.body only inside effects, so SSR render is safe.
    const html = renderToStaticMarkup(
      <WorkspaceProvider today="2026-11-06">
        <CommandPalette
          open
          onClose={noop}
          developments={DEVELOPMENTS}
          onOpenDevelopment={noop}
          onNavigate={noop}
          onBrowse={noop}
          onOpenMode={noop}
          onOpenWorkflow={noop}
          onEditFootprint={noop}
          onExportDeadlinesICS={noop}
          onExportCSV={noop}
        />
      </WorkspaceProvider>,
    );
    expect(prev).toBe(globalThis.document);
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-controls="cmdk-listbox"');
    expect(html).toContain('role="listbox"');
    expect(html).toContain('Open Compliance Action Register');
    expect(html).toContain('Compare Jurisdictions Side-by-Side');
    expect(html).toContain('aria-selected="true"');
  });
});
