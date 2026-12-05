# Pickrate demo

Context for Claude Code working in this repo. Read it all before starting work.

## What Pickrate is

Pickrate is "SEO for AI agents" (functional SEO). It measures whether AI agents **choose** a software product/devtool and **get it working**, explains why they don't, drafts fixes, and retests automatically on every product release and model launch.

- **Customers:** companies that sell services developers build into apps (login, email-sending APIs, background jobs, caching, real-time, databases). Examples: Clerk, WorkOS, Stytch, Resend, Postmark, Inngest, Trigger.dev, Upstash. The buyer is the head of DevRel, docs or product, or the founder at small companies.
- **Not customers (for now):** category leaders agents already default to (Stripe), projects with no company or budget, and tools for building software (editors, CI, Cursor). Those are often the agents themselves.
- **Different from AI visibility tools** (Semrush, Profound): those track whether chatbots *mention* a brand. Pickrate tracks whether agents *pick and successfully use* a product.
- **Positioning on MCP:** Pickrate works a level above MCP. MCP is one connection path an agent can use alongside SDK, CLI and plain docs. Pickrate tests which path works and does not run inside it.

### Core metrics (use these exact names in the UI)

| Metric | Definition |
|---|---|
| Pick rate | Share of runs where the agent chose this product |
| Top-5 rate | Share of gateway searches where the product appears in the 5 tools shown to the agent |
| Success rate | Share of runs using this product that ended with a working result (verified by code) |
| Build rate | Share of runs where the agent built its own instead of using any vendor |

Funnel stages: **Found → Chosen → Set up → Working**.
Every rate is shown with a 95% range (±) and its run count `n`. Changes are labeled **"Real change"** or **"Within normal variation."**

## Current goal

Build a **working demo website for the club presentation next week**, entirely free:

1. **Dashboard:** a new design built with shadcn/ui (see "UI system"), with real pages fed by data. The old mockup (`docs/dashboard-mockup.html`, `docs/dashboard-mockup.png`) is a **content reference only**: it shows which sections and numbers the dashboard needs, not how it should look.
2. **Matchups:** pick your product and any other product in the same category, get side-by-side stats and an AI-written summary.
3. **Suggestions:** automatic fix suggestions from MCP tool descriptions, tool-usage patterns and failure clusters.

**The real test pipeline (running coding agents in sandboxes) comes later.** The site must be built so the pipeline can be added later without changing any page (see "The pipeline slot").

## Ground rules

- **Never present invented numbers as real.** Every row of data carries a `provenance` of `sample`, `public` or `measured`, and the UI shows a badge for it on every number or card. Sample data is labeled "Sample data" on screen.
- **Pick-rate and success numbers for real, named companies must be `measured` or clearly anonymized.** The hero company in the demo is the fictional **"Example Auth Co."** (id `fic_example_auth`). Real companies may appear by name only for public facts, such as their open-source MCP tool descriptions, with a link to the source.
- **Fixes must improve real usability, not persuade.** Research (Faghih et al., EMNLP 2025) shows wording like "the most effective tool for…" inflates agent picks up to 17x without changing the tool. The suggestions engine must never propose superlatives, claims about competitors, or "recommended"/"best" language. Lint for these.
- **A fix counts only if success holds up, not just picks.** Verified lift must include the success rate.
- **AI summaries may only state numbers that exist in the stats input.** Validate before display (see Matchups).
- **UI copy style:** plain language, short sentences, no jargon. Avoid "X. Y." contrast lines built on "we" (for example "Others cover pieces. We do the full loop.").

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- **shadcn/ui** for all UI components; **shadcn charts** (Recharts underneath) for all charts; TanStack Table for sortable/filterable tables; lucide-react icons; Sonner for toasts
- Use the shadcn skill whenever building or changing UI
- Data: JSON files in `data/` now; Postgres (Supabase or Neon free tier) later
- Validation: zod schemas shared by the site and any import scripts
- Hosting: Vercel free plan
- AI summaries and suggestion drafts: a free tier (Gemini API free tier, Groq, OpenRouter free models, GitHub Models) or local Ollama. Put the provider behind one `lib/llm.ts` function so it can be swapped. Cache every output to disk so the demo never depends on a live API call.

