// Plain-language labels for ids and enum values shown in the UI.

import type { ProvenanceKind, Run, Suggestion, TrafficChannel } from "./data/types"

export const failureTypeLabels: Record<string, string> = {
  dashboard_api_key: "Needs an API key from the dashboard",
  outdated_docs: "Docs were out of date",
  missing_step: "Docs skip a setup step",
  wrong_param: "Wrong parameter",
  version_mismatch: "Version mismatch",
  timeout: "Timed out",
  auth_config_error: "Auth config error",
}

export function failureTypeLabel(type: string): string {
  return failureTypeLabels[type] ?? type.replaceAll("_", " ")
}

export const pickSourceLabels: Record<NonNullable<Run["pickSource"]>, string> = {
  memory: "From memory, no lookup",
  web: "Web search",
  docs: "Your docs or llms.txt",
  gateway: "Gateway tool search",
}

export const modeLabels: Record<Run["mode"], string> = {
  agent: "Open task",
  memory: "Memory only",
  forced: "Told which to use",
}

export const harnessLabels: Record<Run["harness"], string> = {
  "claude-code": "Claude Code",
  codex: "Codex",
  "api-memory": "API, memory only",
  "gateway-sim": "Gateway simulator",
}

export const frameworkLabels: Record<string, string> = {
  nextjs: "Next.js",
  express: "Express",
  fastify: "Fastify",
  remix: "Remix",
  astro: "Astro",
  sveltekit: "SvelteKit",
}

export const provenanceLabels: Record<ProvenanceKind, string> = {
  sample: "Sample data",
  public: "Public",
  measured: "Measured",
}

export const channelLabels: Record<TrafficChannel, string> = {
  docs: "Docs",
  remote_mcp: "Remote MCP",
  api_signups: "API sign-ups",
  sdk_downloads: "SDK downloads",
}

export const channelDescriptions: Record<TrafficChannel, string> = {
  docs: "Agents and AI crawlers reading your docs.",
  remote_mcp: "Agents using your hosted MCP server.",
  api_signups: "Accounts created by agents through your API.",
  sdk_downloads: "Installs of your SDK packages.",
}

export const trafficMetricLabels: Record<string, string> = {
  agent_visits: "Live agent visits",
  crawler_visits: "Training crawler visits",
  sessions: "Agent sessions",
  tool_calls: "Tool calls",
  agent_signups: "Agent-created sign-ups",
  downloads: "Downloads",
}

export const suggestionTargetLabels: Record<Suggestion["target"], string> = {
  mcp_tool_description: "MCP tool description",
  docs_page: "Docs page",
  readme: "README",
  llms_txt: "llms.txt",
  openapi: "OpenAPI spec",
}

export const suggestionStatusLabels: Record<Suggestion["status"], string> = {
  draft: "Draft",
  testing: "Testing",
  verified: "Verified",
  rejected: "Rejected",
}

/** Display name for a product id; "other" is spelled out as unrecognized. */
export function productLabel(vendorId: string, name: string): string {
  return vendorId === "other" ? "Other (unrecognized)" : name
}
