/**
 * Seeded sample-data generator → data/sample/
 *
 * Run: npx tsx scripts/gen-sample.ts
 */

import fs from "fs/promises"
import path from "path"
import {
  VendorSchema,
  PromptSchema,
  RunSchema,
  ToolCallSchema,
  SuggestionSchema,
  type Vendor,
  type Prompt,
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

function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)]
}

function uuid(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (rand() * 16) | 0
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16)
  })
}

// --- Configuration ---

const CATEGORY = "auth"
const DATASET_VERSION = "sample-v1"
const MODELS = ["claude-sonnet-4", "gpt-4.1", "gemini-2.5-pro"] as const
const HARNESSES = ["claude-code", "codex", "api-memory"] as const
const FRAMEWORKS = ["nextjs", "express"] as const
const RUNS_PER_MODEL = 400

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

// True underlying rates per vendor×model: { pickRate, successRate | pickedAndWorking }
// These are the "ground truth" the sample generator draws from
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
  },
  fic_competitor_a: {
    "claude-sonnet-4": { pickRate: 0.22, successGivenPick: 0.65, setupGivenPick: 0.80 },
    "gpt-4.1": { pickRate: 0.25, successGivenPick: 0.60, setupGivenPick: 0.76 },
    "gemini-2.5-pro": { pickRate: 0.24, successGivenPick: 0.62, setupGivenPick: 0.78 },
  },
  fic_competitor_b: {
    "claude-sonnet-4": { pickRate: 0.12, successGivenPick: 0.55, setupGivenPick: 0.72 },
    "gpt-4.1": { pickRate: 0.14, successGivenPick: 0.50, setupGivenPick: 0.68 },
    "gemini-2.5-pro": { pickRate: 0.13, successGivenPick: 0.52, setupGivenPick: 0.70 },
  },
  fic_competitor_c: {
    "claude-sonnet-4": { pickRate: 0.08, successGivenPick: 0.45, setupGivenPick: 0.60 },
    "gpt-4.1": { pickRate: 0.07, successGivenPick: 0.42, setupGivenPick: 0.58 },
    "gemini-2.5-pro": { pickRate: 0.09, successGivenPick: 0.40, setupGivenPick: 0.55 },
  },
  built_own: {
    "claude-sonnet-4": { pickRate: 0.18, successGivenPick: 0.30, setupGivenPick: 0.50 },
    "gpt-4.1": { pickRate: 0.19, successGivenPick: 0.28, setupGivenPick: 0.48 },
    "gemini-2.5-pro": { pickRate: 0.20, successGivenPick: 0.25, setupGivenPick: 0.45 },
  },
  other: {
    "claude-sonnet-4": { pickRate: 0.05, successGivenPick: 0.40, setupGivenPick: 0.60 },
    "gpt-4.1": { pickRate: 0.05, successGivenPick: 0.38, setupGivenPick: 0.58 },
    "gemini-2.5-pro": { pickRate: 0.06, successGivenPick: 0.35, setupGivenPick: 0.55 },
  },
}

const failureTypes = [
  "dashboard_api_key",
  "outdated_docs",
  "missing_step",
  "wrong_param",
  "version_mismatch",
  "timeout",
  "auth_config_error",
]

const pickSources: Array<"memory" | "web" | "docs" | "gateway"> = [
  "memory", "memory", "memory",
  "web", "web",
  "docs", "docs", "docs", "docs",
  "gateway",
]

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

interface RunInput {
  id: string
  createdAt: string
  category: string
  promptId: string
  model: string
  harness: string
  mode: "memory" | "agent" | "forced"
  forcedVendorId?: string
  shortlist?: string[]
  pickedVendorId: string
  pickSource?: "memory" | "web" | "docs" | "gateway"
  setupOk: boolean | null
  working: boolean | null
  failureType?: string
  tokensIn: number
  tokensOut: number
  costUsd: number
  durationSec: number
  provenance: "sample"
  datasetVersion: string
}

