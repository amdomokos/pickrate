"use client"

import { Area, AreaChart, XAxis, YAxis, type TooltipContentProps } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import { formatDate, formatShortDate } from "@/lib/format"

const chartConfig = {
  value: { label: "Daily", color: "var(--chart-1)" },
} satisfies ChartConfig

interface Datum {
  date: string
  value: number | null
}

function TrafficTooltip({
  active,
  payload,
  metricLabel,
}: Partial<TooltipContentProps<number, string>> & { metricLabel: string }) {
  const datum = payload?.[0]?.payload as Datum | undefined
  if (!active || !datum) return null
  return (
    <div className="grid gap-1 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
      <div className="font-medium">{formatDate(datum.date)}</div>
      <div className="text-muted-foreground tabular-nums">
        {datum.value === null ? "No data" : `${datum.value.toLocaleString("en-US")} ${metricLabel.toLowerCase()}`}
      </div>
    </div>
  )
}

/** Daily values for one traffic metric over the window. */
export function TrafficChart({
  series,
  metricLabel,
}: {
  series: Datum[]
  metricLabel: string
}) {
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-28 w-full">
      <AreaChart data={series} margin={{ top: 4, right: 4, left: 4, bottom: 0 }} accessibilityLayer>
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          interval="preserveStartEnd"
          minTickGap={48}
          tickFormatter={(d: string) => formatShortDate(d)}
        />
        <YAxis hide domain={[0, "auto"]} />
        <ChartTooltip cursor content={<TrafficTooltip metricLabel={metricLabel} />} />
        <Area
          dataKey="value"
          type="monotone"
          stroke="var(--color-value)"
          strokeWidth={2}
          fill="var(--color-value)"
          fillOpacity={0.12}
          connectNulls={false}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  )
}
