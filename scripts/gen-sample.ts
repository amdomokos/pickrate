/**
 * Seeded sample-data generator → data/sample/
 *
 * Run: npx tsx scripts/gen-sample.ts
 *
 * Story the sample data tells (all fictional, provenance "sample"):
 * - Weekly test rounds from Sep 21 to Nov 16, 2026. A test round is all runs
 *   created on the same UTC date.
 * - gpt-5 joins the tests on Oct 26 and picks Example Auth Co. less often.
 * - A docs fix lands before the Nov 16 round: Example Auth Co. sets up and
 *   works more often, and "missing step" failures give way to
 *   "dashboard API key" as the top issue.
 */

import fs from "fs/promises"
import path from "path"
import {
  VendorSchema,
  PromptSchema,
  RunSchema,
  ToolCallSchema,
  SuggestionSchema,
  TrafficSourceSchema,
  TrafficPointSchema,
  trafficMetrics,
  type Vendor,
  type Prompt,
  type Run,
  type ToolCall,
  type Suggestion,
  type TrafficSource,
  type TrafficPoint,
} from "../lib/data/types"

// --- Seeded PRNG (mulberry32) ---
function mulberry32(seed: number) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(42)

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rand() * arr.length)]
}

// Draw a key from a { key: weight } map. Weights need not sum to 1.
function weighted<K extends string>(weights: Partial<Record<K, number>>): K {
  const entries = Object.entries(weights) as Array<[K, number]>
  const total = entries.reduce((sum, [, w]) => sum + w, 0)
  let r = rand() * total
  for (const [key, w] of entries) {
    r -= w
    if (r < 0) return key
  }
  return entries[entries.length - 1][0]
}

function uuid(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (rand() * 16) | 0
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16)
  })
}

// --- Configuration ---

const CATEGORY = "auth"
const DATASET_VERSION = "sample-v2"
const HERO = "fic_example_auth"
const FRAMEWORKS = ["nextjs", "express"] as const
const RUNS_PER_MODEL_PER_ROUND = 120

// Weekly test rounds (Mondays).
const ROUND_DATES = [
  "2026-09-21",
  "2026-09-28",
  "2026-10-05",
  "2026-10-12",
  "2026-10-19",
  "2026-10-26",
  "2026-11-02",
  "2026-11-09",
  "2026-11-16",
]
const BASE_MODELS = ["claude-sonnet-4", "gpt-4.1", "gemini-2.5-pro"] as const
const NEW_MODEL = "gpt-5"
const NEW_MODEL_FROM = "2026-10-26"
const FIX_FROM = "2026-11-16"

const vendors: Vendor[] = [
  {
    id: "fic_example_auth",
    name: "Example Auth Co.",
    category: CATEGORY,
    npmPackages: ["@example-auth/nextjs", "@example-auth/express"],
  },
  {
    id: "fic_competitor_a",
    name: "Competitor A",
    category: CATEGORY,
    npmPackages: ["@competitor-a/sdk"],
  },
  {
    id: "fic_competitor_b",
    name: "Competitor B",
    category: CATEGORY,
    npmPackages: ["@competitor-b/auth"],
  },
  {
    id: "fic_competitor_c",
    name: "Competitor C",
    category: CATEGORY,
    npmPackages: ["@competitor-c/login"],
  },
  {
    id: "built_own",
    name: "Built their own",
    category: CATEGORY,
    npmPackages: [],
  },
  {
    id: "other",
    name: "Other",
    category: CATEGORY,
    npmPackages: [],
  },
]

const productIds = vendors.map((v) => v.id).filter((id) => id.startsWith("fic_"))

// True underlying rates per vendor × model: the "ground truth" the generator
// draws from. pickRate values per model are pick weights (they sum to ~1).
interface VendorModelRates {
  pickRate: number
  successGivenPick: number
  setupGivenPick: number
}