const runs: RunInput[] = []
const toolCalls: Array<{
  runId: string
  seq: number
  server: string
  tool: string
  argsValid: boolean
  ok: boolean
  errorKind?: string
  latencyMs: number
  provenance: "sample"
}> = []

const baseDate = new Date("2026-10-15T00:00:00Z")

for (const model of MODELS) {
  for (let i = 0; i < RUNS_PER_MODEL; i++) {
    // Pick a vendor based on the rates
    const r = rand()
    let cumulative = 0
    let pickedVendorId = "other"
    for (const v of vendors) {
      const vr = rates[v.id]?.[model]
      if (!vr) continue
      cumulative += vr.pickRate
      if (r < cumulative) {
        pickedVendorId = v.id
        break
      }
    }

    const vRates = rates[pickedVendorId]?.[model] ?? {
      pickRate: 0.05,
      successGivenPick: 0.4,
      setupGivenPick: 0.6,
    }

    const createdAt = new Date(
      baseDate.getTime() + (i + MODELS.indexOf(model) * RUNS_PER_MODEL) * 60000
    ).toISOString()

    const mode = i < RUNS_PER_MODEL * 0.6
      ? "agent" as const
      : i < RUNS_PER_MODEL * 0.8
        ? "memory" as const
        : "forced" as const

    const isForced = mode === "forced"
    const isMemory = mode === "memory"

    // Memory-mode runs are not tested
    const setupOk: boolean | null = isMemory ? null : rand() < vRates.setupGivenPick
    const working: boolean | null = isMemory ? null : (setupOk === true && rand() < vRates.successGivenPick)
    const failureType = working === false ? pick(failureTypes) : undefined
    const prompt = pick(prompts)
    const harness = pick([...HARNESSES])
    const tokensIn = 2000 + Math.floor(rand() * 8000)
    const tokensOut = 500 + Math.floor(rand() * 3000)

    const runId = uuid()

    const run: RunInput = {
      id: runId,
      createdAt,
      category: CATEGORY,
      promptId: prompt.id,
      model,
      harness,
      mode,
      pickedVendorId,
      pickSource: isForced ? undefined : pick(pickSources),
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

    if (isForced) {
      run.forcedVendorId = pickedVendorId
    }

    // Gateway shortlist for ~30% of agent runs
    if (mode === "agent" && rand() < 0.3) {
      const shortlist = ["fic_example_auth", "fic_competitor_a", "fic_competitor_b"]
      if (rand() < 0.5) shortlist.push("fic_competitor_c")
      if (rand() < 0.3) shortlist.push("built_own")
      // Ensure pickedVendorId is in shortlist (unless built_own/other)
      if (
        pickedVendorId !== "built_own" &&
        pickedVendorId !== "other" &&
        !shortlist.includes(pickedVendorId)
      ) {
        shortlist.push(pickedVendorId)
      }
      run.shortlist = shortlist
    }

    runs.push(run)

    // Generate 1–5 tool calls per run
    const numCalls = 1 + Math.floor(rand() * 5)
    const servers = ["auth-server", "db-server", "config-server"]
    const tools = ["create_user", "verify_token", "get_config", "set_credentials", "list_sessions"]

    for (let seq = 0; seq < numCalls; seq++) {
      const argsValid = rand() < 0.85
      const ok = argsValid && rand() < 0.80

      toolCalls.push({
        runId,
        seq,
        server: pick(servers),
        tool: pick(tools),
        argsValid,
        ok,
        errorKind: !ok ? pick(["invalid_args", "timeout", "auth_error", "not_found"]) : undefined,
        latencyMs: parseFloat((50 + rand() * 2000).toFixed(0)),
        provenance: "sample",
      })
    }
  }
}

// --- Generate suggestions ---

const suggestions = [
  {
    id: "sug-1",
    vendorId: "fic_example_auth",
    target: "mcp_tool_description" as const,
    targetRef: "create_user",
    signal: "static" as const,
    evidence: { score: 35, missingPoints: ["when to use", "limitations", "examples"] },
    currentText: "Creates a new user account.",
    proposedText:
      "Creates a new user account with email and password. Use this when implementing signup flows. Requires email (string) and password (string, min 8 chars). Returns the user object with id and created_at. Does not send a verification email — call send_verification separately.",
    status: "draft" as const,
    effort: "small" as const,
    provenance: "sample" as const,
  },
  {
    id: "sug-2",
    vendorId: "fic_example_auth",
    target: "mcp_tool_description" as const,
    targetRef: "verify_token",
    signal: "failure_cluster" as const,
    evidence: {
      failureType: "wrong_param",
      count: 23,
      exampleRunIds: [runs[0]?.id, runs[5]?.id],
    },
    currentText: "Verifies a token.",
    proposedText:
      "Verifies a JWT access token and returns the decoded payload. Pass the raw Bearer token string (without the 'Bearer ' prefix). Returns { sub, email, exp } on success, or throws TOKEN_EXPIRED / TOKEN_INVALID.",
    status: "draft" as const,
    effort: "small" as const,
    provenance: "sample" as const,
  },
  {
    id: "sug-3",
    vendorId: "fic_example_auth",
    target: "mcp_tool_description" as const,
    targetRef: "get_config",
    signal: "routing" as const,
    evidence: {
      neverCalledRate: 0.72,
      totalRuns: 180,
    },
    currentText: "Gets configuration.",
    proposedText:
      "Returns the auth configuration for the current project, including allowed OAuth providers, session duration, and redirect URLs. Use this before calling create_user or verify_token to check which auth methods are enabled.",
    status: "draft" as const,
    effort: "small" as const,
    provenance: "sample" as const,
  },
  {
    id: "sug-4",
    vendorId: "fic_example_auth",
    target: "docs_page" as const,
    targetRef: "https://docs.example-auth.com/quickstart",
    signal: "failure_cluster" as const,
    evidence: {
      failureType: "missing_step",
      count: 45,
      docUrl: "https://docs.example-auth.com/quickstart",
    },
    currentText: undefined,
    proposedText: undefined,
    status: "draft" as const,
    effort: "medium" as const,
    provenance: "sample" as const,
  },
  {
    id: "sug-5",
    vendorId: "fic_example_auth",
    target: "mcp_tool_description" as const,
    targetRef: "set_credentials",
    signal: "routing" as const,
    evidence: {
      confusionPair: ["set_credentials", "get_config"],
      confusionCount: 15,
    },
    currentText: "Sets credentials for the project.",
    proposedText:
      "Stores API credentials (client_id, client_secret) for an OAuth provider. Only needed during initial setup — not for per-request auth. If you need to read the current config, use get_config instead.",
    status: "draft" as const,
    effort: "small" as const,
    provenance: "sample" as const,
  },
]

// --- Write output ---

async function main() {
  const outDir = path.join(process.cwd(), "data", "sample")
  await fs.mkdir(outDir, { recursive: true })

  // Validate a sample before writing
  VendorSchema.parse(vendors[0])
  PromptSchema.parse(prompts[0])
  RunSchema.parse(runs[0])
  ToolCallSchema.parse(toolCalls[0])
  SuggestionSchema.parse(suggestions[0])

  await fs.writeFile(
    path.join(outDir, "vendors.json"),
    JSON.stringify(vendors, null, 2)
  )
  await fs.writeFile(
    path.join(outDir, "prompts.json"),
    JSON.stringify(prompts, null, 2)
  )
  await fs.writeFile(
    path.join(outDir, "runs.json"),
    JSON.stringify(runs, null, 2)
  )
  await fs.writeFile(
    path.join(outDir, "tool-calls.json"),
    JSON.stringify(toolCalls, null, 2)
  )
  await fs.writeFile(
    path.join(outDir, "suggestions.json"),
    JSON.stringify(suggestions, null, 2)
  )

  console.log(`Generated:`)
  console.log(`  ${vendors.length} vendors`)
  console.log(`  ${prompts.length} prompts`)
  console.log(`  ${runs.length} runs`)
  console.log(`  ${toolCalls.length} tool calls`)
  console.log(`  ${suggestions.length} suggestions`)
  console.log(`Output: ${outDir}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
