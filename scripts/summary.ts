/**
 * Sample-data summary: per-model pick, success and build rates.
 * Run: npm run summary
 */

import { getDataSource } from "../lib/data/source"
import { specialVendorIds } from "../lib/data/ids"
import { pickRate, buildRate, wilsonInterval } from "../lib/stats"

const CATEGORY = "auth"

const pct = (rate: number) => `${(rate * 100).toFixed(1)}%`

async function main() {
  const source = await getDataSource()
  const vendors = await source.getVendors(CATEGORY)
  const runs = await source.getRuns({ category: CATEGORY })

  // Vendors first, then built_own and other
  const pickIds = [
    ...vendors
      .map((v) => v.id)
      .filter((id) => !(specialVendorIds as readonly string[]).includes(id)),
    ...specialVendorIds,
  ]
  const models = [...new Set(runs.map((r) => r.model))].sort()

  const rows = models.map((model) => {
    const modelRuns = runs.filter((r) => r.model === model)
    const row: Record<string, string | number> = { model }

    // Pick rates (forced runs excluded, as in lib/stats)
    let pickedTotal = 0
    let pickN = 0
    for (const id of pickIds) {
      const p = pickRate(modelRuns, id)
      row[id] = pct(p.rate)
      pickedTotal += p.successes
      pickN = p.n
    }
    row["pick total"] = pickN > 0 ? pct(pickedTotal / pickN) : "n/a"

    // Success rate over tested runs only (working !== null)
    const tested = modelRuns.filter((r) => r.working !== null)
    const success = wilsonInterval(
      tested.filter((r) => r.working === true).length,
      tested.length
    )
    row["success"] = tested.length > 0 ? pct(success.rate) : "n/a"
    row["tested n"] = tested.length

    row["build"] = pct(buildRate(modelRuns).rate)
    row["pick n"] = pickN
    row["total n"] = modelRuns.length
    return row
  })

  console.log(`=== Sample Data Summary (${CATEGORY}) ===`)
  console.log("Sample data. Pick and build rates exclude forced runs (pick n).")
  console.log("Success rate covers tested runs only (tested n).")
  console.table(rows)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