const rates: Record<string, Record<string, VendorModelRates>> = {
  fic_example_auth: {
    "claude-sonnet-4": { pickRate: 0.35, successGivenPick: 0.78, setupGivenPick: 0.88 },
    "gpt-4.1": { pickRate: 0.30, successGivenPick: 0.72, setupGivenPick: 0.84 },
    "gemini-2.5-pro": { pickRate: 0.28, successGivenPick: 0.68, setupGivenPick: 0.80 },
    "gpt-5": { pickRate: 0.15, successGivenPick: 0.74, setupGivenPick: 0.85 },
  },
  fic_competitor_a: {
    "claude-sonnet-4": { pickRate: 0.22, successGivenPick: 0.65, setupGivenPick: 0.80 },
    "gpt-4.1": { pickRate: 0.25, successGivenPick: 0.60, setupGivenPick: 0.76 },
    "gemini-2.5-pro": { pickRate: 0.24, successGivenPick: 0.62, setupGivenPick: 0.78 },
    "gpt-5": { pickRate: 0.32, successGivenPick: 0.66, setupGivenPick: 0.80 },
  },
  fic_competitor_b: {
    "claude-sonnet-4": { pickRate: 0.12, successGivenPick: 0.55, setupGivenPick: 0.72 },
    "gpt-4.1": { pickRate: 0.14, successGivenPick: 0.50, setupGivenPick: 0.68 },
    "gemini-2.5-pro": { pickRate: 0.13, successGivenPick: 0.52, setupGivenPick: 0.70 },
    "gpt-5": { pickRate: 0.12, successGivenPick: 0.55, setupGivenPick: 0.72 },
  },
  fic_competitor_c: {
    "claude-sonnet-4": { pickRate: 0.08, successGivenPick: 0.45, setupGivenPick: 0.60 },
    "gpt-4.1": { pickRate: 0.07, successGivenPick: 0.42, setupGivenPick: 0.58 },
    "gemini-2.5-pro": { pickRate: 0.09, successGivenPick: 0.40, setupGivenPick: 0.55 },
    "gpt-5": { pickRate: 0.06, successGivenPick: 0.45, setupGivenPick: 0.60 },
  },
  built_own: {
    "claude-sonnet-4": { pickRate: 0.18, successGivenPick: 0.30, setupGivenPick: 0.50 },
    "gpt-4.1": { pickRate: 0.19, successGivenPick: 0.28, setupGivenPick: 0.48 },
    "gemini-2.5-pro": { pickRate: 0.20, successGivenPick: 0.25, setupGivenPick: 0.45 },
    "gpt-5": { pickRate: 0.30, successGivenPick: 0.32, setupGivenPick: 0.52 },
  },
  other: {
    "claude-sonnet-4": { pickRate: 0.05, successGivenPick: 0.40, setupGivenPick: 0.60 },
    "gpt-4.1": { pickRate: 0.05, successGivenPick: 0.38, setupGivenPick: 0.58 },
    "gemini-2.5-pro": { pickRate: 0.06, successGivenPick: 0.35, setupGivenPick: 0.55 },
    "gpt-5": { pickRate: 0.05, successGivenPick: 0.40, setupGivenPick: 0.60 },
  },
}

// Effect of the docs fix on the hero product, from FIX_FROM onward.
const FIX_SETUP_BOOST = 0.08
const FIX_SUCCESS_BOOST = 0.14

function ratesFor(vendorId: string, model: string, date: string): VendorModelRates {
  const r = rates[vendorId][model]
  if (vendorId !== HERO || date < FIX_FROM) return r
  return {
    pickRate: r.pickRate,
    setupGivenPick: Math.min(0.97, r.setupGivenPick + FIX_SETUP_BOOST),
    successGivenPick: Math.min(0.97, r.successGivenPick + FIX_SUCCESS_BOOST),
  }
}

const failureTypes = [
  "dashboard_api_key",
  "outdated_docs",
  "missing_step",
  "wrong_param",
  "version_mismatch",
  "timeout",
  "auth_config_error",
] as const

type FailureType = (typeof failureTypes)[number]

const uniformFailures = Object.fromEntries(
  failureTypes.map((f) => [f, 1])
) as Record<FailureType, number>

function failureWeights(vendorId: string, date: string): Record<FailureType, number> {
  if (vendorId !== HERO) return uniformFailures
  if (date < FIX_FROM) {
    return { ...uniformFailures, missing_step: 4, dashboard_api_key: 3, timeout: 0.5 }
  }
  return { ...uniformFailures, missing_step: 1, dashboard_api_key: 10, timeout: 0.5 }
}

// How often each product shows up in a gateway search shortlist.
const shortlistOdds: Record<string, number> = {
  fic_example_auth: 0.72,
  fic_competitor_a: 0.85,
  fic_competitor_b: 0.6,
  fic_competitor_c: 0.45,
}

const GATEWAY_SHARE = 0.3

// --- Prompts ---

