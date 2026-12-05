/**
 * Builds the Overview page from raw rows. Pure: no data loading here, so the
 * same code runs on sample rows now and pipeline rows later.
 */

import type {
  Prompt,
  ProvenanceKind,
  Run,
  Suggestion,
  Vendor,
} from "../data/types"
import {
  buildRate,
  failureBreakdown,
  pickRate,
  pickRateAny,
  successRate,
  topFiveRate,
  type FunnelStage,
  type RateDifference,
  type RateWithRange,
} from "../stats"
import {
  biggestFunnelDrop,
  compareRates,
  funnelFromRuns,
  groupByTestRound,
  modelsAddedOverTime,
  passKForVendor,
  pickSourceShares,
  pickSourceOrder,
  shownRoundIndex,
} from "../stats/rounds"
import { groupProducts } from "./product-groups"
import { weakestProvenance } from "./provenance"

export const PASS_K = 3

export type KpiMetric = "Pick rate" | "Top-5 rate" | "Success rate" | "Build rate"

export interface Kpi {
  metric: KpiMetric
  description: string
  nLabel: string
  higherIsBetter: boolean
  current: RateWithRange
  previous: RateWithRange | null
  change: RateDifference | null
}

export interface TrendPoint {
  date: string
  rate: RateWithRange
}

export interface LeaderboardRow {
  key: string // vendor id, or "group:rest" for the folded competitors
  name: string
  kind: "you" | "built_own" | "competitor" | "rest" | "other"
  members: number // products in the row: 1, or the folded competitor count
  rate: RateWithRange
}

export interface ByModelRow {
  model: string
  runs: number
  pick: RateWithRange
  success: RateWithRange
  build: RateWithRange
}

export interface TopIssue {
  failureType: string
  count: number
  failedRuns: number
  testedRuns: number
  exampleRunId: string | null
  suggestion: Suggestion | null
}

export interface WhatWeTested {
  promptsUsed: number
  promptsTotal: number
  frameworks: string[]
  models: string[]
  harnesses: Run["harness"][]
  modes: Record<Run["mode"], number>
  gatewayRuns: number
  passK: { k: number; value: number | null; prompts: number }
}

export interface OverviewData {
  vendor: { id: string; name: string }
  vendorNames: Record<string, string>
  shownDate: string // the test on screen (latest unless one was picked)
  latestDate: string
  previousDate: string | null // the test before the shown one
  runCount: number
  provenance: ProvenanceKind
  trendProvenance: ProvenanceKind
  kpis: Kpi[]
  trend: { points: TrendPoint[]; modelsAdded: Array<{ date: string; model: string }> }
  leaderboard: LeaderboardRow[]
  byModel: ByModelRow[]
  funnel: {
    stages: FunnelStage[]
    n: number
    biggestDrop: { from: string; to: string; drop: number } | null
  }
  pickSources: {
    n: number
    rows: Array<{ source: (typeof pickSourceOrder)[number]; count: number; share: number }>
  }
  topIssue: TopIssue | null
  whatWeTested: WhatWeTested
}

export interface OverviewInput {
  vendorId: string
  vendors: Vendor[]
  prompts: Prompt[]
  runs: Run[]
  suggestions: Suggestion[]
  asOf?: string | null // test date to show; latest when missing or unknown
}

const kpiDefs: Array<{
  metric: KpiMetric
  description: string
  nLabel: string
  higherIsBetter: boolean
  compute: (runs: Run[], vendorId: string) => RateWithRange
}> = [
  {
    metric: "Pick rate",
    description: "How often agents choose you when they can pick any tool.",
    nLabel: "runs",
    higherIsBetter: true,
    compute: pickRate,
  },
  {
    metric: "Top-5 rate",
    description: "How often gateway search puts you in the 5 tools it shows.",
    nLabel: "searches",
    higherIsBetter: true,
    compute: topFiveRate,
  },
  {
    metric: "Success rate",
    description: "How often it ends up working once an agent uses you.",
    nLabel: "tested runs",
    higherIsBetter: true,
    compute: successRate,
  },
  {
    metric: "Build rate",
    description: "How often agents write their own instead of using any vendor.",
    nLabel: "runs",
    higherIsBetter: false,
    compute: (runs) => buildRate(runs),
  },
]

function canCompare(a: RateWithRange, b: RateWithRange): boolean {
  return !a.tooFew && !b.tooFew
}

function latestFirst(a: Run, b: Run): number {
  return b.createdAt.localeCompare(a.createdAt)
}

function findTopIssue(
  latest: Run[],
  vendorId: string,
  suggestions: Suggestion[]
): TopIssue | null {
  const failures = failureBreakdown(latest, vendorId)
  if (failures.length === 0) return null
  const top = failures[0]

  const examples = latest
    .filter((r) => r.pickedVendorId === vendorId && r.failureType === top.type)
    .sort(latestFirst)
  // Prefer an open-task run: it shows how the agent found the product.
  const example = examples.find((r) => r.mode === "agent") ?? examples[0]

  return {
    failureType: top.type,
    count: top.count,
    failedRuns: failures.reduce((sum, f) => sum + f.count, 0),
    testedRuns: successRate(latest, vendorId).n,
    exampleRunId: example?.id ?? null,
    suggestion:
      suggestions.find(
        (s) => s.status !== "rejected" && s.evidence.failureType === top.type
      ) ?? null,
  }
}

