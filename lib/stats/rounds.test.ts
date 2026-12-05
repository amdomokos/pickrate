import { describe, it, expect } from "vitest"
import {
  biggestFunnelDrop,
  compareRates,
  funnelFromRuns,
  groupByTestRound,
  modelsAddedOverTime,
  passKForVendor,
  pickSourceShares,
  shownRoundIndex,
  testRoundDate,
} from "./rounds"
import { pickRateAny, wilsonInterval } from "./index"
import type { Run } from "../data/types"

const ME = "fic_example_auth"

let nextId = 0
function run(overrides: Partial<Run> = {}): Run {
  return {
    id: `r${nextId++}`,
    createdAt: "2026-11-16T01:00:00.000Z",
    category: "auth",
    promptId: "p1",
    model: "claude-sonnet-4",
    harness: "claude-code",
    mode: "agent",
    pickedVendorId: ME,
    pickSource: "docs",
    setupOk: true,
    working: true,
    tokensIn: 1000,
    tokensOut: 100,
    costUsd: 0.01,
    durationSec: 30,
    provenance: "sample",
    datasetVersion: "test",
    ...overrides,
  }
}

describe("testRoundDate / groupByTestRound", () => {
  it("uses the UTC date of createdAt", () => {
    expect(testRoundDate("2026-11-16T23:59:00.000Z")).toBe("2026-11-16")
  })

  it("groups runs by date, oldest round first", () => {
    const rounds = groupByTestRound([
      run({ createdAt: "2026-11-16T02:00:00.000Z" }),
      run({ createdAt: "2026-11-09T05:00:00.000Z" }),
      run({ createdAt: "2026-11-16T09:00:00.000Z" }),
    ])
    expect(rounds.map((r) => [r.date, r.runs.length])).toEqual([
      ["2026-11-09", 1],
      ["2026-11-16", 2],
    ])
  })

  it("returns no rounds for no runs", () => {
    expect(groupByTestRound([])).toEqual([])
  })
})

describe("compareRates", () => {
  it("labels a 20-point rise at n=200 as a real change", () => {
    const diff = compareRates(wilsonInterval(120, 200), wilsonInterval(80, 200))
    expect(diff.delta).toBeCloseTo(0.2, 10)
    expect(diff.label).toBe("Real change")
  })

  it("labels a 3-point move at n=100 as within normal variation", () => {
    const diff = compareRates(wilsonInterval(33, 100), wilsonInterval(30, 100))
    expect(diff.label).toBe("Within normal variation")
  })
})

describe("modelsAddedOverTime", () => {
  it("lists models that first appear after the first round", () => {
    const rounds = groupByTestRound([
      run({ createdAt: "2026-10-19T00:00:00.000Z", model: "a" }),
      run({ createdAt: "2026-10-26T00:00:00.000Z", model: "a" }),
      run({ createdAt: "2026-10-26T00:00:00.000Z", model: "b" }),
      run({ createdAt: "2026-11-02T00:00:00.000Z", model: "b" }),
    ])
    expect(modelsAddedOverTime(rounds)).toEqual([
      { date: "2026-10-26", model: "b" },
    ])
  })
})

describe("funnelFromRuns", () => {
  const gateway = { shortlist: [ME, "fic_competitor_a"], pickSource: "gateway" as const }
  const runs = [
    // Picked, set up, working
    run(gateway),
    // Picked, set up, not working
    run({ ...gateway, working: false, failureType: "missing_step" }),
    // Picked, setup failed
    run({ ...gateway, setupOk: false, working: false, failureType: "missing_step" }),
    // Shortlisted but another product picked
    run({ ...gateway, pickedVendorId: "fic_competitor_a" }),
    // Not in the shortlist; agent built its own
    run({ shortlist: ["fic_competitor_a"], pickSource: "gateway", pickedVendorId: "built_own" }),
    // No shortlist: left out, even when the product was picked
    run(),
    run({ pickedVendorId: "built_own" }),
    // Memory and forced runs are left out
    run({ mode: "memory", setupOk: null, working: null }),
    run({ mode: "forced", forcedVendorId: ME, pickSource: undefined }),
  ]

  it("counts each stage as a share of gateway searches", () => {
    const { stages, n } = funnelFromRuns(runs, ME)
    expect(n).toBe(5)
    expect(stages.map((s) => [s.name, s.count])).toEqual([
      ["Found", 4],
      ["Chosen", 3],
      ["Set up", 2],
      ["Working", 1],
    ])
    expect(stages[0].rate).toBeCloseTo(0.8, 10)
  })

  it("finds the biggest drop between adjacent stages", () => {
    expect(
      biggestFunnelDrop([
        { name: "Found", count: 72, rate: 0.72 },
        { name: "Chosen", count: 31, rate: 0.31 },
        { name: "Set up", count: 28, rate: 0.28 },
        { name: "Working", count: 25, rate: 0.25 },
      ])
    ).toEqual({ from: "Found", to: "Chosen", drop: 0.72 - 0.31 })
  })

  it("returns null for an empty funnel", () => {
    expect(biggestFunnelDrop([])).toBeNull()
  })
})

