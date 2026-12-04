# Global AI Regulatory Development Tracker

A regulatory-intelligence workspace for **buy-side asset managers** (UCITS/AIF managers, RIAs, licensed fund managers) to track the latest AI regulatory developments across key markets, understand what they mean for the firm, and follow wider AI news. It is a reference and information tool.

Developed by LCD Compliance for internal information purposes only. Please refer and verify against primary source.

## What it does

| View | Purpose |
| --- | --- |
| **Overview** | KPIs (tracked, high impact, unread, deadlines ≤ 90 days, recent AI news), latest developments, upcoming deadlines with `.ics` calendar export, a multi-quarter compliance horizon wave, buy-side AI workflow cards, a market × theme exposure heatmap, and your watchlist. |
| **Developments** | Faceted library of every tracked law, rule, guidance, consultation and enforcement action with URL-synced shareable filters, search term highlighting (`/`), jurisdiction regulatory posture briefs, a **Stakeholder Action Register** (filterable by functional owner with readiness progress & CSV export), and a **Side-by-Side Jurisdiction Comparator** (2–4 markets). |
| **Industry & Use Cases** | Practical buy-side AI workflow guide (*Research & Alpha*, *Algo Trading*, *Marketing & AI-Washing*, *GenAI Copilots*, *Vendor & Cloud AI*, *HR, KYC & Ops*) pairing supervisory red lines and stakeholder controls with applicable tracked rules (`#/use-cases`). |
| **Detail panel** | Latest development, summary, *what it means for a buy-side firm*, key requirements, interactive recommended-action checklist (filterable by owner), locally persisted **Firm assessment notes**, sequential `←`/`→` triage, timeline with `.ics` export, themes, source link and verification confidence (`#/developments?item=eu-ai-act`). |
| **AI News** | Headlines in three sections (Legal & litigation, Business, Technology) with date, outlet and a link to the original public reporting, from publicly available, credible news outlets. Filter by section, market footprint, or search (`/`). |
| **Briefing pack** | Generates a committee-ready briefing of developments updated in the last 30 days, 90 days, 6 months or 12 months (key messages, deadlines, developments, optional firm assessment notes & action readiness). Copy as Markdown, download `.md`, export deadlines `.ics`, or print to PDF. |

**Quick jump (`⌘K` / `Ctrl+K`)** searches across all developments, jurisdictions, buy-side workflows, AI news headlines, and workspace actions from anywhere in the app. **My footprint** (sidebar) lets each user pick the markets where the firm is licensed or distributes. The overview and briefing focus on those markets; global standard-setters are always included.

Workspace state (footprint, watchlist, read status, completed actions, and firm assessment notes) is stored locally in the browser's `localStorage`.

## Coverage

80 developments across 10 markets: EU, UK, US, Singapore, Hong Kong, Japan, Australia, Mainland China, South Korea, and global standard-setters (IOSCO, FSB, G7, OECD, Council of Europe, ISO/IEC). Content is updated as of **6 November 2026**.

Each item has a `confidence` rating:

- **Verified**: status and dates checked against the source.
- **Partly verified**: the core facts were checked, but some dates or next steps are indicative.
- **Unverified**: confirm against the primary source before relying on it.

Always check the linked primary source before acting.

## Updating the content

All content lives in [`src/data/developments.json`](src/data/developments.json). The schema and validation rules are in [`src/data/schema.ts`](src/data/schema.ts).

1. Add or edit an entry. Bump `lastUpdated` and rewrite `latestUpdate` whenever something material changes; users will see the item as unread again.
2. Change `CONTENT_UPDATED_ON` in [`src/data/index.ts`](src/data/index.ts) to the refresh date. It is shown as *Content is updated as of DD-Month-YYYY* in the sidebar and on the Overview.
3. Run `bun run test`. The dataset test checks every entry for valid enums, ISO dates, unique ids and at least one action and milestone.

### AI news

Headlines live in [`src/data/news.json`](src/data/news.json), one object per story:

| Field | Meaning |
| --- | --- |
| `category` | `legal`, `business` or `technology` |
| `title` | The linked article's own headline |
| `date` | Publication date, `YYYY-MM-DD` |
| `publisher` | Outlet, e.g. `TechCrunch`, or `Reuters (via BNN Bloomberg)` for a republished wire story |
| `url` | Link to the article (`null` only if none could be confirmed) |
| `subscription` | `true` if the outlet usually needs a subscription |
| `markets` | Market codes the story is about, e.g. `["us"]`, or `[]` |

Use publicly available, credible news outlets (wire services, major newspapers and broadcasters, established tech and legal press). `bun run test` validates every entry.

Market profiles are in [`src/data/markets.ts`](src/data/markets.ts). Taxonomy labels and colours are in [`src/lib/taxonomy.ts`](src/lib/taxonomy.ts).

## Monthly refresh

A scheduled Claude Code routine runs the refresh automatically at about 9am Singapore time on the **first Friday of every month**. It researches, updates the content, sets `CONTENT_UPDATED_ON` to the refresh date (shown on the site as *Content is updated as of DD-Month-YYYY*), runs the checks and opens a pull request. Nothing goes live until the pull request is reviewed and merged. The steps below are what the routine follows, and can also be run by hand at any time.

Each refresh starts by checking which regulator websites the cloud environment can read, so findings are checked against primary sources wherever possible.

1. **Check source access.** Run `bun run check:sources`. It rewrites:
   - [`sources/ACCESS.md`](sources/ACCESS.md): which regulator sites are readable, and which hosts to add to the environment's **Allowed domains**
   - [`sources/allowed-domains.txt`](sources/allowed-domains.txt): the full list of hosts to allow

   The site list is [`sources/regulator-domains.json`](sources/regulator-domains.json) plus every host used in a `sourceUrl` in `developments.json`, so new sources are picked up automatically. To add a regulator that has no tracked item yet, edit `regulator-domains.json`. Allow both the bare and `www.` form of each host: many sites redirect from one to the other.
2. **Research and update.** Ask Claude Code in this repository:

   > Refresh the Global AI Regulatory Development Tracker. First run `bun run check:sources` and read `sources/ACCESS.md`. Research AI regulatory developments since the last refresh (`CONTENT_UPDATED_ON` in `src/data/index.ts`) across all 10 markets, reading primary sources with curl wherever ACCESS.md shows them as readable (one request per command; when a site such as the SEC wants a User-Agent with a contact, use the generic `LCD-Compliance AI-Reg-Tracker compliance@example.com`, never a personal email address). Update `src/data/developments.json`: add new developments and update changed ones (`lastUpdated`, `latestUpdate`, milestones, confidence). Do not change or reorder existing actions. Also add AI news since the last refresh to `src/data/news.json` (Legal & litigation, Business and Technology only; publicly available, credible news outlets only; use each article's own headline and a link you have confirmed). Set `CONTENT_UPDATED_ON` to today, run `bun run check:sources` again and `bun run test`, then open a pull request listing what changed, which sources were read directly, and anything you could not verify. Do not merge it.

3. **Review and merge** the pull request. Vercel redeploys from `main`.

## Development

Prerequisites: [Bun](https://bun.sh) (or Node 20+).

```bash
bun install
bun run dev      # http://localhost:3000
bun run test     # unit + dataset validation tests (Vitest)
bun run lint     # TypeScript type-check
bun run build    # production build to dist/
```

Stack: React 19, TypeScript, Vite, Tailwind CSS 4, lucide-react. No backend is required; the app is a static site.
