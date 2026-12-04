import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import App from '../App';
import { WorkspaceProvider } from '../state/workspace';
import { MarketPostureCard } from '../components/MarketPostureCard';
import { News } from '../views/News';
import { Briefing } from '../views/Briefing';
import { UseCases } from '../views/UseCases';
import { DEVELOPMENTS, DEVELOPMENTS_BY_ID } from '../data';
import { USE_CASES, getUseCaseDevelopments } from '../data/useCases';
import { MARKETS, MARKET_ORDER } from '../data/markets';
import { APPLICABILITY, OWNERS, OWNER_BADGE, STATUSES, THEMES } from '../lib/taxonomy';
import { readStored, writeStored } from '../lib/storage';

describe('UX, semantic landmarks, and accessibility invariants', () => {
  it('renders skip link, main target, single h1, and mobile unread badge on initial render', () => {
    // Provide window stub for SSR render of App
    const prevWindow = globalThis.window;
    Object.assign(globalThis, {
      window: {
        location: { hash: '#/overview', href: 'http://localhost:3000/#/overview' },
        addEventListener: () => {},
        removeEventListener: () => {},
        localStorage: { getItem: () => null, setItem: () => {} },
      },
    });

    try {
      const html = renderToStaticMarkup(
        <WorkspaceProvider today="2026-11-06">
          <App />
        </WorkspaceProvider>,
      );

      // Skip-to-content link & main target
      expect(html).toContain('href="#main-content"');
      expect(html).toContain('id="main-content"');

      // Single <h1> per page (BrandHeader no longer emits a duplicate <h1>)
      const h1Matches = html.match(/<h1[\s>]/g) ?? [];
      expect(h1Matches).toHaveLength(1);

      // Mobile navigation renders unread count badge alongside desktop sidebar
      expect(html).toContain('aria-label="80 unread"');
      expect(html).toContain('aria-label="80 unread updates"');

      // Heatmap cells carry explicit accessible labels
      expect(html).toContain('EU · Governance &amp; accountability:');
    } finally {
      if (prevWindow === undefined) {
        // @ts-expect-error restore undefined window in node test env
        delete globalThis.window;
      } else {
        globalThis.window = prevWindow;
      }
    }
  });

  it('surfaces complete market posture intelligence for every tracked market', () => {
    for (const id of MARKET_ORDER) {
      const m = MARKETS[id];
      expect(m.approach.length).toBeGreaterThan(10);
      expect(m.posture.length).toBeGreaterThan(30);
      expect(m.keyRegulators.length).toBeGreaterThan(0);

      const html = renderToStaticMarkup(<MarketPostureCard marketId={id} />);
      expect(html).toContain(`${m.name} · Regulatory Posture`);
      expect(html).toContain(m.region);
      expect(html).toContain('aria-expanded="true"');
    }
  });

  it('implements roving tabindex and tabpanel association on AI News tabs', () => {
    const html = renderToStaticMarkup(
      <WorkspaceProvider today="2026-11-06">
        <News />
      </WorkspaceProvider>,
    );

    expect(html).toContain('role="tablist"');
    expect(html).toContain('id="news-tab-all"');
    expect(html).toContain('aria-controls="news-tabpanel"');
    expect(html).toContain('id="news-tabpanel" role="tabpanel" aria-labelledby="news-tab-all"');
    // Active tab has tabindex="0", inactive tabs have tabindex="-1"
    expect(html.match(/tabindex="0"/g)?.length).toBe(1);
    expect(html.match(/tabindex="-1"/g)?.length).toBe(3);
  });

  it('renders accessible table column headers in Briefing pack deadlines', () => {
    const html = renderToStaticMarkup(
      <WorkspaceProvider today="2026-11-06">
        <Briefing scoped={DEVELOPMENTS} footprintLabel="All markets" onEditFootprint={() => {}} />
      </WorkspaceProvider>,
    );

    expect(html).toContain('<th scope="col"');
    expect(html).toContain('>Date</th>');
    expect(html).toContain('>Market</th>');
    expect(html).toContain('>Milestone</th>');
  });

  it('defines WCAG-compliant badge tokens for all owners, statuses, themes, and applicability', () => {
    for (const owner of OWNERS) {
      expect(OWNER_BADGE[owner]).toBeTruthy();
      expect(OWNER_BADGE[owner]).not.toContain('text-slate-400');
    }
    for (const status of Object.values(STATUSES)) {
      expect(status.badge).not.toContain('text-slate-400');
      expect(status.badge).not.toContain('text-slate-500');
    }
    for (const app of Object.values(APPLICABILITY)) {
      expect(app.badge).not.toContain('text-slate-400');
      expect(app.badge).not.toContain('text-slate-500');
    }
    for (const theme of Object.values(THEMES)) {
      expect(theme.badge).not.toContain('text-slate-400');
    }
  });

  it('validates all 6 buy-side AI workflows, spotlight IDs, and WAI-ARIA tablist markup', () => {
    expect(USE_CASES).toHaveLength(6);
    for (const uc of USE_CASES) {
      expect(uc.examples.length).toBeGreaterThanOrEqual(3);
      expect(uc.redLines.length).toBeGreaterThanOrEqual(3);
      expect(uc.controls.length).toBeGreaterThanOrEqual(3);
      expect(uc.primaryThemes.length).toBeGreaterThan(0);
      expect(uc.spotlightIds.length).toBeGreaterThan(0);

      for (const id of uc.spotlightIds) {
        expect(DEVELOPMENTS_BY_ID[id], `missing spotlight development "${id}" in workflow "${uc.id}"`).toBeDefined();
      }
      for (const ctrl of uc.controls) {
        expect(OWNERS).toContain(ctrl.owner);
      }

      const matched = getUseCaseDevelopments(uc, DEVELOPMENTS);
      expect(matched.spotlight.length).toBe(uc.spotlightIds.length);
      expect(matched.all.length).toBeGreaterThanOrEqual(matched.spotlight.length);
    }

    const html = renderToStaticMarkup(
      <WorkspaceProvider today="2026-11-06">
        <UseCases
          all={DEVELOPMENTS}
          scoped={DEVELOPMENTS}
          selectedId="marketing_distribution"
          onSelectWorkflow={() => {}}
          onOpen={() => {}}
          onBrowse={() => {}}
        />
      </WorkspaceProvider>,
    );

    expect(html).toContain('Buy-Side AI Workflows &amp; Use Cases');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('id="uc-tab-marketing_distribution"');
    expect(html).toContain('id="uc-tabpanel" role="tabpanel" aria-labelledby="uc-tab-marketing_distribution"');
    expect(html).toContain('Supervisory red lines');
    expect(html).toContain('Expected buy-side control baseline');
    expect(html.match(/tabindex="0"/g)?.length).toBe(1);
    expect(html.match(/tabindex="-1"/g)?.length).toBe(5);
  });

  it('falls back safely when localStorage is unavailable or malformed', () => {
    expect(readStored('missing-key', ['fallback'])).toEqual(['fallback']);
    expect(() => writeStored('test-key', { ok: true })).not.toThrow();
  });
});
