import { describe, it, expect } from "vitest"
import {
  wilsonInterval,
  newcombeInterval,
  headToHead,
  bradleyTerry,
  passAtK,
  computeFunnel,
} from "./index"

describe("wilsonInterval", () => {
  it("returns 0 for empty input", () => {
    const r = wilsonInterval(0, 0)
    expect(r.rate).toBe(0)
    expect(r.tooFew).toBe(true)
  })

  it("handles 50/100 correctly", () => {
    const r = wilsonInterval(50, 100)
    expect(r.rate).toBeCloseTo(0.5, 5)
    expect(r.low).toBeGreaterThan(0.39)
    expect(r.high).toBeLessThan(0.61)
    expect(r.n).toBe(100)
    expect(r.tooFew).toBe(false)
  })

  it("handles extreme rates", () => {
    const r = wilsonInterval(0, 100)
    expect(r.rate).toBe(0)
    expect(r.low).toBe(0)
    expect(r.high).toBeGreaterThan(0)

    const r2 = wilsonInterval(100, 100)
    expect(r2.rate).toBe(1)
    expect(r2.high).toBeCloseTo(1, 10)
    expect(r2.low).toBeLessThan(1)
  })

  it("marks n < 30 as tooFew", () => {
    expect(wilsonInterval(5, 20).tooFew).toBe(true)
    expect(wilsonInterval(15, 30).tooFew).toBe(false)
  })

  it("range narrows with more data", () => {
    const small = wilsonInterval(5, 10)
    const big = wilsonInterval(50, 100)
    expect(big.high - big.low).toBeLessThan(small.high - small.low)
  })
})

describe("newcombeInterval", () => {
  it("detects a significant difference", () => {
    const r = newcombeInterval(80, 100, 40, 100)
    expect(r.delta).toBeCloseTo(0.4, 5)
    expect(r.significant).toBe(true)
    expect(r.label).toBe("Real change")
    expect(r.low).toBeGreaterThan(0)
  })

  it("detects no significant difference for similar rates", () => {
    const r = newcombeInterval(50, 100, 48, 100)
    expect(r.significant).toBe(false)
    expect(r.label).toBe("Within normal variation")
  })

  it("handles identical rates", () => {
    const r = newcombeInterval(50, 100, 50, 100)
    expect(r.delta).toBeCloseTo(0, 5)
    expect(r.significant).toBe(false)
  })
})

describe("headToHead", () => {
  it("returns 0.5-ish for even picks", () => {
    const r = headToHead(50, 50)
    expect(r.winRate).toBeCloseTo(0.5, 5)
    expect(r.total).toBe(100)
  })

  it("handles zero total", () => {
    const r = headToHead(0, 0)
    expect(r.winRate).toBe(0)
    expect(r.tooFew).toBe(true)
  })

  it("detects dominance", () => {
    const r = headToHead(90, 10)
    expect(r.winRate).toBeCloseTo(0.9, 5)
    expect(r.low).toBeGreaterThan(0.5)
  })
})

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

  it("handles two players", () => {
    const wins = { X: { Y: 7 }, Y: { X: 3 } }
    const bt = bradleyTerry(wins)
    expect(bt.winProb("X", "Y")).toBeGreaterThan(0.5)
    expect(bt.winProb("X", "Y")).toBeCloseTo(0.7, 1)
  })
})

describe("passAtK", () => {
  it("returns 1 when all succeed", () => {
    const result = passAtK([{ successes: 10, total: 10 }], 3)
    expect(result).toBeCloseTo(1, 5)
  })

  it("returns 0 when none succeed", () => {
    const result = passAtK([{ successes: 0, total: 10 }], 3)
    expect(result).toBeCloseTo(0, 5)
  })

  it("returns null when no prompt has enough tries", () => {
    const result = passAtK([{ successes: 1, total: 2 }], 3)
    expect(result).toBeNull()
  })

  it("computes correctly for mixed results", () => {
    // 7 successes out of 10 trials, pass^3 = C(7,3)/C(10,3) = 35/120
    const result = passAtK([{ successes: 7, total: 10 }], 3)
    expect(result).toBeCloseTo(35 / 120, 5)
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

describe("computeFunnel", () => {
  it("computes rates correctly", () => {
    const stages = computeFunnel({
      found: 90,
      chosen: 70,
      setupOk: 50,
      working: 40,
      total: 100,
    })
    expect(stages).toHaveLength(4)
    expect(stages[0].rate).toBeCloseTo(0.9)
    expect(stages[3].rate).toBeCloseTo(0.4)
  })

  it("returns empty for zero total", () => {
    expect(computeFunnel({ found: 0, chosen: 0, setupOk: 0, working: 0, total: 0 })).toHaveLength(0)
  })
})
