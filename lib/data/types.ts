import { z } from "zod"
import { isAllowedSampleVendor, specialVendorIds } from "./ids"

export { isFictional, isAllowedSampleVendor, specialVendorIds } from "./ids"

// --- Schemas ---

export const VendorSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  npmPackages: z.array(z.string()).default([]),
  docsUrl: z.string().url().optional(),
  mcpServerUrl: z.string().url().optional(),
  repoUrl: z.string().url().optional(),
})

export const PromptSchema = z.object({
  id: z.string(),
  category: z.string(),
  text: z.string(),
  framework: z.enum(["nextjs", "express", "fastify", "remix", "astro", "sveltekit"]),
  source: z.enum(["handwritten", "public"]),
})

export const Provenance = z.enum(["sample", "public", "measured"])

export const RunBaseSchema = z.object({
  id: z.string(),
  createdAt: z.string().datetime(),
  category: z.string(),
  promptId: z.string(),
  model: z.string(),
  harness: z.enum(["claude-code", "codex", "api-memory", "gateway-sim"]),
  mode: z.enum(["memory", "agent", "forced"]),
  forcedVendorId: z.string().optional(),
  shortlist: z.array(z.string()).optional(),
  pickedVendorId: z.string(),
  pickSource: z.enum(["memory", "web", "docs", "gateway"]).optional(),
  setupOk: z.boolean().nullable(),
  working: z.boolean().nullable(),
  failureType: z.string().optional(),
  tokensIn: z.number().int().nonnegative(),
  tokensOut: z.number().int().nonnegative(),
  costUsd: z.number().nonnegative(),
  durationSec: z.number().nonnegative(),
  vendorVersion: z.string().optional(),
  modelReleaseTag: z.string().optional(),
  traceUrl: z.string().url().optional(),
  provenance: Provenance,
  datasetVersion: z.string(),
})

export const RunSchema = RunBaseSchema.superRefine((r, ctx) => {
  // forcedVendorId iff mode is forced
  if ((r.mode === "forced") !== !!r.forcedVendorId) {
    ctx.addIssue({
      code: "custom",
      message: "forcedVendorId must be set iff mode is forced",
      path: ["forcedVendorId"],
    })
  }

  // Sample provenance: all vendor references must be fictional or special
  if (r.provenance === "sample") {
    if (!isAllowedSampleVendor(r.pickedVendorId)) {
      ctx.addIssue({
        code: "custom",
        message: "Sample runs may only reference fictional vendors, built_own, or other in pickedVendorId",
        path: ["pickedVendorId"],
      })
    }
    if (r.forcedVendorId && !isAllowedSampleVendor(r.forcedVendorId)) {
      ctx.addIssue({
        code: "custom",
        message: "Sample runs may only reference fictional vendors, built_own, or other in forcedVendorId",
        path: ["forcedVendorId"],
      })
    }
    if (r.shortlist) {
      for (let i = 0; i < r.shortlist.length; i++) {
        if (!isAllowedSampleVendor(r.shortlist[i])) {
          ctx.addIssue({
            code: "custom",
            message: `Sample runs may only reference fictional vendors, built_own, or other in shortlist[${i}]`,
            path: ["shortlist", i],
          })
        }
      }
    }
  }

  // Memory-mode runs must have null setupOk and working
  if (r.mode === "memory") {
    if (r.setupOk !== null) {
      ctx.addIssue({
        code: "custom",
        message: "Memory-mode runs must have setupOk = null (not tested)",
        path: ["setupOk"],
      })
    }
    if (r.working !== null) {
      ctx.addIssue({
        code: "custom",
        message: "Memory-mode runs must have working = null (not tested)",
        path: ["working"],
      })
    }
  }

  // working cannot be true when setupOk is false
  if (r.working === true && r.setupOk === false) {
    ctx.addIssue({
      code: "custom",
      message: "working cannot be true when setupOk is false",
      path: ["working"],
    })
  }

  // When shortlist exists, pickedVendorId must be in it (unless built_own or other)
  if (
    r.shortlist &&
    r.shortlist.length > 0 &&
    !(specialVendorIds as readonly string[]).includes(r.pickedVendorId) &&
    !r.shortlist.includes(r.pickedVendorId)
  ) {
    ctx.addIssue({
      code: "custom",
      message: "pickedVendorId must be in shortlist (unless built_own or other)",
      path: ["pickedVendorId"],
    })
  }

  // failureType may only be set when working is not true
  if (r.failureType && r.working === true) {
    ctx.addIssue({
      code: "custom",
      message: "failureType may only be set when working is not true",
      path: ["failureType"],
    })
  }
})

export const ToolCallSchema = z.object({
  runId: z.string(),
  seq: z.number().int().nonnegative(),
  server: z.string(),
  tool: z.string(),
  argsValid: z.boolean(),
  ok: z.boolean(),
  errorKind: z.string().optional(),
  latencyMs: z.number().nonnegative().optional(),
  provenance: Provenance,
})

