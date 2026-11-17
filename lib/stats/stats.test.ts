import { describe, it, expect } from "vitest"
import {
  wilsonInterval,
  newcombeInterval,
  headToHead,
  bradleyTerry,
  passAtK,
  computeFunnel,
  successRate,
  pickRate,
  buildRate,
  topFiveRate,
} from "./index"
import type { Run } from "../data/types"

// --- Shared test run factory ---

const baseRun: Omit<Run, "id" | "setupOk" | "working"> = {
  createdAt: "2026-10-15T00:00:00.000Z",
  category: "auth",
  promptId: "p1",
  model: "claude-sonnet-4",
  harness: "claude-code",
  mode: "agent",
  pickedVendorId: "fic_example_auth",
  pickSource: "docs",
  tokensIn: 5000,
  tokensOut: 1500,
  costUsd: 0.05,
  durationSec: 45,
  provenance: "sample",
  datasetVersion: "v1",
}

function run(id: string, overrides: Partial<Run> = {}): Run {
  return { ...baseRun, id, setupOk: true, working: true, ...overrides }
}

// --- Wilson interval ---

describe("wilsonInterval", () => {
  it("50/100 → interval ≈ 0.404–0.596", () => {
    const r = wilsonInterval(50, 100)
    expect(r.rate).toBeCloseTo(0.5, 5)
    expect(r.low).toBeCloseTo(0.404, 2)
    expect(r.high).toBeCloseTo(0.596, 2)
    expect(r.n).toBe(100)
    expect(r.tooFew).toBe(false)
  })

  it("n=0 → rate 0, tooFew, no NaN", () => {
    const r = wilsonInterval(0, 0)
    expect(r.rate).toBe(0)
    expect(r.low).toBe(0)
    expect(r.high).toBe(0)
    expect(r.tooFew).toBe(true)
    expect(Number.isNaN(r.rate)).toBe(false)
    expect(Number.isNaN(r.low)).toBe(false)
    expect(Number.isNaN(r.high)).toBe(false)
  })

  it("0% rate (0/100) → low=0, high>0", () => {
    const r = wilsonInterval(0, 100)
    expect(r.rate).toBe(0)
    expect(r.low).toBe(0)
    expect(r.high).toBeGreaterThan(0)
    expect(r.high).toBeLessThan(0.05)
  })

  it("100% rate (100/100) → high≈1, low<1", () => {
    const r = wilsonInterval(100, 100)
    expect(r.rate).toBe(1)
    expect(r.high).toBeCloseTo(1, 2)
    expect(r.low).toBeGreaterThan(0.95)
    expect(r.low).toBeLessThan(1)
  })

  it("n<30 → tooFew=true; n=30 → tooFew=false", () => {
    expect(wilsonInterval(5, 29).tooFew).toBe(true)
    expect(wilsonInterval(15, 30).tooFew).toBe(false)
  })

  it("range narrows with more data", () => {
    const small = wilsonInterval(5, 10)
    const big = wilsonInterval(50, 100)
    expect(big.high - big.low).toBeLessThan(small.high - small.low)
  })
})

// --- Newcombe interval ---

describe("newcombeInterval", () => {
  it("10-point gap at n=400 → Real change", () => {
    // 60% vs 50% at n=400 each
    const r = newcombeInterval(240, 400, 200, 400)
    expect(r.delta).toBeCloseTo(0.1, 5)
    expect(r.significant).toBe(true)
    expect(r.label).toBe("Real change")
    expect(r.low).toBeGreaterThan(0)
  })

  it("10-point gap at n=20 → Within normal variation", () => {
    // 60% vs 50% at n=20 each
    const r = newcombeInterval(12, 20, 10, 20)
    expect(r.delta).toBeCloseTo(0.1, 5)
    expect(r.significant).toBe(false)
    expect(r.label).toBe("Within normal variation")
  })

  it("identical rates → not significant", () => {
    const r = newcombeInterval(50, 100, 50, 100)
    expect(r.delta).toBeCloseTo(0, 5)
    expect(r.significant).toBe(false)
  })

  it("large gap → significant", () => {
    const r = newcombeInterval(80, 100, 40, 100)
    expect(r.delta).toBeCloseTo(0.4, 5)
    expect(r.significant).toBe(true)
    expect(r.label).toBe("Real change")
  })
})

// --- Head-to-head ---

describe("headToHead", () => {
  it("30 A vs 10 B → winRate = 0.75", () => {
    const r = headToHead(30, 10)
    expect(r.winRate).toBeCloseTo(0.75, 5)
    expect(r.total).toBe(40)
    expect(r.tooFew).toBe(false)
  })

  it("even split → 0.5", () => {
    const r = headToHead(50, 50)
    expect(r.winRate).toBeCloseTo(0.5, 5)
  })

  it("n=0 → winRate 0, tooFew, no NaN", () => {
    const r = headToHead(0, 0)
    expect(r.winRate).toBe(0)
    expect(r.tooFew).toBe(true)
    expect(Number.isNaN(r.winRate)).toBe(false)
  })

  it("n<30 → tooFew", () => {
    expect(headToHead(10, 10).tooFew).toBe(true)
    expect(headToHead(15, 15).tooFew).toBe(false)
  })
})

