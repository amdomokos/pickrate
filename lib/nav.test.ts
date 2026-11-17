import { describe, expect, it } from "vitest"
import { isNavItemActive, navItems } from "./nav"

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

  it("has unique hrefs", () => {
    const hrefs = navItems.map((item) => item.href)
    expect(new Set(hrefs).size).toBe(hrefs.length)
  })
})

describe("isNavItemActive", () => {
  it("matches the overview only on the root path", () => {
    expect(isNavItemActive("/", "/")).toBe(true)
    expect(isNavItemActive("/tests", "/")).toBe(false)
  })

  it("matches a page and its sub-pages", () => {
    expect(isNavItemActive("/tests", "/tests")).toBe(true)
    expect(isNavItemActive("/tests/run-1", "/tests")).toBe(true)
  })

  it("does not match a different page with the same prefix", () => {
    expect(isNavItemActive("/tests-archive", "/tests")).toBe(false)
    expect(isNavItemActive("/matchups", "/tests")).toBe(false)
  })

  it("marks exactly one item active for each sidebar page", () => {
    for (const item of navItems) {
      const active = navItems.filter((other) =>
        isNavItemActive(item.href, other.href)
      )
      expect(active).toEqual([item])
    }
  })
})
