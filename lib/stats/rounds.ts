/**
 * Helpers that group and summarize runs by test round.
 *
 * A test round is every run created on the same UTC date.
 */

import type { Run } from "../data/types"
import {
  computeFunnel,
  newcombeInterval,
  passAtK,
  type FunnelStage,
  type RateDifference,
  type RateWithRange,
} from "./index"

export interface TestRound {
  date: string // YYYY-MM-DD
  runs: Run[]
}

export function testRoundDate(createdAt: string): string {
  return createdAt.slice(0, 10)
}

/** Groups runs into test rounds, oldest first. */
export function groupByTestRound(runs: Run[]): TestRound[] {
  const byDate = new Map<string, Run[]>()
  for (const run of runs) {
    const date = testRoundDate(run.createdAt)
    const list = byDate.get(date)
    if (list) list.push(run)
    else byDate.set(date, [run])
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, runs]) => ({ date, runs }))
}

/**
 * Index of the round to show: the round on `asOf` (YYYY-MM-DD), or the latest
 * round when `asOf` is missing or matches no round. -1 when there are none.
 */
export function shownRoundIndex(rounds: TestRound[], asOf?: string | null): number {
  const i = asOf ? rounds.findIndex((r) => r.date === asOf) : -1
  return i >= 0 ? i : rounds.length - 1
}

/** Change from `previous` to `current`, labeled with the Newcombe interval. */
export function compareRates(
  current: RateWithRange,
  previous: RateWithRange
): RateDifference {
  return newcombeInterval(
    current.successes,
    current.n,
    previous.successes,
    previous.n
  )
}

/** Models that first appear after the first test round, with that round's date. */
export function modelsAddedOverTime(
  rounds: TestRound[]
): Array<{ date: string; model: string }> {
  const seen = new Set<string>()
  const added: Array<{ date: string; model: string }> = []
  rounds.forEach((round, i) => {
    for (const model of new Set(round.runs.map((r) => r.model))) {
      if (seen.has(model)) continue
      seen.add(model)
      if (i > 0) added.push({ date: round.date, model })
    }
  })
  return added
}

/**
 * Found → Chosen → Set up → Working over gateway searches: open-task
 * ("agent" mode) runs that showed the agent a shortlist.
 *
 * Only those runs show whether the agent saw the product, so Found is the
 * share of shortlists that included it. Other runs are left out until runs
 * record which products the agent considered.
 */
export function funnelFromRuns(
  runs: Run[],
  vendorId: string
): { stages: FunnelStage[]; n: number } {
  const open = runs.filter(
    (r) => r.mode === "agent" && r.shortlist && r.shortlist.length > 0
  )
  const chosen = open.filter((r) => r.pickedVendorId === vendorId)
  const found = open.filter((r) => r.shortlist?.includes(vendorId))
  return {
    stages: computeFunnel({
      found: found.length,
      chosen: chosen.length,
      setupOk: chosen.filter((r) => r.setupOk === true).length,
      working: chosen.filter((r) => r.working === true).length,
      total: open.length,
    }),
    n: open.length,
  }
}

/** The adjacent funnel step with the largest drop in share of runs. */
export function biggestFunnelDrop(
  stages: FunnelStage[]
): { from: string; to: string; drop: number } | null {
  let best: { from: string; to: string; drop: number } | null = null
  for (let i = 1; i < stages.length; i++) {
    const drop = stages[i - 1].rate - stages[i].rate
    if (!best || drop > best.drop) {
      best = { from: stages[i - 1].name, to: stages[i].name, drop }
    }
  }
  return best
}

export const pickSourceOrder = ["memory", "web", "docs", "gateway"] as const

/** Where the agent found the product, as counts and shares of its picks. */
export function pickSourceShares(
  runs: Run[],
  vendorId: string
): {
  n: number
  rows: Array<{ source: (typeof pickSourceOrder)[number]; count: number; share: number }>
} {
  const picked = runs.filter(
    (r) => r.pickedVendorId === vendorId && r.pickSource
  )
  const n = picked.length
  return {
    n,
    rows: pickSourceOrder.map((source) => {
      const count = picked.filter((r) => r.pickSource === source).length
      return { source, count, share: n > 0 ? count / n : 0 }
    }),
  }
}

/**
 * pass^k for one product: tested runs that used it, grouped by prompt.
 * Prompts with fewer than k tested runs are skipped.
 */
export function passKForVendor(
  runs: Run[],
  vendorId: string,
  k: number
): { value: number | null; prompts: number } {
  const byPrompt = new Map<string, { successes: number; total: number }>()
  for (const r of runs) {
    if (r.pickedVendorId !== vendorId || r.working === null) continue
    const entry = byPrompt.get(r.promptId) ?? { successes: 0, total: 0 }
    entry.total++
    if (r.working) entry.successes++
    byPrompt.set(r.promptId, entry)
  }
  const results = [...byPrompt.values()]
  return {
    value: passAtK(results, k),
    prompts: results.filter((p) => p.total >= k).length,
  }
}
