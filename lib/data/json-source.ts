import fs from "fs/promises"
import path from "path"
import {
  VendorSchema,
  RunSchema,
  ToolCallSchema,
  DescriptionScoreSchema,
  SuggestionSchema,
} from "./types"
import type {
  Vendor,
  Run,
  ToolCall,
  DescriptionScore,
  Suggestion,
  RunFilter,
  ToolCallFilter,
} from "./types"
import type { DataSource } from "./source"

const DATA_DIR = path.join(process.cwd(), "data")

async function readJson<T>(filePath: string, schema: { parse: (d: unknown) => T }): Promise<T[]> {
  try {
    const raw = await fs.readFile(filePath, "utf-8")
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr.map((item) => schema.parse(item)) : []
  } catch (e: any) {
    if (e.code === "ENOENT") return []
    throw e
  }
}

function matchesFilter<T extends Record<string, any>>(
  item: T,
  filter: Record<string, any>
): boolean {
  for (const [key, value] of Object.entries(filter)) {
    if (value === undefined) continue
    if (item[key] !== value) return false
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
}