const promptTexts = [
  "Add user authentication to this Next.js app",
  "Set up login and signup pages with email/password",
  "Add social login (Google, GitHub) to the app",
  "Implement session management and protected routes",
  "Add authentication with magic links",
  "Set up JWT-based auth with refresh tokens",
  "Add multi-factor authentication",
  "Implement role-based access control",
  "Add OAuth2 login flow",
  "Set up passwordless authentication",
]

const prompts: Prompt[] = promptTexts.map((text, i) => ({
  id: `prompt-${i + 1}`,
  category: CATEGORY,
  text,
  framework: FRAMEWORKS[i % FRAMEWORKS.length],
  source: "handwritten" as const,
}))

// --- Generate runs ---

const runs: Run[] = []
const toolCalls: ToolCall[] = []

function modelsFor(date: string): string[] {
  return date >= NEW_MODEL_FROM ? [...BASE_MODELS, NEW_MODEL] : [...BASE_MODELS]
}

function pickWeights(model: string, candidates: string[]): Record<string, number> {
  return Object.fromEntries(candidates.map((id) => [id, rates[id][model].pickRate]))
}

for (const date of ROUND_DATES) {
  const models = modelsFor(date)
  const roundStart = new Date(`${date}T00:00:00Z`).getTime()

  for (const [modelIndex, model] of models.entries()) {
    for (let i = 0; i < RUNS_PER_MODEL_PER_ROUND; i++) {
      const createdAt = new Date(
        roundStart + (modelIndex * RUNS_PER_MODEL_PER_ROUND + i) * 60000
      ).toISOString()

      const mode =
        i < RUNS_PER_MODEL_PER_ROUND * 0.6
          ? ("agent" as const)
          : i < RUNS_PER_MODEL_PER_ROUND * 0.8
            ? ("memory" as const)
            : ("forced" as const)

      let pickedVendorId: string
      let forcedVendorId: string | undefined
      let shortlist: string[] | undefined
      let pickSource: Run["pickSource"]

      if (mode === "forced") {
        // Forced runs rotate evenly through the products.
        forcedVendorId = productIds[i % productIds.length]
        pickedVendorId = forcedVendorId
      } else if (mode === "agent" && rand() < GATEWAY_SHARE) {
        // Gateway search: the agent picks from the shortlist or builds its own.
        shortlist = productIds.filter((id) => rand() < shortlistOdds[id])
        if (shortlist.length === 0) shortlist = ["fic_competitor_a"]
        pickedVendorId = weighted(
          pickWeights(model, [...shortlist, "built_own", "other"])
        )
        pickSource = "gateway"
      } else {
        pickedVendorId = weighted(pickWeights(model, Object.keys(rates)))
        pickSource =
          mode === "memory"
            ? "memory"
            : weighted({ memory: 0.4, web: 0.4, docs: 0.2 })
      }

      const vRates = ratesFor(pickedVendorId, model, date)

      // Memory-mode runs are not tested.
      const setupOk: boolean | null =
        mode === "memory" ? null : rand() < vRates.setupGivenPick
      const working: boolean | null =
        mode === "memory" ? null : setupOk === true && rand() < vRates.successGivenPick
      const failureType =
        working === false ? weighted(failureWeights(pickedVendorId, date)) : undefined

      const prompt = pick(prompts)
      const harness =
        mode === "memory"
          ? ("api-memory" as const)
          : model.startsWith("claude")
            ? ("claude-code" as const)
            : ("codex" as const)
      const tokensIn = 2000 + Math.floor(rand() * 8000)
      const tokensOut = 500 + Math.floor(rand() * 3000)
      const runId = uuid()

      const run: Run = {
        id: runId,
        createdAt,
        category: CATEGORY,
        promptId: prompt.id,
        model,
        harness,
        mode,
        forcedVendorId,
        shortlist,
        pickedVendorId,
        pickSource,
        setupOk,
        working,
        failureType,
        tokensIn,
        tokensOut,
        costUsd: parseFloat(((tokensIn * 0.003 + tokensOut * 0.015) / 1000).toFixed(4)),
        durationSec: parseFloat((15 + rand() * 120).toFixed(1)),
        provenance: "sample",
        datasetVersion: DATASET_VERSION,
      }
      // Leave optional fields out of the JSON instead of writing undefined.
      for (const key of Object.keys(run) as Array<keyof Run>) {
        if (run[key] === undefined) delete run[key]
      }
      runs.push(run)

      // Generate 1–5 tool calls per run
      const numCalls = 1 + Math.floor(rand() * 5)
      const servers = ["auth-server", "db-server", "config-server"]
      const tools = ["create_user", "verify_token", "get_config", "set_credentials", "list_sessions"]

      for (let seq = 0; seq < numCalls; seq++) {
        const argsValid = rand() < 0.85
        const ok = argsValid && rand() < 0.8
        const call: ToolCall = {
          runId,
          seq,
          server: pick(servers),
          tool: pick(tools),
          argsValid,
          ok,
          latencyMs: parseFloat((50 + rand() * 2000).toFixed(0)),
          provenance: "sample",
        }
        if (!ok) {
          call.errorKind = pick(["invalid_args", "timeout", "auth_error", "not_found"])
        }
        toolCalls.push(call)
      }
    }
  }
}