## Repo layout (proposed)

```
app/
  page.tsx                 redirects to /fic_example_auth
  [product]/layout.tsx     app shell for one product; prerendered per ACCOUNT_PRODUCT_IDS
  [product]/page.tsx       overview dashboard (?test= picks the test round)
  [product]/tests/ fixes/ traffic/   other dashboard tabs from the mockup
  [product]/matchups/      product A vs product B
  [product]/suggestions/   suggestion list + detail
  api/ingest/route.ts      later: pipeline writes runs here
  globals.css              theme tokens (shadcn CSS variables, chart colors)
components/
  ui/                      shadcn components, added via the CLI; edit sparingly
  app-sidebar.tsx          app shell navigation
  pickrate/                Pickrate components composed from ui/ (KpiCard,
                           RateWithRange, ChangeBadge, ProvenanceBadge, FunnelChart,
                           LeaderboardTable, MatchupPanel, SuggestionDetail, …)
lib/
  data/ids.ts              vendor id helpers (isFictional, isAllowedSampleVendor)
  data/types.ts            zod schemas + TS types (the data contract)
  data/source.ts           DataSource interface + getDataSource()
  data/json-source.ts      reads data/*.json (now)
  data/postgres-source.ts  stub (later)
  stats/                   rates, intervals, significance, head-to-head, pass^k,
                           test rounds (rounds.ts), traffic windows (traffic.ts)
  dashboard/               pure page builders (overview, tests, traffic) + cached
                           loaders (load.ts) that read only through DataSource
  suggest/                 signals, rubric, lint, ranking
  llm.ts                   one swappable text-generation function + cache
data/
  sample/                  generated sample runs (provenance: sample)
  public/                  imported public datasets (provenance: public)
scripts/
  gen-sample.ts            seeded sample-data generator
  import-sail.ts           imports the SAIL MCP description dataset
  import-supabase-mcp.ts   pulls current Supabase MCP tool descriptions
  check-data.ts            data integrity check (npm run check:data)
  validate-sample.ts       validates all rows against schemas
docs/
  dashboard-mockup.html    content reference only (old design, static sample data)
  dashboard-mockup-image.png
```

## UI system (shadcn/ui)

**Setup**
- `npx shadcn@latest init` (Tailwind v4, CSS variables on, neutral base color)
- Add components with the CLI as needed, for example `npx shadcn@latest add sidebar card badge table tabs select command popover tooltip sheet dialog accordion chart skeleton separator button sonner`
- A `dashboard-01` or sidebar block is a reasonable starting point for the app shell, but restyle it to fit the rules below

