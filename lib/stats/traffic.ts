/**
 * Window sums and changes for daily AI traffic counts.
 *
 * Traffic values are counts, not rates, so changes are plain percentages
 * with no range.
 */

import type { TrafficPoint } from "../data/types"

const DAY_MS = 86400000

function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10)
}

/** Dates in the window of `days` days ending on `endDate`, oldest first. */
export function windowDates(endDate: string, days: number): string[] {
  return Array.from({ length: days }, (_, i) =>
    shiftDate(endDate, i - days + 1)
  )
}

/** Daily values for one metric over the window. Missing days are null. */
export function dailySeries(
  points: TrafficPoint[],
  metric: string,
  endDate: string,
  days: number
): Array<{ date: string; value: number | null }> {
  const byDate = new Map<string, number>()
  for (const p of points) {
    if (p.metric === metric) byDate.set(p.date, (byDate.get(p.date) ?? 0) + p.value)
  }
  return windowDates(endDate, days).map((date) => ({
    date,
    value: byDate.get(date) ?? null,
  }))
}

export interface WindowChange {
  current: number
  previous: number | null // null when the previous window has missing days
  change: number | null // (current - previous) / previous
  daysWithData: number
}

/**
 * Total for the last `days` days ending on `endDate`, compared with the
 * `days` days before. The comparison is left out unless both windows have a
 * value for every day.
 */
export function windowChange(
  points: TrafficPoint[],
  metric: string,
  endDate: string,
  days: number
): WindowChange {
  const series = dailySeries(points, metric, endDate, days * 2)
  const previousDays = series.slice(0, days)
  const currentDays = series.slice(days)

  const sum = (rows: typeof series) =>
    rows.reduce((total, row) => total + (row.value ?? 0), 0)
  const complete = (rows: typeof series) => rows.every((row) => row.value !== null)

  const current = sum(currentDays)
  const previous =
    complete(previousDays) && complete(currentDays) ? sum(previousDays) : null

  return {
    current,
    previous,
    change: previous !== null && previous > 0 ? (current - previous) / previous : null,
    daysWithData: currentDays.filter((row) => row.value !== null).length,
  }
}

/** Latest date with any traffic row, or null when there are none. */
export function latestTrafficDate(points: TrafficPoint[]): string | null {
  let latest: string | null = null
  for (const p of points) if (!latest || p.date > latest) latest = p.date
  return latest
}
