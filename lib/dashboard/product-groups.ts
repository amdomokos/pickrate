/**
 * The one rule for long product lists (leaderboard rows, "Picked" filter):
 * you, Built their own, the top 4 competitors by picks (what a gateway
 * top-5 shows next to you), all other competitors as one group, and Other
 * (picks that matched no known product).
 */

import { specialVendorIds } from "../data/ids"

export const TOP_COMPETITORS = 4

export interface ProductCount {
  vendorId: string
  name: string
  count: number
}

export interface ProductGroups {
  you: ProductCount | null
  builtOwn: ProductCount | null
  top: ProductCount[] // most-picked competitors, at most TOP_COMPETITORS
  rest: ProductCount[] // remaining competitors, shown as one group
  other: ProductCount | null
}

export function groupProducts(
  items: ProductCount[],
  youId: string,
  topN = TOP_COMPETITORS
): ProductGroups {
  const find = (id: string) => items.find((i) => i.vendorId === id) ?? null
  const competitors = items
    .filter(
      (i) =>
        i.vendorId !== youId &&
        !(specialVendorIds as readonly string[]).includes(i.vendorId)
    )
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))

  return {
    you: find(youId),
    builtOwn: find("built_own"),
    top: competitors.slice(0, topN),
    rest: competitors.slice(topN),
    other: find("other"),
  }
}

/** Counts picks per product in `rows`, keeping the first name seen for each id. */
export function countPicks(
  rows: ReadonlyArray<{ pickedVendorId: string; picked: string }>
): ProductCount[] {
  const counts = new Map<string, ProductCount>()
  for (const row of rows) {
    const entry = counts.get(row.pickedVendorId)
    if (entry) entry.count++
    else counts.set(row.pickedVendorId, { vendorId: row.pickedVendorId, name: row.picked, count: 1 })
  }
  return [...counts.values()]
}

export type PickedKey =
  | "you"
  | "not_you"
  | "built_own"
  | "rest"
  | "other"
  | `vendor:${string}`

/**
 * The picked-vendor ids a filter key selects, or undefined for "any product".
 * "Not you" covers every other pick, including Built their own and Other.
 */
export function idsForPickedKey(
  key: PickedKey | null,
  groups: ProductGroups,
  youId: string
): string[] | undefined {
  if (key === null) return undefined
  const ids = (items: Array<ProductCount | null>) =>
    items.filter((i): i is ProductCount => i !== null).map((i) => i.vendorId)

  switch (key) {
    case "you":
      return [youId]
    case "built_own":
      return ["built_own"]
    case "other":
      return ["other"]
    case "rest":
      return ids(groups.rest)
    case "not_you":
      return ids([groups.builtOwn, ...groups.top, ...groups.rest, groups.other])
    default:
      return [key.slice("vendor:".length)]
  }
}