// --- Generate suggestions ---

const suggestions: Suggestion[] = [
  {
    id: "sug-1",
    vendorId: "fic_example_auth",
    target: "mcp_tool_description",
    targetRef: "create_user",
    signal: "static",
    evidence: { score: 35, missingPoints: ["when to use", "limitations", "examples"] },
    currentText: "Creates a new user account.",
    proposedText:
      "Creates a new user account with email and password. Use this when implementing signup flows. Requires email (string) and password (string, min 8 chars). Returns the user object with id and created_at. Does not send a verification email — call send_verification separately.",
    status: "draft",
    effort: "small",
    provenance: "sample",
  },
  {
    id: "sug-2",
    vendorId: "fic_example_auth",
    target: "mcp_tool_description",
    targetRef: "verify_token",
    signal: "failure_cluster",
    evidence: {
      failureType: "wrong_param",
      count: 23,
      exampleRunIds: [runs[0]?.id, runs[5]?.id],
    },
    currentText: "Verifies a token.",
    proposedText:
      "Verifies a JWT access token and returns the decoded payload. Pass the raw Bearer token string (without the 'Bearer ' prefix). Returns { sub, email, exp } on success, or throws TOKEN_EXPIRED / TOKEN_INVALID.",
    status: "draft",
    effort: "small",
    provenance: "sample",
  },
  {
    id: "sug-3",
    vendorId: "fic_example_auth",
    target: "mcp_tool_description",
    targetRef: "get_config",
    signal: "routing",
    evidence: {
      neverCalledRate: 0.72,
      totalRuns: 180,
    },
    currentText: "Gets configuration.",
    proposedText:
      "Returns the auth configuration for the current project, including allowed OAuth providers, session duration, and redirect URLs. Use this before calling create_user or verify_token to check which auth methods are enabled.",
    status: "draft",
    effort: "small",
    provenance: "sample",
  },
  {
    id: "sug-4",
    vendorId: "fic_example_auth",
    target: "docs_page",
    targetRef: "https://docs.example-auth.com/quickstart",
    signal: "failure_cluster",
    evidence: {
      failureType: "missing_step",
      count: 45,
      docUrl: "https://docs.example-auth.com/quickstart",
    },
    status: "draft",
    effort: "medium",
    provenance: "sample",
  },
  {
    id: "sug-5",
    vendorId: "fic_example_auth",
    target: "mcp_tool_description",
    targetRef: "set_credentials",
    signal: "routing",
    evidence: {
      confusionPair: ["set_credentials", "get_config"],
      confusionCount: 15,
    },
    currentText: "Sets credentials for the project.",
    proposedText:
      "Stores API credentials (client_id, client_secret) for an OAuth provider. Only needed during initial setup — not for per-request auth. If you need to read the current config, use get_config instead.",
    status: "draft",
    effort: "small",
    provenance: "sample",
  },
  {
    id: "sug-6",
    vendorId: "fic_example_auth",
    target: "docs_page",
    targetRef: "https://docs.example-auth.com/nextjs/quickstart",
    signal: "failure_cluster",
    evidence: {
      failureType: "dashboard_api_key",
      docUrl: "https://docs.example-auth.com/nextjs/quickstart",
    },
    currentText:
      "Before you install, create an API key in your dashboard and add it to .env.local.",
    proposedText:
      "To try it locally, run `npx @example-auth/nextjs init`. It creates a test key that works without an account and writes it to .env.local. Before you go live, create a production key in the dashboard (see Going to production).",
    status: "draft",
    effort: "small",
    provenance: "sample",
  },
]