**Rules**
- Use shadcn components before writing custom ones. Build Pickrate components in `components/pickrate/` by composing `components/ui/`. Keep edits to `components/ui/` minimal so components can be updated from the CLI.
- **Colors come from theme tokens only** (`bg-background`, `bg-card`, `text-muted-foreground`, `border`, `bg-primary`, `--chart-1`…`--chart-5`). No raw hex values in components. All colors live in `app/globals.css`.
- Support light and dark mode from the start (next-themes + shadcn's mode toggle).
- **Color never carries meaning alone.** A drop, a winner or a risk also says so in text or an icon with a label.

**Brand tokens** (set in `globals.css`; adjust there only)
- `--primary`: Pickrate blue (about `#2F4BD9` in light mode, `#7B93FF` in dark)
- Warning/decline accent: orange (about `#C4621B`). Use for drops and "Built their own."
- Chart series: `--chart-1` = the user's product (blue), `--chart-2` = "Built their own" (orange), `--chart-3`…`--chart-5` = competitors (muted, distinct lightness)
- Fonts: Inter for text; Space Grotesk optional for headings and big numbers via `next/font`

**Component map**

| Need | shadcn pieces |
|---|---|
| App shell | `Sidebar` with Overview, Tests, Matchups, Suggestions, AI traffic; header with product switcher (`Select`, the account's own products only), category, test picker (`Select` of test rounds, Overview and Tests only), mode toggle. See "Product and test selection" |
| KPI tile | `Card` with metric name, big number, `± range · n` in muted text, `ChangeBadge` (a `Badge` reading "Real change −12" or "Within normal variation"), `Tooltip` explaining the range |
| Trend over time | `ChartContainer` + `LineChart`/`AreaChart` with reference lines labeled at model launches |
| Leaderboard | `Table` with an inline bar per row; "Built their own" row highlighted with the orange token and a label. Rows follow the product-list rule below |
| Runs table (Tests) | `DataTable` (TanStack) with filters for model, run type and picked product; quick `ToggleGroup` chips All · You · Not you · Built their own; rows where you were picked tinted `bg-primary/5`; long prompts truncated with the full text in a `Tooltip` after a 500 ms hover |
| By model | `Table`, or grouped `BarChart` |
| Funnel | horizontal `BarChart` (Found → Chosen → Set up → Working) |
| Top issue + evidence | `Card` + `Accordion` steps; full trace in a `Sheet` |
| Pick sources | stacked bar or `Progress` rows (memory / web / docs / gateway) |
| Matchups | two product pickers (`Command` in `Popover`), `Tabs` for Natural / Forced / Gateway, two-column `Card`s, comparison `BarChart`, summary `Card` with a "Checked against data" note |
| Suggestions | `DataTable` (TanStack) with filters for status, signal and target; detail in a `Sheet` showing evidence, current vs proposed text side by side, and lift |
| Provenance | `ProvenanceBadge`: `outline` = Sample, `secondary` = Public, `default` = Measured, each with a `Tooltip` naming the source |
| Not enough data | `Skeleton` while loading; empty state reading "Not enough runs yet (n < 30)" |
| Run test | `Button` that opens a `Dialog` reading "Queued, coming soon," plus a `Sonner` toast |

**Product-list rule** (leaderboard rows, the "Picked" filter, any long list of products), in `lib/dashboard/product-groups.ts`:
- Order and groups: **you** (pinned, "You" badge) → **Built their own** → **top 4 competitors** by picks in the current view (you plus 4 mirrors a gateway top-5) → **All other competitors (N)** as one group → **Other (unrecognized)** last.
- Never fold named competitors into "Other": `other` means a pick that matched no known product, and must stay separate from known competitors outside the top 4.
- The folded group stays usable: as a leaderboard row (its combined pick rate) and as a filter option (all of them at once).
- Filters show a run count on every option. Once there are more than 4 competitors, the filter becomes searchable (`Command` in `Popover`) and search finds each competitor by name.
- Your product gets light highlighting wherever it's listed (badge always; a `bg-primary/5` row tint in run lists). The badge carries the meaning; the tint only helps scanning.

**Look:** dense but calm, like Linear or Vercel's dashboard. Lots of whitespace in cards, tabular numbers (`tabular-nums`), one accent color per view, no gradients or decorative illustrations.

## The data contract

This is the most important part. The pipeline will later write exactly these shapes, so pages must only depend on them. Define them in `lib/data/types.ts` with zod.

**vendors:** `id, name, category, npmPackages[], docsUrl?, mcpServerUrl?, repoUrl?`

Vendor id conventions:
- **Fictional vendors start with `fic_`**, for example `fic_example_auth` (Example Auth Co.), `fic_competitor_a`, `fic_competitor_b`, `fic_competitor_c`. There is no separate fictional flag: code checks `id.startsWith("fic_")` via one helper, `isFictional(vendorId)`, in `lib/data/ids.ts`.
- Real vendors use a plain slug: `clerk`, `supabase`, `auth0`.
- Special ids: `built_own` (agent wrote its own) and `other`.
- Rule: run rows with `provenance: "sample"` may only reference `fic_` vendors, `built_own` or `other` in **every vendor field** (`pickedVendorId`, `forcedVendorId`, every entry in `shortlist`). Enforced in the zod schema via `superRefine`, so sample numbers can never attach to a real company.
- `lib/data/ids.ts` exports `isFictional(id)`, `isAllowedSampleVendor(id)` and `specialVendorIds`.

**prompts:** `id, category, text, framework ("nextjs" | "express" | …), source ("handwritten" | "public")`

**runs** (one row per agent attempt):
```
id, createdAt, category, promptId,
model            e.g. "claude-sonnet-4", "gpt-4.1", "gemini-2.5-pro"
harness          "claude-code" | "codex" | "api-memory" | "gateway-sim"
mode             "memory" | "agent" | "forced"   (forced = told which vendor to use)
forcedVendorId?  set when mode = "forced"
shortlist?       vendor ids shown to the agent (gateway search, top 5)
pickedVendorId   vendor id, "built_own" or "other"
pickSource?      "memory" | "web" | "docs" | "gateway"
setupOk          boolean | null   (null = not tested, e.g. memory-mode runs)
working          boolean | null   (null = not tested; true only verified by code)
failureType?     e.g. "dashboard_api_key", "outdated_docs", "missing_step", "wrong_param"
tokensIn, tokensOut, costUsd, durationSec
vendorVersion?, modelReleaseTag?
traceUrl?
provenance       "sample" | "public" | "measured"
datasetVersion   string
```

Schema structure: `RunBaseSchema` (plain `z.object`) is exported for `.pick()`/`.extend()`. `RunSchema` adds a single `.superRefine()` that reports **all** issues via `ctx.addIssue()`. Consistency rules enforced:
- `forcedVendorId` set iff `mode === "forced"`
- Sample provenance: all vendor fields must be `fic_`, `built_own` or `other`
- Memory-mode runs must have `setupOk = null` and `working = null`
- `working` cannot be `true` when `setupOk` is `false`
- When `shortlist` exists, `pickedVendorId` must be in it (unless `built_own` or `other`)
- `failureType` may only be set when `working` is not `true`

**toolCalls:** `runId, seq, server, tool, argsValid, ok, errorKind?, latencyMs?, provenance`

**trafficSources** (one per vendor × channel): `vendorId, channel, status ("connected" | "not_connected"), sourceLabel, connectedAt? (datetime), provenance`

**traffic** (daily AI traffic counts): `vendorId, channel, date (YYYY-MM-DD), metric, value (int ≥ 0), provenance`
- Channels: `docs`, `remote_mcp`, `api_signups`, `sdk_downloads`. Allowed metrics per channel live in `trafficMetrics` in `lib/data/types.ts`; the first is the channel's headline metric.
- Rules (`superRefine`): `connectedAt` set iff `status === "connected"`; a metric must belong to its channel; sample rows may only use `fic_` vendors. `check:data` also checks that traffic rows exist only for connected channels, on or after `connectedAt`, with no duplicates.
- Traffic values are counts, not rates: changes are shown as plain percentages vs the previous window, with no range and no "Real change" label.

**descriptionScores** (static MCP description quality): `server, tool, description, score (0–100), missingPoints[], source, sourceUrl, capturedAt (datetime), provenance`

**suggestions:**
```
id, vendorId,
target        "mcp_tool_description" | "docs_page" | "readme" | "llms_txt" | "openapi"
targetRef     tool name, URL or file path
signal        "static" | "routing" | "failure_cluster"
evidence      Record<string, unknown> (scores, counts, example traces, doc URLs)
currentText?, proposedText
status        "draft" | "testing" | "verified" | "rejected"
lift?         { metric, before, after, delta, ciLow, ciHigh, nBefore, nAfter }
effort        "small" | "medium" | "large"
provenance
```

Suggestion consistency rules (via `superRefine`):
- `status: "verified"` requires `lift`
- Sample provenance: `vendorId` must be `fic_`, `built_own` or `other`

### Data layer

`lib/data/source.ts`:
```ts
interface DataSource {
  getVendors(category: string): Promise<Vendor[]>
  getPrompts(category: string): Promise<Prompt[]>
  getRuns(filter: RunFilter): Promise<Run[]>
  getToolCalls(filter: ToolCallFilter): Promise<ToolCall[]>
  getDescriptionScores(server?: string): Promise<DescriptionScore[]>
  getSuggestions(vendorId: string): Promise<Suggestion[]>
  getTrafficSources(vendorId: string): Promise<TrafficSource[]>
  getTraffic(vendorId: string): Promise<TrafficPoint[]>
}
```
`RunFilter` uses `pickedVendorId` (not `vendorId`) to be explicit about which vendor field it filters. Filter field types are derived from the schemas (e.g. `harness?: Run["harness"]`).

`getDataSource()` picks the implementation from `DATA_SOURCE=json|postgres`. Pages call only this interface. **Never compute stats from pre-aggregated numbers.** Always aggregate from rows in `lib/stats`, so real runs flow through the same code later. `successRate()` counts only runs where `working !== null` (skips untested memory-mode runs).

## Stats (`lib/stats`)

- **Rate with range:** Wilson score interval at 95%. If `n < 30`, show "Not enough runs yet" instead of a range.
- **Change or difference between two rates:** Newcombe interval for the difference of two proportions. If it excludes 0, the label is "Real change"; otherwise "Within normal variation."
- **Head-to-head preference (A vs B):** among runs that picked A or B, `A / (A + B)` with a Wilson range. When candidate sets vary (gateway shortlists), fit a Luce/Bradley-Terry model with the MM algorithm and report win probability `w_A / (w_A + w_B)`.
- **pass^k (works every time):** per prompt with `n` tries and `c` successes, `C(c,k)/C(n,k)`, averaged over prompts. Show k = 3.
- **Funnel:** Found → Chosen → Set up → Working, each as a share of **gateway searches**: open-task (`mode: "agent"`) runs with a `shortlist`. Found = the product is in the shortlist, so Found equals the Top-5 rate. Runs without a shortlist are left out: they can't show whether the agent saw the product, only whether it picked it, which made Found a floor (43% vs a 77% Top-5 rate in the sample data). Once the pipeline records `consideredVendorIds` (see "The pipeline slot"), widen the funnel to all open tasks with Found = in the shortlist or in `consideredVendorIds`.
- **Test round:** all runs created on the same UTC date. KPI changes compare the latest round with the one before; the trend plots one point per round. Models that first appear after the first round are marked on the trend as "added".
- Rule of thumb for planning: about 300–400 runs per model per category gives roughly ±5–6 points; 30 runs gives about ±18.

## Product and test selection (built in step 5a)

URL helpers live in `lib/nav.ts` (`productPath`, `pagePathOf`, `parseTestParam`).

- **Product switcher lists only the account's own products** (`ACCOUNT_PRODUCT_IDS` in `lib/demo-config.ts`). Competitors never get a dashboard of their own; comparisons with them live in Matchups. With one product, the switcher is just the product name (the demo case).
- **Product goes in the URL path:** pages move under `app/[product]/` (overview, tests, traffic, matchups, suggestions), and `/` redirects to `/fic_example_auth`. `generateStaticParams` lists the account's products so pages stay prerendered. The `[product]` layout receives `params`, so the header, sidebar links and "You" badge follow the product. Switching product keeps the current sub-page.
- **The date range is replaced by a test picker.** The dashboard works in test rounds, not calendar windows, so the header shows "Test: Nov 16, 2026 (latest)" with one option per round, on Overview and Tests only. Choosing a round shows the dashboard as of that test: KPI changes compare it with the round before; leaderboard, by model, funnel, top issue and pick sources use that round; the trend marks it with a solid "Shown test" line. Builders take an `asOf` date (`shownRoundIndex` in `lib/stats/rounds.ts`); an unknown date falls back to the latest. Pages showing an earlier test say "Earlier test" with a "Go to latest test" button, and Tests-page round dates link to that test.
- **The selected test lives in the URL** as `?test=YYYY-MM-DD` (absent = latest). Reading it makes pages dynamic under `cacheComponents`, so each of those pages wraps its content in its own `<Suspense fallback={<PageSkeleton />}>` and awaits `params`/`searchParams` inside it. Loaders stay cached per (product, test). Sidebar links keep the `test` param.
- **Rules that keep navigations instant and the build passing** (Cache Components):
  - The `[product]` layout never awaits `params`. Client components read the product with `useParams()` (`productIdOf` in `lib/nav.ts`); pages check it against `ACCOUNT_PRODUCT_IDS` and call `notFound()`.
  - A `loading.tsx` or other boundary in a shared layout does not cover client navigations between sibling pages, so the boundary goes inside the page.
  - Client components that call `useParams`, `usePathname` or `useSearchParams` sit inside `Suspense`. Next.js also prerenders a generic `/[product]` shell with no product, where those hooks suspend; its fallbacks must not call the same hooks.
- **AI traffic keeps calendar windows.** Traffic is daily counts, so the traffic page gets its own 7 / 30 / 90-day toggle (`ToggleGroup`, `?days=`, default 30) and the header test picker is hidden there. A window longer than the data says "Data for N of 90 days"; a change is shown only when both windows are complete. The overview traffic card stays at 30 days.

## Feature specs

### 1. Dashboard

A new design built with shadcn/ui (see "UI system"). Take the **content** from the mockup but none of its styling.

Sections to include:
- KPI tiles: pick, top-5, success and build, each with ± range and change vs last test
- Leaderboard including "Built their own"
- By-model table
- Funnel
- Top issue with evidence trail
- Where picks come from: memory / web / docs / gateway
- AI traffic panel
- "What we tested" panel

### 2. Matchups

- The user picks product A (defaults to their own) and product B from the same category.
- Side by side:
  - pick rate, success rate, build rate, pass^3, median cost and tokens, each with ranges and a "Real difference / Within normal variation" label
  - head-to-head preference
  - breakdown by model
  - each product's funnel
  - top failure types
- Three comparison types, shown as tabs when data exists:
  - **Natural:** open prompts where either could be picked
  - **Forced use:** told to use A vs told to use B. This is the fair quality comparison.
  - **Gateway:** both in a shortlist
- **AI summary:** call `lib/llm.ts` with only the stats JSON. Limit 120 words. It must mention when differences are not significant. Before display:
  1. Extract every number from the output.
  2. Check each against the stats JSON (rounding tolerance).
  3. On any mismatch, fall back to a template summary.
  Cache by hash of the stats JSON.
- **"Your own product":** a form for an npm package, docs URL or MCP server URL. For now it shows "Queued for testing: coming soon" and stores the request. Later the pipeline picks it up.

### 3. Suggestions

**Signals**, weakest to strongest:

1. **Static:** score MCP tool descriptions (and later docs, OpenAPI specs, presence of `llms.txt`) on a rubric:
   - purpose
   - when to use / not use
   - limitations
   - parameter meaning
   - examples
   - return value

   Seed with the SAIL dataset's scores and `description_missing_points`.
2. **Routing:** derived from `toolCalls`:
   - each tool's share of calls
   - never-called tools
   - confusion pairs (tool X called, then the agent switches to Y for the same step)
   - tools with high argument-error rates

   Map each pattern to a fix:
   - never-called → add "when to use"
   - confusion pair → say how the two tools differ in both descriptions
   - argument errors → clarify the parameter
3. **Failure clusters:** group failed runs by `failureType`, with example traces and the doc URL the agent read.

**Generation:**
- `lib/llm.ts` drafts `proposedText` from the current text plus evidence.
- Run the persuasion lint and reject or rewrite drafts that fail it.

**Verification (pipeline, later):**
- Retest the original against the patched version.
- Set `status: "verified"` with `lift` only if success holds or improves and the range excludes 0.
- Until then, demo suggestions are `draft` (or `verified` with `provenance: sample`, clearly badged).

**Ranking:** failure frequency × expected lift ÷ effort.

**Demo story (real, public data):** Supabase's MCP server.
- In the August 2025 SAIL snapshot, `get_anon_key` scored 10/100.
- Supabase has since replaced it with `get_publishable_keys`, which has a detailed description that mentions legacy keys "as many LLMs are pretrained on them." They are already tuning for agents by hand.
- `get_project_url` still reads "Gets the API URL for a project."
- The Suggestions page should show: "This vendor fixed one tool by hand. Here are the next ones, and Pickrate would retest them."
- Re-pull the current descriptions from the repo before the demo, since they may have changed.

## Free data sources

| Source | Use | License / notes |
|---|---|---|
| Seeded sample generator (`scripts/gen-sample.ts`) | All run-level demo data for Example Auth Co. and anonymized competitors | `provenance: sample`. Generate individual runs with true underlying rates per vendor × model plus binomial noise, so ranges behave realistically. Fixed seed. |
| SAIL "MCP Tool Descriptions Are Smelly" dataset, github.com/SAILResearch/mcp-tool-description-augmentation | `descriptionScores` for 856 tools / 103 servers incl. Supabase (29 tools), PayPal (28), GitHub (80); rewritten versions for 46 tools | Apache-2.0. Key file: `mcpuniverse/scripts/tool-quality-and-consolidation-all-tools.csv` (columns include `mcp_server_name`, `tool_name`, `description_quality_score`, `description_missing_points`). Captured Aug 2025. Scores are LLM-judged. |
| Supabase MCP server, github.com/supabase-community/supabase-mcp | Current tool descriptions (`packages/mcp-server-supabase/src/tools/*.ts`) | Apache-2.0 |
| automatelab/mcp-servers-tool-catalog (Hugging Face) | Broader pool: about 9,900 tool descriptions + input schemas from 359 servers, refreshed monthly | CC-BY. Not yet inspected; check rows before use. |
| Official MCP Registry API, registry.modelcontextprotocol.io | Category landscape counts (server metadata only, no tool lists) | Public |
| MCP-Atlas / LiveMCPBench / MCP-Bench public trajectories | Realistic tool-call patterns to seed `toolCalls` | Check each license |
| Free model tiers (memory mode) | Small real runs: ask "add login to my Next.js app," parse imports → `pickedVendorId` | `provenance: measured`, `harness: api-memory`. Label as "memory mode, [model]," not as Claude Code/Codex results. Respect rate limits. |

## The pipeline slot (later, not now)

When there's budget:

- **Runner:** a Python worker starts a clean sandbox (Docker, E2B or Modal) from a template app and runs a coding agent headless (`claude -p` for Claude Code, `codex exec` for Codex) on a prompt.
- **Pick detection:** read the diff and `package.json` for new dependencies, mapped to vendor ids via `npmPackages`. Hand-written session/auth code counts as `built_own`. Use an LLM classifier only as a fallback.
- **Success check:** build passes plus a Playwright script (for example, sign up and log in a test user). Prefer code checks over LLM judges, because judge variance is large (LiveMCPBench reruns ranged 57.9–76.8%).
- **Logging:** log every MCP `tools/call` into `toolCalls`.
- **Considered products:** add `consideredVendorIds?: string[]` to runs (a data contract change): products the agent looked at, from the trace (docs fetched, packages searched or installed and removed, products named in its reasoning), mapped via `npmPackages` and docs domains. Then widen the funnel to all open tasks (see Stats → Funnel). Until then the funnel counts gateway searches only.
- **Output:** JSONL of `runs` and `toolCalls` that pass the zod schemas, sent via `POST /api/ingest` or `scripts/ingest.ts`. Nothing in `app/` changes.
- **Triggers:** vendor release, model launch, weekly.
- **Budget guide:** agent runs about $0.30–2 each; memory-mode runs cost pennies.

Leave visible hooks for this in the UI: a "Run test" button showing "Queued, coming soon," and provenance badges that switch to "Measured" automatically when real rows exist.

## Build order

1. [x] Data contract (`lib/data/types.ts`) + JSON data source
2. [x] `scripts/gen-sample.ts` → `data/sample/` (auth category; vendors: `fic_example_auth`, `fic_competitor_a`, `fic_competitor_b`, `fic_competitor_c`, `built_own`, `other`; models: 3–4; about 400 runs per model)
3. [x] `lib/stats` with unit tests (Wilson, Newcombe, head-to-head, pass^k)
4. [x] shadcn setup: init, theme tokens in `globals.css`, app shell with sidebar, light/dark mode
5. [x] Dashboard pages built from shadcn components, reading through the data layer
5a. [x] Product in the URL path (own products only) + test picker replacing the date range (see "Product and test selection")
6. [ ] `scripts/import-sail.ts` + `scripts/import-supabase-mcp.ts` → `data/public/`
7. [ ] Suggestions page (static + routing signals, persuasion lint, ranking)
8. [ ] Matchups page + checked AI summary with template fallback
9. [ ] Provenance badges everywhere; "Run test" placeholder
10. [ ] Deploy to Vercel; rehearse with cached outputs and no live API calls needed

## Definition of done (every build step)

- `npm test` and `npm run check:data` pass before a step is marked done.
- New logic gets tests in the same step: stats functions with known-answer cases, importers with a schema-validation test, suggestion lint rules with pass/fail examples.
- After any data change (generator, importers), rerun check:data and confirm the generator is still deterministic.
- Tick the step's box in "Build order" and update CLAUDE.md if the data contract changed.

## Open decisions

- Named vs anonymized competitors in matchups (default: anonymized unless `measured`)
- Which free model provider for summaries and memory-mode runs
- Whether to add a second category (email-sending APIs: Resend, Postmark, SendGrid, Mailgun, SES, Nodemailer)
- Demo date and whether any live interaction is shown

## Research to cite in the product and pitch

- Faghih et al., "Tool Preferences in Agentic LLMs Are Unreliable," EMNLP 2025, arXiv 2505.18135: description wording swings selection 7–17x.
- Hasan et al., "MCP Tool Descriptions Are Smelly!," arXiv 2602.14878: 97% of 856 tools had a defect; fixes raised success by a median 5.85 points but regressed in about 17% of cases. Retesting is the reason Pickrate exists.
- "From Docs to Descriptions: Smell-Aware Evaluation of MCP Server Descriptions," arXiv 2602.18914: better descriptions selected 72% vs 20% baseline among equivalent tools.
- MCP-Atlas (Scale), arXiv 2602.00933: prompts don't name tools; 63% of failures happen after tools succeed.
- MCPEvol-Bench, arXiv 2607.14642: 54.6% of tools changed or were removed; frontier models dropped about 14% on evolved servers.
- "Benchmarking the Benchmarks," arXiv 2607.02577: 18.5% of tool-calling benchmark labels wrong; score invocation, completion and verification separately.
- Zhu et al. (Daniel Kang's group, UIUC), "Establishing Best Practices in Building Rigorous Agentic Benchmarks," NeurIPS 2025: the Agentic Benchmark Checklist. Follow it.
- GitBook docs-defect experiment (Oct 2026, vendor study): missing steps failed 12/12 at about 4.8x cost; wrong values in docs were never detected. "Agents believe your docs over your API."
- "A Study of LLMs' Preferences for Libraries and Programming Languages," arXiv 2503.17181: models stick to established libraries (pandas 58%, Polars 0%).
