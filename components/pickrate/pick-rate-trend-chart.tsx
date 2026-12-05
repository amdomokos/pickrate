"use client"

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import type { TrendPoint } from "@/lib/dashboard/overview"
import { formatDate, formatHalfRange, formatPct, formatRange, formatShortDate } from "@/lib/format"

const chartConfig = {
  rate: { label: "Pick rate", color: "var(--chart-1)" },
  range: { label: "95% range", color: "var(--chart-1)" },
} satisfies ChartConfig

interface Datum {
  label: string
  point: TrendPoint
  rate: number
  range: [number, number]
}

function TrendTooltip({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  const datum = payload?.[0]?.payload as Datum | undefined
  if (!active || !datum) return null
  const { rate } = datum.point
  return (
    <div className="grid min-w-36 gap-1 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
      <div className="font-medium">Test on {formatDate(datum.point.date)}</div>
      {rate.tooFew ? (
        <div className="text-muted-foreground">Not enough runs yet (n = {rate.n})</div>
      ) : (
        <>
          <div className="tabular-nums">
            Pick rate {formatPct(rate.rate)} {formatHalfRange(rate)}
          </div>
          <div className="text-muted-foreground tabular-nums">
            95% range {formatRange(rate)} · n = {rate.n} runs
          </div>
        </>
      )}
    </div>
  )
}

export function PickRateTrendChart({
  points,
  modelsAdded,
  shownDate,
}: {
  points: TrendPoint[]
  modelsAdded: Array<{ date: string; model: string }>
  shownDate: string
}) {
  const isLatest = points.at(-1)?.date === shownDate
  const data: Datum[] = points.map((point) => ({
    label: formatShortDate(point.date),
    point,
    rate: point.rate.rate * 100,
    range: [point.rate.low * 100, point.rate.high * 100],
  }))
  const yMax = Math.min(
    100,
    Math.ceil(Math.max(...data.map((d) => d.range[1]), 10) / 10) * 10
  )

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
      <AreaChart
        data={data}
        margin={{ top: 24, right: 16, left: 0, bottom: 0 }}
        accessibilityLayer
      >
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis
          domain={[0, yMax]}
          tickFormatter={(v: number) => `${v}%`}
          tickLine={false}
          axisLine={false}
          width={40}
        />
        <ChartTooltip cursor content={<TrendTooltip />} />
        <Area
          dataKey="range"
          type="linear"
          stroke="none"
          fill="var(--color-range)"
          fillOpacity={0.15}
          activeDot={false}
          isAnimationActive={false}
        />
        <Area
          dataKey="rate"
          type="linear"
          stroke="var(--color-rate)"
          strokeWidth={2}
          fill="none"
          fillOpacity={0}
          dot={{ r: 4, fill: "var(--color-rate)", strokeWidth: 0 }}
          activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--background)" }}
          isAnimationActive={false}
        />
        {!isLatest && (
          <ReferenceLine
            x={formatShortDate(shownDate)}
            stroke="var(--foreground)"
            strokeWidth={1.5}
            label={{
              value: "Shown test",
              position: "insideTopRight",
              fill: "var(--foreground)",
              fontSize: 11,
            }}
          />
        )}
        {modelsAdded.map((m) => (
          <ReferenceLine
            key={`${m.date}-${m.model}`}
            x={formatShortDate(m.date)}
            stroke="var(--muted-foreground)"
            strokeDasharray="4 4"
            label={{
              value: `${m.model} added`,
              position: "top",
              fill: "var(--muted-foreground)",
              fontSize: 11,
            }}
          />
        ))}
      </AreaChart>
    </ChartContainer>
  )
}
