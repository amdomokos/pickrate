import { describe, it, expect } from "vitest"
import { RunSchema, SuggestionSchema } from "./types"

function makeRun(overrides: Record<string, unknown> = {}) {
  return {
    id: "test-run-1",
    createdAt: "2026-10-15T00:00:00.000Z",
    category: "auth",
    promptId: "prompt-1",
    model: "claude-sonnet-4",
    harness: "claude-code",
    mode: "agent",
    pickedVendorId: "fic_example_auth",
    pickSource: "docs",
    setupOk: true,
    working: true,
    tokensIn: 5000,
    tokensOut: 1500,
    costUsd: 0.05,
    durationSec: 45.0,
    provenance: "sample",
    datasetVersion: "test-v1",
    ...overrides,
  }
}

function makeSuggestion(overrides: Record<string, unknown> = {}) {
  return {
    id: "sug-1",
    vendorId: "fic_example_auth",
    target: "mcp_tool_description",
    targetRef: "create_user",
    signal: "static",
    evidence: { score: 35 },
    status: "draft",
    effort: "small",
    provenance: "sample",
    ...overrides,
  }
}

function getIssues(schema: { safeParse: (d: unknown) => any }, data: unknown): string[] {
  const result = schema.safeParse(data)
  if (result.success) return []
  return result.error.issues.map((i: any) => i.message)
}

describe("RunSchema validation", () => {
  it("accepts a valid sample run with fic_ vendors", () => {
    expect(() => RunSchema.parse(makeRun())).not.toThrow()
  })

  it("rejects sample run with real pickedVendorId", () => {
    const issues = getIssues(RunSchema, makeRun({ pickedVendorId: "clerk" }))
    expect(issues.some((m) => m.includes("pickedVendorId"))).toBe(true)
  })

  it("rejects sample run with real vendor in shortlist", () => {
    const issues = getIssues(
      RunSchema,
      makeRun({ shortlist: ["clerk", "fic_example_auth"] })
    )
    expect(issues.some((m) => m.includes("shortlist"))).toBe(true)
  })

  it("rejects sample run with real forcedVendorId", () => {
    const issues = getIssues(
      RunSchema,
      makeRun({ mode: "forced", forcedVendorId: "auth0" })
    )
    expect(issues.some((m) => m.includes("forcedVendorId"))).toBe(true)
  })

  it("accepts sample run with built_own and other", () => {
    expect(() =>
      RunSchema.parse(makeRun({ pickedVendorId: "built_own", working: false, failureType: "timeout" }))
    ).not.toThrow()
    expect(() =>
      RunSchema.parse(makeRun({ pickedVendorId: "other", working: false, failureType: "timeout" }))
    ).not.toThrow()
  })

  it("rejects memory-mode run with working: true", () => {
    const issues = getIssues(
      RunSchema,
      makeRun({ mode: "memory", setupOk: true, working: true })
    )
    expect(issues.some((m) => m.includes("Memory-mode"))).toBe(true)
  })

  it("accepts memory-mode run with null setupOk and working", () => {
    expect(() =>
      RunSchema.parse(makeRun({ mode: "memory", setupOk: null, working: null }))
    ).not.toThrow()
  })

  it("rejects working: true with setupOk: false", () => {
    const issues = getIssues(RunSchema, makeRun({ setupOk: false, working: true }))
    expect(issues.some((m) => m.includes("setupOk is false"))).toBe(true)
  })

  it("rejects pickedVendorId not in shortlist", () => {
    const issues = getIssues(
      RunSchema,
      makeRun({
        pickedVendorId: "fic_competitor_c",
        shortlist: ["fic_example_auth", "fic_competitor_a"],
      })
    )
    expect(issues.some((m) => m.includes("shortlist"))).toBe(true)
  })

  it("allows built_own even when not in shortlist", () => {
    expect(() =>
      RunSchema.parse(
        makeRun({
          pickedVendorId: "built_own",
          shortlist: ["fic_example_auth", "fic_competitor_a"],
          working: false,
          failureType: "timeout",
        })
      )
    ).not.toThrow()
  })

  it("rejects failureType on a working run", () => {
    const issues = getIssues(
      RunSchema,
      makeRun({ working: true, setupOk: true, failureType: "wrong_param" })
    )
    expect(issues.some((m) => m.includes("failureType"))).toBe(true)
  })

  it("rejects forced mode without forcedVendorId", () => {
    const issues = getIssues(RunSchema, makeRun({ mode: "forced" }))
    expect(issues.some((m) => m.includes("forcedVendorId"))).toBe(true)
  })

  it("reports ALL problems at once, not just the first", () => {
    const issues = getIssues(
      RunSchema,
      makeRun({
        mode: "forced",
        // missing forcedVendorId
        pickedVendorId: "clerk", // real vendor in sample
        setupOk: false,
        working: true, // working but not setup
        failureType: "bug", // failureType on working
      })
    )
    // Should have at least 4 distinct issues
    expect(issues.length).toBeGreaterThanOrEqual(4)
  })
})

describe("SuggestionSchema validation", () => {
  it("rejects verified suggestion without lift", () => {
    const issues = getIssues(SuggestionSchema, makeSuggestion({ status: "verified" }))
    expect(issues.some((m) => m.includes("lift"))).toBe(true)
  })

  it("rejects sample suggestion with real vendorId", () => {
    const issues = getIssues(SuggestionSchema, makeSuggestion({ vendorId: "supabase" }))
    expect(issues.some((m) => m.includes("Sample suggestions"))).toBe(true)
  })

  it("accepts verified suggestion with lift", () => {
    expect(() =>
      SuggestionSchema.parse(
        makeSuggestion({
          status: "verified",
          lift: {
            metric: "success_rate",
            before: 0.6,
            after: 0.75,
            delta: 0.15,
            ciLow: 0.05,
            ciHigh: 0.25,
            nBefore: 100,
            nAfter: 100,
          },
        })
      )
    ).not.toThrow()
  })
})