export const DescriptionScoreSchema = z.object({
  server: z.string(),
  tool: z.string(),
  description: z.string(),
  score: z.number().min(0).max(100),
  missingPoints: z.array(z.string()),
  source: z.string(),
  sourceUrl: z.string().url().optional(),
  capturedAt: z.string().datetime(),
  provenance: Provenance,
})

export const LiftSchema = z.object({
  metric: z.string(),
  before: z.number(),
  after: z.number(),
  delta: z.number(),
  ciLow: z.number(),
  ciHigh: z.number(),
  nBefore: z.number().int(),
  nAfter: z.number().int(),
})

const SuggestionBaseSchema = z.object({
  id: z.string(),
  vendorId: z.string(),
  target: z.enum([
    "mcp_tool_description",
    "docs_page",
    "readme",
    "llms_txt",
    "openapi",
  ]),
  targetRef: z.string(),
  signal: z.enum(["static", "routing", "failure_cluster"]),
  evidence: z.record(z.string(), z.unknown()),
  currentText: z.string().optional(),
  proposedText: z.string().optional(),
  status: z.enum(["draft", "testing", "verified", "rejected"]),
  lift: LiftSchema.optional(),
  effort: z.enum(["small", "medium", "large"]),
  provenance: Provenance,
})

export const SuggestionSchema = SuggestionBaseSchema.superRefine((s, ctx) => {
  // Verified suggestions must have lift
  if (s.status === "verified" && !s.lift) {
    ctx.addIssue({
      code: "custom",
      message: "Verified suggestions must have lift data",
      path: ["lift"],
    })
  }

  // Sample suggestions must use fictional vendor ids
  if (s.provenance === "sample" && !isAllowedSampleVendor(s.vendorId)) {
    ctx.addIssue({
      code: "custom",
      message: "Sample suggestions may only reference fictional vendors, built_own, or other",
      path: ["vendorId"],
    })
  }
})

// --- AI traffic ---

export const TrafficChannel = z.enum([
  "docs",
  "remote_mcp",
  "api_signups",
  "sdk_downloads",
])

// Metrics each channel may report. The first one is the channel's headline metric.
export const trafficMetrics = {
  docs: ["agent_visits", "crawler_visits"],
  remote_mcp: ["sessions", "tool_calls"],
  api_signups: ["agent_signups"],
  sdk_downloads: ["downloads"],
} as const satisfies Record<z.infer<typeof TrafficChannel>, readonly string[]>

export const TrafficSourceSchema = z
  .object({
    vendorId: z.string(),
    channel: TrafficChannel,
    status: z.enum(["connected", "not_connected"]),
    sourceLabel: z.string(),
    connectedAt: z.string().datetime().optional(),
    provenance: Provenance,
  })
  .superRefine((s, ctx) => {
    if ((s.status === "connected") !== !!s.connectedAt) {
      ctx.addIssue({
        code: "custom",
        message: "connectedAt must be set iff status is connected",
        path: ["connectedAt"],
      })
    }
    if (s.provenance === "sample" && !isAllowedSampleVendor(s.vendorId)) {
      ctx.addIssue({
        code: "custom",
        message: "Sample traffic sources may only reference fictional vendors",
        path: ["vendorId"],
      })
    }
  })

// One row per vendor × channel × metric × day.
export const TrafficPointSchema = z
  .object({
    vendorId: z.string(),
    channel: TrafficChannel,
    date: z.string().date(),
    metric: z.string(),
    value: z.number().int().nonnegative(),
    provenance: Provenance,
  })
  .superRefine((p, ctx) => {
    if (!(trafficMetrics[p.channel] as readonly string[]).includes(p.metric)) {
      ctx.addIssue({
        code: "custom",
        message: `Metric "${p.metric}" is not reported by channel "${p.channel}"`,
        path: ["metric"],
      })
    }
    if (p.provenance === "sample" && !isAllowedSampleVendor(p.vendorId)) {
      ctx.addIssue({
        code: "custom",
        message: "Sample traffic may only reference fictional vendors",
        path: ["vendorId"],
      })
    }
  })

// --- Inferred types ---

export type Vendor = z.infer<typeof VendorSchema>
export type Prompt = z.infer<typeof PromptSchema>
export type Run = z.output<typeof RunSchema>
export type ToolCall = z.infer<typeof ToolCallSchema>
export type DescriptionScore = z.infer<typeof DescriptionScoreSchema>
export type Suggestion = z.infer<typeof SuggestionSchema>
export type Lift = z.infer<typeof LiftSchema>
export type ProvenanceKind = z.infer<typeof Provenance>
export type TrafficChannel = z.infer<typeof TrafficChannel>
export type TrafficSource = z.infer<typeof TrafficSourceSchema>
export type TrafficPoint = z.infer<typeof TrafficPointSchema>

// --- Filter types (typed from schemas) ---

export interface RunFilter {
  category?: string
  pickedVendorId?: string
  model?: string
  mode?: Run["mode"]
  harness?: Run["harness"]
  provenance?: ProvenanceKind
  datasetVersion?: string
}

export interface ToolCallFilter {
  runId?: string
  server?: string
  tool?: string
}
