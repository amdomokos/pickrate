import fs from "fs/promises"
import path from "path"
import {
  VendorSchema,
  PromptSchema,
  RunSchema,
  ToolCallSchema,
  DescriptionScoreSchema,
  SuggestionSchema,
  TrafficSourceSchema,
  TrafficPointSchema,
} from "./types"
import type {
  Vendor,
  Prompt,
  Run,
  ToolCall,
  DescriptionScore,
  Suggestion,
  TrafficSource,
  TrafficPoint,
  RunFilter,
  ToolCallFilter,
} from "./types"
import type { DataSource } from "./source"

const DATA_DIR = path.join(process.cwd(), "data")

async function readJson<T>(filePath: string, schema: { parse: (d: unknown) => T }): Promise<T[]> {
  let raw: string
  try {
    raw = await fs.readFile(filePath, "utf-8")
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return []
    throw e
  }
  const arr = JSON.parse(raw)
  if (!Array.isArray(arr)) return []
  return arr.map((item, i) => {
    try {
      return schema.parse(item)
    } catch (e) {
      throw new Error(`${path.basename(filePath)} row ${i}: ${(e as Error).message}`)
    }
  })
}

function matchesFilter(item: object, filter: object): boolean {
  for (const [key, value] of Object.entries(filter)) {
    if (value === undefined) continue
    if ((item as Record<string, unknown>)[key] !== value) return false
  }
  return true
}

export class JsonDataSource implements DataSource {
  async getVendors(category: string): Promise<Vendor[]> {
    const all = await readJson(
      path.join(DATA_DIR, "sample", "vendors.json"),
      VendorSchema
    )
    return all.filter((v) => v.category === category)
  }

  async getPrompts(category: string): Promise<Prompt[]> {
    const all = await readJson(
      path.join(DATA_DIR, "sample", "prompts.json"),
      PromptSchema
    )
    return all.filter((p) => p.category === category)
  }

  async getRuns(filter: RunFilter): Promise<Run[]> {
    const all = await readJson(
      path.join(DATA_DIR, "sample", "runs.json"),
      RunSchema
    )
    return all.filter((r) => matchesFilter(r, filter))
  }

  async getToolCalls(filter: ToolCallFilter): Promise<ToolCall[]> {
    const all = await readJson(
      path.join(DATA_DIR, "sample", "tool-calls.json"),
      ToolCallSchema
    )
    return all.filter((t) => matchesFilter(t, filter))
  }

  async getDescriptionScores(server?: string): Promise<DescriptionScore[]> {
    const all = await readJson(
      path.join(DATA_DIR, "public", "description-scores.json"),
      DescriptionScoreSchema
    )
    if (server) return all.filter((d) => d.server === server)
    return all
  }

  async getSuggestions(vendorId: string): Promise<Suggestion[]> {
    const all = await readJson(
      path.join(DATA_DIR, "sample", "suggestions.json"),
      SuggestionSchema
    )
    return all.filter((s) => s.vendorId === vendorId)
  }

  async getTrafficSources(vendorId: string): Promise<TrafficSource[]> {
    const all = await readJson(
      path.join(DATA_DIR, "sample", "traffic-sources.json"),
      TrafficSourceSchema
    )
    return all.filter((s) => s.vendorId === vendorId)
  }

  async getTraffic(vendorId: string): Promise<TrafficPoint[]> {
    const all = await readJson(
      path.join(DATA_DIR, "sample", "traffic.json"),
      TrafficPointSchema
    )
    return all.filter((p) => p.vendorId === vendorId)
  }
}
