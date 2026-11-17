import { z } from "zod"

// --- Vendor id helpers ---

export function isFictional(vendorId: string): boolean {
  return vendorId.startsWith("fic_")
}

const specialVendorIds = ["built_own", "other"] as const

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

export const RunSchema = z
  .object({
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
    setupOk: z.boolean(),
    working: z.boolean(),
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
  .refine(
    (r) => {
      if (r.provenance === "sample") {
        return (
          isFictional(r.pickedVendorId) ||
          specialVendorIds.includes(r.pickedVendorId as any)
        )
      }
      return true
    },
    { message: "Sample runs may only reference fictional vendors, built_own, or other" }
  )
  .refine(
    (r) => (r.mode === "forced") === !!r.forcedVendorId,
    { message: "forcedVendorId must be set iff mode is forced" }
  )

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
  capturedAt: z.string(),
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

export const SuggestionSchema = z.object({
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
  evidence: z.record(z.unknown()),
  currentText: z.string().optional(),
  proposedText: z.string().optional(),
  status: z.enum(["draft", "testing", "verified", "rejected"]),
  lift: LiftSchema.optional(),
  effort: z.enum(["small", "medium", "large"]),
  provenance: Provenance,
})

// --- Inferred types ---

export type Vendor = z.infer<typeof VendorSchema>
export type Prompt = z.infer<typeof PromptSchema>
export type Run = z.output<typeof RunSchema>
export type ToolCall = z.infer<typeof ToolCallSchema>
export type DescriptionScore = z.infer<typeof DescriptionScoreSchema>
export type Suggestion = z.infer<typeof SuggestionSchema>
export type Lift = z.infer<typeof LiftSchema>

// --- Filter types for the data layer ---

export interface RunFilter {
  category?: string
  vendorId?: string
  model?: string
  mode?: Run["mode"]
  harness?: string
  provenance?: string
  datasetVersion?: string
}

export interface ToolCallFilter {
  runId?: string
  server?: string
  tool?: string
}