// --- Generate AI traffic ---

const TRAFFIC_END = ROUND_DATES[ROUND_DATES.length - 1]
const TRAFFIC_DAYS = 180

const trafficSources: TrafficSource[] = [
  {
    vendorId: HERO,
    channel: "docs",
    status: "connected",
    sourceLabel: "Docs server logs",
    connectedAt: "2026-08-03T00:00:00.000Z",
    provenance: "sample",
  },
  {
    vendorId: HERO,
    channel: "remote_mcp",
    status: "connected",
    sourceLabel: "Remote MCP server logs",
    connectedAt: "2026-09-01T00:00:00.000Z",
    provenance: "sample",
  },
  {
    vendorId: HERO,
    channel: "api_signups",
    status: "not_connected",
    sourceLabel: "Sign-up webhook",
    provenance: "sample",
  },
  {
    vendorId: HERO,
    channel: "sdk_downloads",
    status: "connected",
    sourceLabel: "npm download counts",
    connectedAt: "2026-08-03T00:00:00.000Z",
    provenance: "sample",
  },
]

// Daily mean at the start of the window, growth over the window, weekend dip.
const trafficShapes: Record<string, { start: number; growth: number; weekend: number }> = {
  "docs/agent_visits": { start: 480, growth: 0.3, weekend: 0.75 },
  "docs/crawler_visits": { start: 1300, growth: 0.05, weekend: 1 },
  "remote_mcp/sessions": { start: 35, growth: 0.45, weekend: 0.7 },
  "remote_mcp/tool_calls": { start: 210, growth: 0.5, weekend: 0.7 },
  "sdk_downloads/downloads": { start: 900, growth: 0.1, weekend: 0.55 },
}

const traffic: TrafficPoint[] = []
const endDay = new Date(`${TRAFFIC_END}T00:00:00Z`).getTime()

for (const source of trafficSources) {
  if (source.status !== "connected") continue
  for (const metric of trafficMetrics[source.channel]) {
    const shape = trafficShapes[`${source.channel}/${metric}`]
    for (let d = TRAFFIC_DAYS - 1; d >= 0; d--) {
      const day = new Date(endDay - d * 86400000)
      if (day.toISOString() < source.connectedAt!) continue
      const progress = (TRAFFIC_DAYS - 1 - d) / (TRAFFIC_DAYS - 1)
      const weekday = day.getUTCDay()
      const weekendFactor = weekday === 0 || weekday === 6 ? shape.weekend : 1
      const noise = 1 + (rand() - 0.5) * 0.3
      traffic.push({
        vendorId: source.vendorId,
        channel: source.channel,
        date: day.toISOString().slice(0, 10),
        metric,
        value: Math.round(shape.start * (1 + shape.growth * progress) * weekendFactor * noise),
        provenance: "sample",
      })
    }
  }
}

// --- Write output ---

async function writeValidated<T>(
  outDir: string,
  file: string,
  rows: T[],
  schema: { parse: (d: unknown) => unknown }
) {
  rows.forEach((row) => schema.parse(row))
  await fs.writeFile(path.join(outDir, file), JSON.stringify(rows, null, 2))
}

async function main() {
  const outDir = path.join(process.cwd(), "data", "sample")
  await fs.mkdir(outDir, { recursive: true })

  await writeValidated(outDir, "vendors.json", vendors, VendorSchema)
  await writeValidated(outDir, "prompts.json", prompts, PromptSchema)
  await writeValidated(outDir, "runs.json", runs, RunSchema)
  await writeValidated(outDir, "tool-calls.json", toolCalls, ToolCallSchema)
  await writeValidated(outDir, "suggestions.json", suggestions, SuggestionSchema)
  await writeValidated(outDir, "traffic-sources.json", trafficSources, TrafficSourceSchema)
  await writeValidated(outDir, "traffic.json", traffic, TrafficPointSchema)

  console.log(`Generated:`)
  console.log(`  ${vendors.length} vendors`)
  console.log(`  ${prompts.length} prompts`)
  console.log(`  ${runs.length} runs in ${ROUND_DATES.length} test rounds`)
  console.log(`  ${toolCalls.length} tool calls`)
  console.log(`  ${suggestions.length} suggestions`)
  console.log(`  ${trafficSources.length} traffic sources, ${traffic.length} traffic rows`)
  console.log(`Output: ${outDir}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
