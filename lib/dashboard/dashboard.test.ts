import { describe, it, expect } from "vitest"
import { buildLeaderboard, buildOverview } from "./overview"
import { buildTests } from "./tests"
import { buildTraffic, parseTrafficWindow } from "./traffic"
import { weakestProvenance } from "./provenance"
import type {
  Prompt,
  Run,
  Suggestion,
  TrafficPoint,
  TrafficSource,
  Vendor,
} from "../data/types"

const ME = "fic_example_auth"

const vendors: Vendor[] = [
  { id: ME, name: "Example Auth Co.", category: "auth", npmPackages: [] },
  { id: "fic_competitor_a", name: "Competitor A", category: "auth", npmPackages: [] },
  { id: "built_own", name: "Built their own", category: "auth", npmPackages: [] },
  { id: "other", name: "Other", category: "auth", npmPackages: [] },
]

const prompts: Prompt[] = [
  { id: "p1", category: "auth", text: "Add login", framework: "nextjs", source: "handwritten" },
  { id: "p2", category: "auth", text: "Add SSO", framework: "express", source: "handwritten" },
]

let nextId = 0
function run(date: string, overrides: Partial<Run> = {}): Run {
  return {
    id: `r${nextId++}`,
    createdAt: `${date}T01:00:00.000Z`,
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

function repeat(count: number, make: () => Run): Run[] {
  return Array.from({ length: count }, make)
}

// Previous round: 40 runs, I am picked in 20 (50%).
// Latest round: 40 runs, I am picked in 10 (25%), other models included.
const previousRound = [
  ...repeat(20, () => run("2026-11-09")),
  ...repeat(20, () => run("2026-11-09", { pickedVendorId: "fic_competitor_a" })),
]
const latestRound = [
  ...repeat(6, () => run("2026-11-16")),
  ...repeat(4, () =>
    run("2026-11-16", { working: false, failureType: "dashboard_api_key", model: "gpt-5" })
  ),
  ...repeat(20, () => run("2026-11-16", { pickedVendorId: "fic_competitor_a" })),
  ...repeat(10, () =>
    run("2026-11-16", { pickedVendorId: "built_own", promptId: "p2", model: "gpt-5" })
  ),
]

const suggestions: Suggestion[] = [
  {
    id: "s1",
    vendorId: ME,
    target: "docs_page",
    targetRef: "/quickstart",
    signal: "failure_cluster",
    evidence: { failureType: "dashboard_api_key" },
    status: "draft",
    effort: "small",
    provenance: "sample",
  },
]

describe("buildOverview", () => {
  const overview = buildOverview({
    vendorId: ME,
    vendors,
    prompts,
    runs: [...previousRound, ...latestRound],
    suggestions,
  })!

  it("uses the latest round and names the previous one", () => {
    expect(overview.latestDate).toBe("2026-11-16")
    expect(overview.previousDate).toBe("2026-11-09")
    expect(overview.runCount).toBe(40)
  })

  it("computes KPI tiles with a labeled change vs the last test", () => {
    const pick = overview.kpis.find((k) => k.metric === "Pick rate")!
    expect(pick.current.rate).toBeCloseTo(0.25, 10)
    expect(pick.previous!.rate).toBeCloseTo(0.5, 10)
    expect(pick.change!.delta).toBeCloseTo(-0.25, 10)
    expect(pick.change!.label).toBe("Real change")
  })

  it("leaves out the change when either round has fewer than 30 runs", () => {
    // Success: 10 tested runs of mine in the latest round → too few.
    const success = overview.kpis.find((k) => k.metric === "Success rate")!
    expect(success.current.n).toBe(10)
    expect(success.current.tooFew).toBe(true)
    expect(success.change).toBeNull()
  })

  it("ranks the leaderboard and marks you and built-their-own", () => {
    expect(overview.leaderboard.map((r) => [r.key, r.kind, r.rate.successes])).toEqual([
      ["fic_competitor_a", "competitor", 20],
      [ME, "you", 10],
      ["built_own", "built_own", 10],
      ["other", "other", 0],
    ])
  })

  it("breaks the latest round down by model", () => {
    expect(overview.byModel.map((m) => [m.model, m.runs, m.pick.successes])).toEqual([
      ["claude-sonnet-4", 26, 6],
      ["gpt-5", 14, 4],
    ])
  })

  it("finds the top issue, an example run and a matching suggestion", () => {
    const issue = overview.topIssue!
    expect(issue.failureType).toBe("dashboard_api_key")
    expect(issue.count).toBe(4)
    expect(issue.testedRuns).toBe(10)
    expect(latestRound.find((r) => r.id === issue.exampleRunId)?.failureType).toBe(
      "dashboard_api_key"
    )
    expect(issue.suggestion?.id).toBe("s1")
  })

  it("summarizes what was tested", () => {
    expect(overview.whatWeTested.promptsUsed).toBe(2)
    expect(overview.whatWeTested.frameworks).toEqual(["express", "nextjs"])
    expect(overview.whatWeTested.models).toEqual(["claude-sonnet-4", "gpt-5"])
    expect(overview.whatWeTested.modes).toEqual({ agent: 40, memory: 0, forced: 0 })
  })

  it("plots one trend point per round", () => {
    expect(overview.trend.points.map((p) => [p.date, p.rate.rate])).toEqual([
      ["2026-11-09", 0.5],
      ["2026-11-16", 0.25],
    ])
    expect(overview.trend.modelsAdded).toEqual([{ date: "2026-11-16", model: "gpt-5" }])
  })

  it("returns null when there are no runs", () => {
    expect(buildOverview({ vendorId: ME, vendors, prompts, runs: [], suggestions })).toBeNull()
  })

  it("has no previous round or change after a single test", () => {
    const single = buildOverview({ vendorId: ME, vendors, prompts, runs: latestRound, suggestions })!
    expect(single.previousDate).toBeNull()
    expect(single.kpis.every((k) => k.change === null)).toBe(true)
  })
})

describe("buildTests", () => {
  it("lists rounds newest first and flattens the latest runs", () => {
    const data = buildTests({
      vendorId: ME,
      vendors,
      prompts,
      runs: [...previousRound, ...latestRound],
    })
    expect(data.rounds.map((r) => [r.date, r.runs])).toEqual([
      ["2026-11-16", 40],
      ["2026-11-09", 40],
    ])
    expect(data.shownRuns).toHaveLength(40)
    const builtOwn = data.shownRuns.find((r) => r.picked === "Built their own")!
    expect(builtOwn.prompt).toBe("Add SSO")
    expect(builtOwn.pickedIsYou).toBe(false)
  })
})

describe("buildTraffic", () => {
  const sources: TrafficSource[] = [
    {
      vendorId: ME,
      channel: "docs",
      status: "connected",
      sourceLabel: "Docs server logs",
      connectedAt: "2026-09-01T00:00:00.000Z",
      provenance: "sample",
    },
    {
      vendorId: ME,
      channel: "api_signups",
      status: "not_connected",
      sourceLabel: "Sign-up webhook",
      provenance: "sample",
    },
  ]
  const points: TrafficPoint[] = Array.from({ length: 60 }, (_, i) => ({
    vendorId: ME,
    channel: "docs" as const,
    date: new Date(Date.UTC(2026, 8, 18 + i)).toISOString().slice(0, 10),
    metric: "agent_visits",
    value: i < 30 ? 10 : 12,
    provenance: "sample" as const,
  }))

  const data = buildTraffic(sources, points)

  it("returns all four channels in a fixed order", () => {
    expect(data.channels.map((c) => [c.channel, c.status])).toEqual([
      ["docs", "connected"],
      ["remote_mcp", "not_connected"],
      ["api_signups", "not_connected"],
      ["sdk_downloads", "not_connected"],
    ])
  })

  it("sums the last 30 days and compares with the 30 before", () => {
    const docs = data.channels[0]
    expect(data.endDate).toBe("2026-11-16")
    expect(docs.metrics[0]).toMatchObject({
      metric: "agent_visits",
      current: 360,
      previous: 300,
    })
    expect(docs.metrics[0].change).toBeCloseTo(0.2, 10)
    expect(docs.series).toHaveLength(30)
  })

  it("reports crawler visits with no rows as zero and no change", () => {
    expect(data.channels[0].metrics[1]).toMatchObject({
      metric: "crawler_visits",
      current: 0,
      change: null,
    })
  })

  it("shows no numbers for channels that are not connected", () => {
    const signups = data.channels[2]
    expect(signups.metrics).toEqual([])
    expect(signups.series).toEqual([])
    expect(signups.sourceLabel).toBe("Sign-up webhook")
  })
})

describe("weakestProvenance", () => {
  it("returns the weakest provenance among rows", () => {
    expect(weakestProvenance([{ provenance: "measured" }, { provenance: "public" }])).toBe(
      "public"
    )
    expect(weakestProvenance([{ provenance: "measured" }, { provenance: "sample" }])).toBe(
      "sample"
    )
    expect(weakestProvenance([{ provenance: "measured" }])).toBe("measured")
  })

  it("defaults to sample with no rows", () => {
    expect(weakestProvenance([])).toBe("sample")
  })
})

describe("buildLeaderboard", () => {
  // Six competitors: the top 4 by picks get rows, the other 2 share one row.
  const many: Vendor[] = [
    ...vendors,
    ...["b", "c", "d", "e", "f"].map((x) => ({
      id: `fic_competitor_${x}`,
      name: `Competitor ${x.toUpperCase()}`,
      category: "auth",
      npmPackages: [],
    })),
  ]
  const picks: Array<[string, number]> = [
    [ME, 8],
    ["built_own", 6],
    ["fic_competitor_a", 10],
    ["fic_competitor_b", 7],
    ["fic_competitor_c", 5],
    ["fic_competitor_d", 4],
    ["fic_competitor_e", 2],
    ["fic_competitor_f", 1],
    ["other", 3],
  ]
  const runs = picks.flatMap(([id, n]) =>
    repeat(n, () => run("2026-11-16", { pickedVendorId: id }))
  )
  const rows = buildLeaderboard(runs, many, ME)

  it("keeps the top 4 competitors and folds the rest into one row", () => {
    expect(rows.map((r) => [r.key, r.rate.successes])).toEqual([
      ["fic_competitor_a", 10],
      [ME, 8],
      ["fic_competitor_b", 7],
      ["built_own", 6],
      ["fic_competitor_c", 5],
      ["fic_competitor_d", 4],
      ["group:rest", 3],
      ["other", 3],
    ])
    const rest = rows.find((r) => r.kind === "rest")!
    expect(rest.members).toBe(2)
    expect(rest.rate.n).toBe(46)
  })

  it("has no folded row with 4 or fewer competitors", () => {
    expect(buildLeaderboard(latestRound, vendors, ME).some((r) => r.kind === "rest")).toBe(
      false
    )
  })
})

describe("choosing which test to show (asOf)", () => {
  const runs = [...previousRound, ...latestRound]

  it("shows an earlier test and compares it with the one before", () => {
    const earlier = buildOverview({ vendorId: ME, vendors, prompts, runs, suggestions, asOf: "2026-11-09" })!
    expect(earlier.shownDate).toBe("2026-11-09")
    expect(earlier.latestDate).toBe("2026-11-16")
    expect(earlier.previousDate).toBeNull()
    expect(earlier.kpis[0].current.rate).toBeCloseTo(0.5, 10)
    // The trend still covers every test.
    expect(earlier.trend.points).toHaveLength(2)
  })

  it("falls back to the latest test for an unknown date", () => {
    const fallback = buildOverview({ vendorId: ME, vendors, prompts, runs, suggestions, asOf: "2020-01-01" })!
    expect(fallback.shownDate).toBe("2026-11-16")
    expect(fallback.previousDate).toBe("2026-11-09")
  })

  it("lists the shown test's runs on the Tests page", () => {
    const data = buildTests({ vendorId: ME, vendors, prompts, runs, asOf: "2026-11-09" })
    expect(data.shownDate).toBe("2026-11-09")
    expect(data.latestDate).toBe("2026-11-16")
    expect(data.shownRuns).toHaveLength(previousRound.length)
    expect(data.rounds).toHaveLength(2)
  })
})

describe("traffic window", () => {
  it("accepts 7, 30 or 90 days and falls back to 30", () => {
    expect(parseTrafficWindow("7")).toBe(7)
    expect(parseTrafficWindow("90")).toBe(90)
    expect(parseTrafficWindow(["90"])).toBe(90)
    expect(parseTrafficWindow(undefined)).toBe(30)
    expect(parseTrafficWindow("14")).toBe(30)
  })

  it("sums over the chosen window", () => {
    const sources: TrafficSource[] = [
      {
        vendorId: ME,
        channel: "docs",
        status: "connected",
        sourceLabel: "Docs server logs",
        connectedAt: "2026-09-01T00:00:00.000Z",
        provenance: "sample",
      },
    ]
    const points: TrafficPoint[] = Array.from({ length: 20 }, (_, i) => ({
      vendorId: ME,
      channel: "docs" as const,
      date: new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10),
      metric: "agent_visits",
      value: 1,
      provenance: "sample" as const,
    }))
    const week = buildTraffic(sources, points, 7)
    expect(week.windowDays).toBe(7)
    expect(week.channels[0].metrics[0]).toMatchObject({ current: 7, previous: 7, change: 0 })
    expect(week.channels[0].series).toHaveLength(7)
  })
})
