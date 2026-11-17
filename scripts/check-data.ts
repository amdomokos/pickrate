/**
 * Data integrity check: validates all sample data files.
 * Run: npx tsx scripts/check-data.ts
 */

import fs from "fs"
import path from "path"
import {
  VendorSchema,
  PromptSchema,
  RunSchema,
  ToolCallSchema,
  SuggestionSchema,
} from "../lib/data/types"

const dir = path.join(process.cwd(), "data", "sample")
const errors: string[] = []

function loadAndValidate<T>(
  file: string,
  schema: { safeParse: (d: unknown) => { success: boolean; error?: any; data?: T } }
): T[] {
  const filePath = path.join(dir, file)
  const raw = JSON.parse(fs.readFileSync(filePath, "utf-8"))
  if (!Array.isArray(raw)) {
    errors.push(`${file}: not an array`)
    return []
  }
  const valid: T[] = []
  for (let i = 0; i < raw.length; i++) {
    const res = schema.safeParse(raw[i])
    if (!res.success) {
      for (const issue of res.error.issues) {
        errors.push(`${file} row ${i}: ${issue.path.join(".")} — ${issue.message}`)
      }
    } else {
      valid.push(res.data as T)
    }
  }
  return valid
}

// Load all data
const vendors = loadAndValidate("vendors.json", VendorSchema)
const prompts = loadAndValidate("prompts.json", PromptSchema)
const runs = loadAndValidate("runs.json", RunSchema)
const toolCalls = loadAndValidate("tool-calls.json", ToolCallSchema)
const suggestions = loadAndValidate("suggestions.json", SuggestionSchema)

// Build indexes
const vendorIds = new Set(vendors.map((v) => v.id))
vendorIds.add("built_own")
vendorIds.add("other")
const promptIds = new Set(prompts.map((p) => p.id))
const runIds = new Set<string>()

// Check runs
for (let i = 0; i < runs.length; i++) {
  const r = runs[i]

  // Unique run ids
  if (runIds.has(r.id)) {
    errors.push(`runs.json row ${i}: duplicate run id "${r.id}"`)
  }
  runIds.add(r.id)

  // promptId exists
  if (!promptIds.has(r.promptId)) {
    errors.push(`runs.json row ${i}: promptId "${r.promptId}" not in prompts.json`)
  }

  // Vendor references exist
  if (!vendorIds.has(r.pickedVendorId)) {
    errors.push(`runs.json row ${i}: pickedVendorId "${r.pickedVendorId}" not in vendors`)
  }
  if (r.forcedVendorId && !vendorIds.has(r.forcedVendorId)) {
    errors.push(`runs.json row ${i}: forcedVendorId "${r.forcedVendorId}" not in vendors`)
  }
  if (r.shortlist) {
    for (const vid of r.shortlist) {
      if (!vendorIds.has(vid)) {
        errors.push(`runs.json row ${i}: shortlist vendor "${vid}" not in vendors`)
      }
    }
  }

  // Provenance check
  if (r.provenance !== "sample") {
    errors.push(`runs.json row ${i}: expected provenance "sample", got "${r.provenance}"`)
  }
}

// Check tool calls
for (let i = 0; i < toolCalls.length; i++) {
  const tc = toolCalls[i]
  if (!runIds.has(tc.runId)) {
    errors.push(`tool-calls.json row ${i}: runId "${tc.runId}" not in runs.json`)
  }
  if (tc.provenance !== "sample") {
    errors.push(`tool-calls.json row ${i}: expected provenance "sample", got "${tc.provenance}"`)
  }
}

// Check suggestions
for (let i = 0; i < suggestions.length; i++) {
  const s = suggestions[i]
  if (!vendorIds.has(s.vendorId)) {
    errors.push(`suggestions.json row ${i}: vendorId "${s.vendorId}" not in vendors`)
  }
  if (s.provenance !== "sample") {
    errors.push(`suggestions.json row ${i}: expected provenance "sample", got "${s.provenance}"`)
  }
}

// Run count per model
const modelCounts: Record<string, number> = {}
for (const r of runs) {
  modelCounts[r.model] = (modelCounts[r.model] ?? 0) + 1
}

// Report
console.log("=== Data Integrity Check ===")
console.log(`Vendors: ${vendors.length}`)
console.log(`Prompts: ${prompts.length}`)
console.log(`Runs: ${runs.length}`)
console.log(`Tool calls: ${toolCalls.length}`)
console.log(`Suggestions: ${suggestions.length}`)
console.log()
console.log("Runs per model:")
for (const [model, count] of Object.entries(modelCounts).sort()) {
  console.log(`  ${model}: ${count}`)
}
console.log()

if (errors.length > 0) {
  console.error(`FAILED: ${errors.length} error(s)`)
  for (const e of errors) {
    console.error(`  ✗ ${e}`)
  }
  process.exit(1)
} else {
  console.log("ALL CHECKS PASSED")
}