describe("pickSourceShares", () => {
  it("counts sources over the product's picks only", () => {
    const { n, rows } = pickSourceShares(
      [
        run({ pickSource: "memory" }),
        run({ pickSource: "memory" }),
        run({ pickSource: "web" }),
        run({ pickSource: "gateway" }),
        run({ pickedVendorId: "fic_competitor_a", pickSource: "docs" }),
        run({ mode: "forced", forcedVendorId: ME, pickSource: undefined }),
      ],
      ME
    )
    expect(n).toBe(4)
    expect(rows).toEqual([
      { source: "memory", count: 2, share: 0.5 },
      { source: "web", count: 1, share: 0.25 },
      { source: "docs", count: 0, share: 0 },
      { source: "gateway", count: 1, share: 0.25 },
    ])
  })
})

describe("passKForVendor", () => {
  it("averages C(c,k)/C(n,k) over prompts with at least k tested runs", () => {
    const runs = [
      // p1: 4 tries, 3 successes → C(3,3)/C(4,3) = 1/4
      run({ promptId: "p1" }),
      run({ promptId: "p1" }),
      run({ promptId: "p1" }),
      run({ promptId: "p1", working: false, failureType: "timeout" }),
      // p2: 3 tries, 3 successes → 1
      run({ promptId: "p2" }),
      run({ promptId: "p2" }),
      run({ promptId: "p2" }),
      // p3: 2 tries → skipped for k = 3
      run({ promptId: "p3" }),
      run({ promptId: "p3" }),
      // Untested and other-vendor runs are ignored
      run({ promptId: "p1", mode: "memory", setupOk: null, working: null }),
      run({ promptId: "p1", pickedVendorId: "fic_competitor_a", working: false }),
    ]
    const result = passKForVendor(runs, ME, 3)
    expect(result.prompts).toBe(2)
    expect(result.value).toBeCloseTo((0.25 + 1) / 2, 10)
  })

  it("returns null when no prompt has k tested runs", () => {
    expect(passKForVendor([run(), run()], ME, 3).value).toBeNull()
  })
})

describe("pickRateAny", () => {
  it("counts non-forced runs that picked any vendor in the set", () => {
    const rate = pickRateAny(
      [
        run({ pickedVendorId: "a" }),
        run({ pickedVendorId: "b" }),
        run({ pickedVendorId: "c" }),
        run({ pickedVendorId: "a", mode: "forced", forcedVendorId: "a" }),
      ],
      ["a", "b"]
    )
    expect(rate.successes).toBe(2)
    expect(rate.n).toBe(3)
  })
})

describe("shownRoundIndex", () => {
  const rounds = groupByTestRound([
    run({ createdAt: "2026-11-02T00:00:00.000Z" }),
    run({ createdAt: "2026-11-09T00:00:00.000Z" }),
    run({ createdAt: "2026-11-16T00:00:00.000Z" }),
  ])

  it("finds the round on the given date", () => {
    expect(shownRoundIndex(rounds, "2026-11-09")).toBe(1)
  })

  it("falls back to the latest round", () => {
    expect(shownRoundIndex(rounds, null)).toBe(2)
    expect(shownRoundIndex(rounds, "2026-01-01")).toBe(2)
  })

  it("returns -1 with no rounds", () => {
    expect(shownRoundIndex([], null)).toBe(-1)
  })
})
