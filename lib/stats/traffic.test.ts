import { describe, it, expect } from "vitest"
import {
  dailySeries,
  latestTrafficDate,
  windowChange,
  windowDates,
} from "./traffic"
import type { TrafficPoint } from "../data/types"

function point(date: string, value: number, metric = "agent_visits"): TrafficPoint {
  return {
    vendorId: "fic_example_auth",
    channel: "docs",
    date,
    metric,
    value,
    provenance: "sample",
  }
}

describe("windowDates", () => {
  it("lists the days ending on the end date, across a month boundary", () => {
    expect(windowDates("2026-11-02", 3)).toEqual([
      "2026-10-31",
      "2026-11-01",
      "2026-11-02",
    ])
  })
})

describe("dailySeries", () => {
  it("fills missing days with null and ignores other metrics", () => {
    const series = dailySeries(
      [point("2026-11-01", 5), point("2026-11-03", 7), point("2026-11-03", 99, "crawler_visits")],
      "agent_visits",
      "2026-11-03",
      3
    )
    expect(series).toEqual([
      { date: "2026-11-01", value: 5 },
      { date: "2026-11-02", value: null },
      { date: "2026-11-03", value: 7 },
    ])
  })
})

describe("windowChange", () => {
  const points = [
    point("2026-11-01", 10),
    point("2026-11-02", 10),
    point("2026-11-03", 12),
    point("2026-11-04", 13),
  ]

  it("compares the last window with the one before", () => {
    const result = windowChange(points, "agent_visits", "2026-11-04", 2)
    expect(result.current).toBe(25)
    expect(result.previous).toBe(20)
    expect(result.change).toBeCloseTo(0.25, 10)
    expect(result.daysWithData).toBe(2)
  })

  it("leaves out the change when the previous window has gaps", () => {
    const result = windowChange(points, "agent_visits", "2026-11-04", 3)
    expect(result.current).toBe(35)
    expect(result.previous).toBeNull()
    expect(result.change).toBeNull()
  })

  it("returns zeros for a metric with no rows", () => {
    const result = windowChange(points, "crawler_visits", "2026-11-04", 2)
    expect(result).toEqual({ current: 0, previous: null, change: null, daysWithData: 0 })
  })
})

describe("latestTrafficDate", () => {
  it("returns the newest date, or null with no rows", () => {
    expect(latestTrafficDate([point("2026-11-02", 1), point("2026-11-04", 1)])).toBe(
      "2026-11-04"
    )
    expect(latestTrafficDate([])).toBeNull()
  })
})
