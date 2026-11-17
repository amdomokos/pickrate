import type {
  Vendor,
  Run,
  ToolCall,
  DescriptionScore,
  Suggestion,
  RunFilter,
  ToolCallFilter,
} from "./types"

export interface DataSource {
  getVendors(category: string): Promise<Vendor[]>
  getRuns(filter: RunFilter): Promise<Run[]>
  getToolCalls(filter: ToolCallFilter): Promise<ToolCall[]>
  getDescriptionScores(server?: string): Promise<DescriptionScore[]>
  getSuggestions(vendorId: string): Promise<Suggestion[]>
}

let cachedSource: DataSource | null = null

export async function getDataSource(): Promise<DataSource> {
  if (cachedSource) return cachedSource

  const kind = process.env.DATA_SOURCE ?? "json"

  if (kind === "postgres") {
    throw new Error("Postgres data source not yet implemented")
  }

  const { JsonDataSource } = await import("./json-source")
  cachedSource = new JsonDataSource()
  return cachedSource
}