// --- Bradley-Terry ---

describe("bradleyTerry", () => {
  it("gives higher weight to the dominant player", () => {
    const wins = {
      A: { B: 80, C: 70 },
      B: { A: 20, C: 60 },
      C: { A: 30, B: 40 },
    }
    const bt = bradleyTerry(wins)
    expect(bt.weights.A).toBeGreaterThan(bt.weights.B)
    expect(bt.weights.B).toBeGreaterThan(bt.weights.C)
    expect(bt.winProb("A", "C")).toBeGreaterThan(0.5)
  })

  it("two players: 7-3 → winProb ≈ 0.7", () => {
    const bt = bradleyTerry({ X: { Y: 7 }, Y: { X: 3 } })
    expect(bt.winProb("X", "Y")).toBeCloseTo(0.7, 1)
  })
})

// --- pass^k ---

describe("passAtK", () => {
  it("4 successes of 5 tries, k=3 → C(4,3)/C(5,3) = 4/10 = 0.4", () => {
    const result = passAtK([{ successes: 4, total: 5 }], 3)
    expect(result).toBeCloseTo(0.4, 5)
  })

  it("2 successes of 5 tries, k=3 → C(2,3)/C(5,3) = 0/10 = 0", () => {
    const result = passAtK([{ successes: 2, total: 5 }], 3)
    expect(result).toBeCloseTo(0, 5)
  })

  it("all succeed → 1.0", () => {
    expect(passAtK([{ successes: 10, total: 10 }], 3)).toBeCloseTo(1, 5)
  })

  it("none succeed → 0.0", () => {
    expect(passAtK([{ successes: 0, total: 10 }], 3)).toBeCloseTo(0, 5)
  })

  it("returns null when no prompt has enough tries", () => {
    expect(passAtK([{ successes: 1, total: 2 }], 3)).toBeNull()
  })

  it("7/10 → C(7,3)/C(10,3) = 35/120", () => {
    expect(passAtK([{ successes: 7, total: 10 }], 3)).toBeCloseTo(35 / 120, 5)
  })

  it("averages across prompts", () => {
    const result = passAtK(
      [
        { successes: 10, total: 10 }, // 1.0
        { successes: 0, total: 10 }, // 0.0
      ],
      3
    )
    expect(result).toBeCloseTo(0.5, 5)
  })
})

// --- Funnel ---

describe("computeFunnel", () => {
  it("computes rates correctly", () => {
    const stages = computeFunnel({
      found: 90, chosen: 70, setupOk: 50, working: 40, total: 100,
    })
    expect(stages).toHaveLength(4)
    expect(stages[0]).toEqual({ name: "Found", count: 90, rate: 0.9 })
    expect(stages[3]).toEqual({ name: "Working", count: 40, rate: 0.4 })
  })

  it("returns empty for zero total", () => {
    expect(computeFunnel({ found: 0, chosen: 0, setupOk: 0, working: 0, total: 0 })).toHaveLength(0)
  })
})

// --- Run-level helpers ---

describe("successRate", () => {
  it("ignores runs where working is null (memory-mode)", () => {
    const runs: Run[] = [
      run("r1", { setupOk: true, working: true }),
      run("r2", { setupOk: true, working: false, failureType: "bug" }),
      run("r3", { setupOk: null, working: null, mode: "memory" }),
      run("r4", { setupOk: null, working: null, mode: "memory" }),
    ]
    const result = successRate(runs, "fic_example_auth")
    expect(result.n).toBe(2)
    expect(result.rate).toBeCloseTo(0.5)
  })

  it("returns tooFew when all runs are null", () => {
    const runs: Run[] = [
      run("r1", { setupOk: null, working: null, mode: "memory" }),
    ]
    const result = successRate(runs, "fic_example_auth")
    expect(result.n).toBe(0)
    expect(result.tooFew).toBe(true)
  })
})

describe("pickRate", () => {
  it("excludes forced runs", () => {
    const runs: Run[] = [
      run("r1", { pickedVendorId: "fic_example_auth" }),
      run("r2", { pickedVendorId: "fic_competitor_a" }),
      run("r3", { mode: "forced", pickedVendorId: "fic_example_auth", forcedVendorId: "fic_example_auth" }),
    ]
    const result = pickRate(runs, "fic_example_auth")
    // Only 2 eligible (non-forced), 1 picked → 0.5
    expect(result.n).toBe(2)
    expect(result.rate).toBeCloseTo(0.5)
  })
})

describe("buildRate", () => {
  it("counts built_own among non-forced runs", () => {
    const runs: Run[] = [
      run("r1", { pickedVendorId: "built_own", working: false, failureType: "timeout" }),
      run("r2", { pickedVendorId: "fic_example_auth" }),
      run("r3", { pickedVendorId: "fic_example_auth" }),
    ]
    const result = buildRate(runs)
    expect(result.rate).toBeCloseTo(1 / 3, 2)
  })
})
