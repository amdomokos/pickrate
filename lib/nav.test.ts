import { describe, expect, it } from "vitest"
import {
  isNavItemActive,
  navItems,
  pagePathOf,
  parseTestParam,
  productIdOf,
  productPath,
} from "./nav"

const P = "fic_example_auth"

describe("navItems", () => {
  it("lists the sidebar pages in order", () => {
    expect(navItems.map((item) => item.title)).toEqual([
      "Overview",
      "Tests",
      "Matchups",
      "Suggestions",
      "AI traffic",
    ])
  })

  it("has unique paths", () => {
    const paths = navItems.map((item) => item.path)
    expect(new Set(paths).size).toBe(paths.length)
  })
})

describe("productPath", () => {
  it("builds product URLs with an optional test", () => {
    expect(productPath(P)).toBe("/fic_example_auth")
    expect(productPath(P, "/tests")).toBe("/fic_example_auth/tests")
    expect(productPath(P, "/tests", "2026-11-09")).toBe(
      "/fic_example_auth/tests?test=2026-11-09"
    )
    expect(productPath(P, "", null)).toBe("/fic_example_auth")
  })
})

describe("pagePathOf", () => {
  it("strips the product prefix", () => {
    expect(pagePathOf("/fic_example_auth", P)).toBe("")
    expect(pagePathOf("/fic_example_auth/tests", P)).toBe("/tests")
  })

  it("returns null outside the product", () => {
    expect(pagePathOf("/other_product/tests", P)).toBeNull()
    expect(pagePathOf("/fic_example_auth_2", P)).toBeNull()
  })
})

describe("isNavItemActive", () => {
  it("matches the overview only on the product root", () => {
    expect(isNavItemActive("/fic_example_auth", P, "")).toBe(true)
    expect(isNavItemActive("/fic_example_auth/tests", P, "")).toBe(false)
  })

  it("matches a page and its sub-pages", () => {
    expect(isNavItemActive("/fic_example_auth/tests", P, "/tests")).toBe(true)
    expect(isNavItemActive("/fic_example_auth/tests/run-1", P, "/tests")).toBe(true)
  })

  it("does not match a different page with the same prefix", () => {
    expect(isNavItemActive("/fic_example_auth/tests-archive", P, "/tests")).toBe(false)
    expect(isNavItemActive("/fic_example_auth/matchups", P, "/tests")).toBe(false)
  })

  it("marks exactly one item active for each sidebar page", () => {
    for (const item of navItems) {
      const pathname = productPath(P, item.path)
      const active = navItems.filter((other) => isNavItemActive(pathname, P, other.path))
      expect(active).toEqual([item])
    }
  })
})

describe("parseTestParam", () => {
  const dates = ["2026-11-16", "2026-11-09"]

  it("accepts a known test date", () => {
    expect(parseTestParam("2026-11-09", dates)).toBe("2026-11-09")
    expect(parseTestParam(["2026-11-09", "x"], dates)).toBe("2026-11-09")
  })

  it("falls back to null (latest) for missing or unknown values", () => {
    expect(parseTestParam(undefined, dates)).toBeNull()
    expect(parseTestParam("2026-01-01", dates)).toBeNull()
    expect(parseTestParam("", dates)).toBeNull()
  })
})

describe("productIdOf", () => {
  it("reads the product param", () => {
    expect(productIdOf({ product: P })).toBe(P)
    expect(productIdOf({ product: [P, "x"] })).toBe(P)
    expect(productIdOf({})).toBe("")
  })
})
