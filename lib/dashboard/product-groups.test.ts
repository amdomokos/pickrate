import { describe, it, expect } from "vitest"
import { countPicks, groupProducts, idsForPickedKey } from "./product-groups"

const ME = "fic_example_auth"

const counts = [
  { vendorId: ME, name: "Example Auth Co.", count: 8 },
  { vendorId: "built_own", name: "Built their own", count: 6 },
  { vendorId: "other", name: "Other", count: 3 },
  { vendorId: "c1", name: "Charlie", count: 5 },
  { vendorId: "c2", name: "Alpha", count: 5 },
  { vendorId: "c3", name: "Delta", count: 9 },
  { vendorId: "c4", name: "Echo", count: 1 },
  { vendorId: "c5", name: "Bravo", count: 2 },
  { vendorId: "c6", name: "Foxtrot", count: 0 },
]

describe("groupProducts", () => {
  const groups = groupProducts(counts, ME)

  it("pins you, built-their-own and other outside the competitor list", () => {
    expect(groups.you?.vendorId).toBe(ME)
    expect(groups.builtOwn?.vendorId).toBe("built_own")
    expect(groups.other?.vendorId).toBe("other")
  })

  it("keeps the 4 most-picked competitors, ties broken by name", () => {
    expect(groups.top.map((p) => p.name)).toEqual(["Delta", "Alpha", "Charlie", "Bravo"])
    expect(groups.rest.map((p) => p.name)).toEqual(["Echo", "Foxtrot"])
  })

  it("puts every competitor in top when there are 4 or fewer", () => {
    const small = groupProducts(counts.slice(0, 5), ME)
    expect(small.top).toHaveLength(2)
    expect(small.rest).toEqual([])
  })

  it("returns null slots for products that are missing", () => {
    const only = groupProducts([{ vendorId: "c1", name: "Charlie", count: 1 }], ME)
    expect(only.you).toBeNull()
    expect(only.builtOwn).toBeNull()
    expect(only.other).toBeNull()
  })
})

describe("countPicks", () => {
  it("counts picks per product", () => {
    expect(
      countPicks([
        { pickedVendorId: "a", picked: "A" },
        { pickedVendorId: "b", picked: "B" },
        { pickedVendorId: "a", picked: "A" },
      ])
    ).toEqual([
      { vendorId: "a", name: "A", count: 2 },
      { vendorId: "b", name: "B", count: 1 },
    ])
  })
})

describe("idsForPickedKey", () => {
  const groups = groupProducts(counts, ME)

  it("maps each key to the picked-vendor ids it keeps", () => {
    expect(idsForPickedKey(null, groups, ME)).toBeUndefined()
    expect(idsForPickedKey("you", groups, ME)).toEqual([ME])
    expect(idsForPickedKey("built_own", groups, ME)).toEqual(["built_own"])
    expect(idsForPickedKey("other", groups, ME)).toEqual(["other"])
    expect(idsForPickedKey("rest", groups, ME)).toEqual(["c4", "c6"])
    expect(idsForPickedKey("vendor:c2", groups, ME)).toEqual(["c2"])
  })

  it("selects every pick except yours for not_you", () => {
    expect(idsForPickedKey("not_you", groups, ME)?.sort()).toEqual(
      ["built_own", "c1", "c2", "c3", "c4", "c5", "c6", "other"].sort()
    )
  })
})