/**
 * You, Built their own and the top 4 competitors ranked by pick rate, then
 * the remaining competitors as one row, then Other.
 */
export function buildLeaderboard(
  runs: Run[],
  vendors: Vendor[],
  vendorId: string
): LeaderboardRow[] {
  const rates = new Map(vendors.map((v) => [v.id, pickRate(runs, v.id)]))
  const groups = groupProducts(
    vendors.map((v) => ({ vendorId: v.id, name: v.name, count: rates.get(v.id)!.successes })),
    vendorId
  )

  const named: LeaderboardRow[] = [
    ...(groups.you ? [{ item: groups.you, kind: "you" as const }] : []),
    ...(groups.builtOwn ? [{ item: groups.builtOwn, kind: "built_own" as const }] : []),
    ...groups.top.map((item) => ({ item, kind: "competitor" as const })),
  ]
    .map(({ item, kind }) => ({
      key: item.vendorId,
      name: item.name,
      kind,
      members: 1,
      rate: rates.get(item.vendorId)!,
    }))
    .sort((a, b) => b.rate.rate - a.rate.rate)

  const rest: LeaderboardRow[] =
    groups.rest.length > 0
      ? [
          {
            key: "group:rest",
            name: "All other competitors",
            kind: "rest",
            members: groups.rest.length,
            rate: pickRateAny(runs, groups.rest.map((i) => i.vendorId)),
          },
        ]
      : []

  const other: LeaderboardRow[] = groups.other
    ? [
        {
          key: "other",
          name: groups.other.name,
          kind: "other",
          members: 1,
          rate: rates.get("other")!,
        },
      ]
    : []

  return [...named, ...rest, ...other]
}

export function buildOverview(input: OverviewInput): OverviewData | null {
  const { vendorId, vendors, prompts, runs, suggestions, asOf } = input
  const rounds = groupByTestRound(runs)
  if (rounds.length === 0) return null

  // "latest" below is the shown round; later rounds only appear on the trend.
  const shown = shownRoundIndex(rounds, asOf)
  const latest = rounds[shown]
  const previous = shown > 0 ? rounds[shown - 1] : null
  const vendor = vendors.find((v) => v.id === vendorId)

  const kpis: Kpi[] = kpiDefs.map((def) => {
    const current = def.compute(latest.runs, vendorId)
    const prev = previous ? def.compute(previous.runs, vendorId) : null
    return {
      metric: def.metric,
      description: def.description,
      nLabel: def.nLabel,
      higherIsBetter: def.higherIsBetter,
      current,
      previous: prev,
      change: prev && canCompare(current, prev) ? compareRates(current, prev) : null,
    }
  })

  const leaderboard = buildLeaderboard(latest.runs, vendors, vendorId)

  const models = [...new Set(latest.runs.map((r) => r.model))].sort()
  const byModel: ByModelRow[] = models.map((model) => {
    const modelRuns = latest.runs.filter((r) => r.model === model)
    return {
      model,
      runs: modelRuns.length,
      pick: pickRate(modelRuns, vendorId),
      success: successRate(modelRuns, vendorId),
      build: buildRate(modelRuns),
    }
  })

  const funnel = funnelFromRuns(latest.runs, vendorId)

  const usedPromptIds = new Set(latest.runs.map((r) => r.promptId))
  const usedPrompts = prompts.filter((p) => usedPromptIds.has(p.id))
  const modes = { agent: 0, memory: 0, forced: 0 }
  for (const r of latest.runs) modes[r.mode]++

  return {
    vendor: { id: vendorId, name: vendor?.name ?? vendorId },
    vendorNames: Object.fromEntries(vendors.map((v) => [v.id, v.name])),
    shownDate: latest.date,
    latestDate: rounds[rounds.length - 1].date,
    previousDate: previous?.date ?? null,
    runCount: latest.runs.length,
    provenance: weakestProvenance(latest.runs),
    trendProvenance: weakestProvenance(runs),
    kpis,
    trend: {
      points: rounds.map((round) => ({
        date: round.date,
        rate: pickRate(round.runs, vendorId),
      })),
      modelsAdded: modelsAddedOverTime(rounds),
    },
    leaderboard,
    byModel,
    funnel: { ...funnel, biggestDrop: biggestFunnelDrop(funnel.stages) },
    pickSources: pickSourceShares(latest.runs, vendorId),
    topIssue: findTopIssue(latest.runs, vendorId, suggestions),
    whatWeTested: {
      promptsUsed: usedPromptIds.size,
      promptsTotal: prompts.length,
      frameworks: [...new Set(usedPrompts.map((p) => p.framework))].sort(),
      models,
      harnesses: [...new Set(latest.runs.map((r) => r.harness))].sort(),
      modes,
      gatewayRuns: latest.runs.filter((r) => r.shortlist && r.shortlist.length > 0)
        .length,
      passK: { k: PASS_K, ...passKForVendor(latest.runs, vendorId, PASS_K) },
    },
  }
}
