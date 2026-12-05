/**
 * Builds the AI traffic view from traffic sources and daily rows.
 */

import {
  TrafficChannel,
  trafficMetrics,
  type ProvenanceKind,
  type TrafficPoint,
  type TrafficSource,
} from "../data/types"
import {
  dailySeries,
  latestTrafficDate,
  windowChange,
  type WindowChange,
} from "../stats/traffic"
import { weakestProvenance } from "./provenance"

export const TRAFFIC_WINDOW_DAYS = 30
export const TRAFFIC_WINDOW_OPTIONS = [7, 30, 90] as const

/** A window size from a URL value, falling back to 30 days. */
export function parseTrafficWindow(value: string | string[] | undefined): number {
  const days = Number(Array.isArray(value) ? value[0] : value)
  return (TRAFFIC_WINDOW_OPTIONS as readonly number[]).includes(days)
    ? days
    : TRAFFIC_WINDOW_DAYS
}

export interface TrafficMetricSummary extends WindowChange {
  metric: string
}

export interface TrafficChannelData {
  channel: TrafficChannel
  status: TrafficSource["status"]
  sourceLabel: string | null
  connectedAt: string | null
  provenance: ProvenanceKind
  metrics: TrafficMetricSummary[] // headline metric first; empty when not connected
  series: Array<{ date: string; value: number | null }> // headline metric, daily
}

export interface TrafficData {
  endDate: string | null
  windowDays: number
  channels: TrafficChannelData[]
}

export function buildTraffic(
  sources: TrafficSource[],
  points: TrafficPoint[],
  windowDays: number = TRAFFIC_WINDOW_DAYS
): TrafficData {
  const endDate = latestTrafficDate(points)

  const channels = TrafficChannel.options.map((channel): TrafficChannelData => {
    const source = sources.find((s) => s.channel === channel)
    const channelPoints = points.filter((p) => p.channel === channel)
    const connected = source?.status === "connected"
    const metrics =
      connected && endDate
        ? trafficMetrics[channel].map((metric) => ({
            metric,
            ...windowChange(channelPoints, metric, endDate, windowDays),
          }))
        : []

    return {
      channel,
      status: connected ? "connected" : "not_connected",
      sourceLabel: source?.sourceLabel ?? null,
      connectedAt: source?.connectedAt ?? null,
      provenance: weakestProvenance([
        ...(source ? [source] : []),
        ...channelPoints,
      ]),
      metrics,
      series:
        connected && endDate
          ? dailySeries(
              channelPoints,
              trafficMetrics[channel][0],
              endDate,
              windowDays
            )
          : [],
    }
  })

  return { endDate, windowDays, channels }
}
