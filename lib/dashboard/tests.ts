/**
 * Builds the Tests page: one row per test round and a flat run list for the
 * latest round.
 */

import type { Prompt, ProvenanceKind, Run, Vendor } from "../data/types"
import {
  buildRate,
  pickRate,
  successRate,
  type RateWithRange,
} from "../stats"
import { groupByTestRound, shownRoundIndex } from "../stats/rounds"
import { weakestProvenance } from "./provenance"

export interface TestRoundRow {
  date: string
  runs: number
  models: string[]
  pick: RateWithRange
  success: RateWithRange
  build: RateWithRange
  provenance: ProvenanceKind
}

// The fields the runs table shows. Kept small so the page stays light.
export interface RunRow {
  id: string
  createdAt: string
  model: string
  harness: Run["harness"]
  mode: Run["mode"]
  prompt: string
  pickedVendorId: string
  picked: string
  pickedIsYou: boolean
  setupOk: boolean | null
  working: boolean | null
  failureType: string | null
  costUsd: number
  durationSec: number
  provenance: ProvenanceKind
}

export interface TestsData {
  vendorId: string
  rounds: TestRoundRow[] // newest first
  shownDate: string | null // the test whose runs are listed
  latestDate: string | null
  shownRuns: RunRow[]
  provenance: ProvenanceKind
}

export function buildTests(input: {
  vendorId: string
  vendors: Vendor[]
  prompts: Prompt[]
  runs: Run[]
  asOf?: string | null
}): TestsData {
  const { vendorId, vendors, prompts, runs, asOf } = input
  const rounds = groupByTestRound(runs)
  const vendorNames = new Map(vendors.map((v) => [v.id, v.name]))
  const promptTexts = new Map(prompts.map((p) => [p.id, p.text]))
  const shown = rounds[shownRoundIndex(rounds, asOf)]

  return {
    vendorId,
    rounds: rounds
      .map((round) => ({
        date: round.date,
        runs: round.runs.length,
        models: [...new Set(round.runs.map((r) => r.model))].sort(),
        pick: pickRate(round.runs, vendorId),
        success: successRate(round.runs, vendorId),
        build: buildRate(round.runs),
        provenance: weakestProvenance(round.runs),
      }))
      .reverse(),
    shownDate: shown?.date ?? null,
    latestDate: rounds.at(-1)?.date ?? null,
    shownRuns: (shown?.runs ?? []).map((r) => ({
      id: r.id,
      createdAt: r.createdAt,
      model: r.model,
      harness: r.harness,
      mode: r.mode,
      prompt: promptTexts.get(r.promptId) ?? r.promptId,
      pickedVendorId: r.pickedVendorId,
      picked: vendorNames.get(r.pickedVendorId) ?? r.pickedVendorId,
      pickedIsYou: r.pickedVendorId === vendorId,
      setupOk: r.setupOk,
      working: r.working,
      failureType: r.failureType ?? null,
      costUsd: r.costUsd,
      durationSec: r.durationSec,
      provenance: r.provenance,
    })),
    provenance: weakestProvenance(runs),
  }
}
