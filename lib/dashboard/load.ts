/**
 * Cached loaders for the dashboard pages. They read only through the
 * DataSource interface and hand rows to the pure builders.
 */

import { getDataSource } from "../data/source"
import type { Prompt, Run, ToolCall } from "../data/types"
import { groupByTestRound } from "../stats/rounds"
import { buildOverview, type OverviewData } from "./overview"
import { buildTests, type TestsData } from "./tests"
import { buildTraffic, type TrafficData } from "./traffic"

export interface ExampleRun {
  run: Run
  prompt: Prompt | null
  vendorName: string
  toolCalls: ToolCall[]
}

export async function getOverviewData(
  vendorId: string,
  category: string,
  asOf: string | null = null
): Promise<{ overview: OverviewData; example: ExampleRun | null } | null> {
  "use cache"
  const source = await getDataSource()
  const [vendors, prompts, runs, suggestions] = await Promise.all([
    source.getVendors(category),
    source.getPrompts(category),
    source.getRuns({ category }),
    source.getSuggestions(vendorId),
  ])

  const overview = buildOverview({ vendorId, vendors, prompts, runs, suggestions, asOf })
  if (!overview) return null

  const exampleId = overview.topIssue?.exampleRunId
  const run = exampleId ? runs.find((r) => r.id === exampleId) : undefined
  const example: ExampleRun | null = run
    ? {
        run,
        prompt: prompts.find((p) => p.id === run.promptId) ?? null,
        vendorName: overview.vendor.name,
        toolCalls: (await source.getToolCalls({ runId: run.id })).sort(
          (a, b) => a.seq - b.seq
        ),
      }
    : null

  return { overview, example }
}

export async function getTestsData(
  vendorId: string,
  category: string,
  asOf: string | null = null
): Promise<TestsData & { overview: OverviewData | null }> {
  "use cache"
  const source = await getDataSource()
  const [vendors, prompts, runs] = await Promise.all([
    source.getVendors(category),
    source.getPrompts(category),
    source.getRuns({ category }),
  ])
  return {
    ...buildTests({ vendorId, vendors, prompts, runs, asOf }),
    overview: buildOverview({ vendorId, vendors, prompts, runs, suggestions: [], asOf }),
  }
}

export async function getTrafficData(
  vendorId: string,
  windowDays?: number
): Promise<TrafficData> {
  "use cache"
  const source = await getDataSource()
  const [sources, points] = await Promise.all([
    source.getTrafficSources(vendorId),
    source.getTraffic(vendorId),
  ])
  return buildTraffic(sources, points, windowDays)
}

/** Test round dates for the header picker, newest first. */
export async function getTestDates(category: string): Promise<string[]> {
  "use cache"
  const source = await getDataSource()
  const runs = await source.getRuns({ category })
  return groupByTestRound(runs)
    .map((round) => round.date)
    .reverse()
}

/** Display name of a product, or null when the category has no such vendor. */
export async function getProductName(
  vendorId: string,
  category: string
): Promise<string | null> {
  "use cache"
  const source = await getDataSource()
  const vendors = await source.getVendors(category)
  return vendors.find((v) => v.id === vendorId)?.name ?? null
}
