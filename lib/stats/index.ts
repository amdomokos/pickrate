/**
 * Statistical functions for Pickrate metrics.
 *
 * All rates are computed from individual runs, never pre-aggregated.
 */

// --- Normal quantile (for z_alpha/2) ---

// Rational approximation of the inverse normal CDF (Abramowitz & Stegun 26.2.23)
function normalQuantile(p: number): number {
  if (p <= 0) return -Infinity
  if (p >= 1) return Infinity
  if (p < 0.5) return -normalQuantile(1 - p)

  const t = Math.sqrt(-2 * Math.log(1 - p))
  const c0 = 2.515517
  const c1 = 0.802853
  const c2 = 0.010328
  const d1 = 1.432788
  const d2 = 0.189269
  const d3 = 0.001308
  return t - (c0 + c1 * t + c2 * t * t) / (1 + d1 * t + d2 * t * t + d3 * t * t * t)
}

const Z_95 = normalQuantile(0.975) // ≈ 1.96

// --- Types ---

export interface RateWithRange {
  rate: number
  low: number
  high: number
  n: number
  successes: number
  tooFew: boolean // true if n < 30
}

export interface RateDifference {
  delta: number
  low: number
  high: number
  significant: boolean // true if interval excludes 0
  label: "Real change" | "Within normal variation"
  nA: number
  nB: number
}

export interface HeadToHead {
  winRate: number
  low: number
  high: number
  nA: number
  nB: number
  total: number
  tooFew: boolean
}

export interface FunnelStage {
  name: string
  count: number
  rate: number
}

// --- Wilson score interval ---

