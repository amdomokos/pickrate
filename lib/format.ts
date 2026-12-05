import type { RateWithRange } from "./stats"

const MINUS = "−"

/** 0.314 → "31%" */
export function formatPct(rate: number): string {
  return `${Math.round(rate * 100)}%`
}

/** Half the width of the 95% range, in points: "±6". */
export function formatHalfRange(r: RateWithRange): string {
  return `±${Math.round(((r.high - r.low) / 2) * 100)}`
}

/** "26%–36%" */
export function formatRange(r: RateWithRange): string {
  return `${formatPct(r.low)}–${formatPct(r.high)}`
}

/** A rate difference in percentage points: 0.12 → "+12", -0.03 → "−3". */
export function formatPoints(delta: number): string {
  const points = Math.round(delta * 100)
  if (points === 0) return "0"
  return points > 0 ? `+${points}` : `${MINUS}${Math.abs(points)}`
}

/** A relative change: 0.22 → "+22%". */
export function formatPctChange(change: number): string {
  const pct = Math.round(change * 100)
  if (pct === 0) return "0%"
  return pct > 0 ? `+${pct}%` : `${MINUS}${Math.abs(pct)}%`
}

/** 18400 → "18.4K" */
export function formatCount(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value)
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

const shortDateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})

function toDate(value: string): Date {
  return new Date(value.length === 10 ? `${value}T00:00:00Z` : value)
}

/** "2026-11-16" → "Nov 16, 2026" */
export function formatDate(value: string): string {
  return dateFormat.format(toDate(value))
}

/** "2026-11-16" → "Nov 16" */
export function formatShortDate(value: string): string {
  return shortDateFormat.format(toDate(value))
}

/** "2026-11-16T01:30:00.000Z" → "01:30" (UTC) */
export function formatTime(value: string): string {
  return toDate(value).toISOString().slice(11, 16)
}

/** 0.0412 → "$0.04" */
export function formatUsd(value: number): string {
  return `$${value.toFixed(2)}`
}