export function wilsonInterval(successes: number, n: number): RateWithRange {
  if (n === 0) {
    return { rate: 0, low: 0, high: 0, n: 0, successes: 0, tooFew: true }
  }

  const p = successes / n
  const z2 = Z_95 * Z_95
  const denom = 1 + z2 / n
  const center = (p + z2 / (2 * n)) / denom
  const margin = (Z_95 * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / denom

  return {
    rate: p,
    low: Math.max(0, center - margin),
    high: Math.min(1, center + margin),
    n,
    successes,
    tooFew: n < 30,
  }
}

// --- Newcombe interval for difference of two proportions ---

export function newcombeInterval(
  s1: number,
  n1: number,
  s2: number,
  n2: number
): RateDifference {
  const w1 = wilsonInterval(s1, n1)
  const w2 = wilsonInterval(s2, n2)
  const delta = w1.rate - w2.rate

  const low =
    delta -
    Math.sqrt(
      Math.pow(w1.rate - w1.low, 2) + Math.pow(w2.high - w2.rate, 2)
    )
  const high =
    delta +
    Math.sqrt(
      Math.pow(w1.high - w1.rate, 2) + Math.pow(w2.rate - w2.low, 2)
    )

  const significant = low > 0 || high < 0

  return {
    delta,
    low,
    high,
    significant,
    label: significant ? "Real change" : "Within normal variation",
    nA: n1,
    nB: n2,
  }
}

// --- Head-to-head preference (simple) ---

export function headToHead(picksA: number, picksB: number): HeadToHead {
  const total = picksA + picksB
  if (total === 0) {
    return { winRate: 0, low: 0, high: 0, nA: 0, nB: 0, total: 0, tooFew: true }
  }
  const w = wilsonInterval(picksA, total)
  return {
    winRate: w.rate,
    low: w.low,
    high: w.high,
    nA: picksA,
    nB: picksB,
    total,
    tooFew: total < 30,
  }
}

// --- Bradley-Terry via MM algorithm ---

export interface BTResult {
  weights: Record<string, number>
  winProb: (a: string, b: string) => number
}

export function bradleyTerry(
  wins: Record<string, Record<string, number>>,
  maxIter = 100,
  tol = 1e-6
): BTResult {
  const players = Object.keys(wins)
  const w: Record<string, number> = {}
  for (const p of players) w[p] = 1

  for (let iter = 0; iter < maxIter; iter++) {
    const newW: Record<string, number> = {}
    let maxDiff = 0

    for (const i of players) {
      let totalWins = 0
      let denom = 0

      for (const j of players) {
        if (i === j) continue
        const wij = wins[i]?.[j] ?? 0
        const wji = wins[j]?.[i] ?? 0
        totalWins += wij
        if (wij + wji > 0) {
          denom += (wij + wji) / (w[i] + w[j])
        }
      }

      newW[i] = denom > 0 ? totalWins / denom : w[i]
      maxDiff = Math.max(maxDiff, Math.abs(newW[i] - w[i]))
    }

    // Normalize
    const sum = Object.values(newW).reduce((a, b) => a + b, 0) || 1
    for (const p of players) {
      w[p] = newW[p] / sum
    }

    if (maxDiff < tol) break
  }

  return {
    weights: w,
    winProb: (a: string, b: string) => {
      const wa = w[a] ?? 0
      const wb = w[b] ?? 0
      const total = wa + wb
      return total > 0 ? wa / total : 0.5
    },
  }
}

// --- pass^k ---

// C(n, k) using multiplicative formula
function comb(n: number, k: number): number {
  if (k > n || k < 0) return 0
  if (k === 0 || k === n) return 1
  let result = 1
  for (let i = 0; i < k; i++) {
    result = (result * (n - i)) / (i + 1)
  }
  return result
}

/**
 * pass^k: probability of k consecutive successes.
 * Per prompt: C(c,k)/C(n,k), averaged over prompts.
 */
export function passAtK(
  promptResults: Array<{ successes: number; total: number }>,
  k: number
): number | null {
  const valid = promptResults.filter((p) => p.total >= k)
  if (valid.length === 0) return null

  let sum = 0
  for (const { successes, total } of valid) {
    const combN = comb(total, k)
    const combC = comb(successes, k)
    sum += combN > 0 ? combC / combN : 0
  }

  return sum / valid.length
}

// --- Funnel ---

export interface FunnelInput {
  found: number
  chosen: number
  setupOk: number
  working: number
  total: number
}

export function computeFunnel(input: FunnelInput): FunnelStage[] {
  const { found, chosen, setupOk, working, total } = input
  if (total === 0) return []

  return [
    { name: "Found", count: found, rate: found / total },
    { name: "Chosen", count: chosen, rate: chosen / total },
    { name: "Set up", count: setupOk, rate: setupOk / total },
    { name: "Working", count: working, rate: working / total },
  ]
}

// --- Helpers for computing rates from runs ---

import type { Run } from "../data/types"

export function pickRate(runs: Run[], vendorId: string): RateWithRange {
  const eligible = runs.filter((r) => r.mode !== "forced")
  const picked = eligible.filter((r) => r.pickedVendorId === vendorId)
  return wilsonInterval(picked.length, eligible.length)
}

export function successRate(runs: Run[], vendorId: string): RateWithRange {
  const tested = runs.filter(
    (r) => r.pickedVendorId === vendorId && r.working !== null
  )
  const working = tested.filter((r) => r.working === true)
  return wilsonInterval(working.length, tested.length)
}

export function buildRate(runs: Run[]): RateWithRange {
  const eligible = runs.filter((r) => r.mode !== "forced")
  const built = eligible.filter((r) => r.pickedVendorId === "built_own")
  return wilsonInterval(built.length, eligible.length)
}

export function topFiveRate(runs: Run[], vendorId: string): RateWithRange {
  const withShortlist = runs.filter((r) => r.shortlist && r.shortlist.length > 0)
  const inTopFive = withShortlist.filter(
    (r) => r.shortlist!.includes(vendorId)
  )
  return wilsonInterval(inTopFive.length, withShortlist.length)
}

export function pickSourceBreakdown(
  runs: Run[],
  vendorId: string
): Record<string, number> {
  const picked = runs.filter(
    (r) => r.pickedVendorId === vendorId && r.pickSource
  )
  const counts: Record<string, number> = { memory: 0, web: 0, docs: 0, gateway: 0 }
  for (const r of picked) {
    if (r.pickSource) counts[r.pickSource] = (counts[r.pickSource] ?? 0) + 1
  }
  return counts
}

export function failureBreakdown(
  runs: Run[],
  vendorId: string
): Array<{ type: string; count: number }> {
  const failed = runs.filter(
    (r) => r.pickedVendorId === vendorId && !r.working && r.failureType
  )
  const counts: Record<string, number> = {}
  for (const r of failed) {
    counts[r.failureType!] = (counts[r.failureType!] ?? 0) + 1
  }
  return Object.entries(counts)
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count)
}

/** Share of non-forced runs that picked any of `vendorIds` (e.g. a group of competitors). */
export function pickRateAny(runs: Run[], vendorIds: string[]): RateWithRange {
  const ids = new Set(vendorIds)
  const eligible = runs.filter((r) => r.mode !== "forced")
  const picked = eligible.filter((r) => ids.has(r.pickedVendorId))
  return wilsonInterval(picked.length, eligible.length)
}
