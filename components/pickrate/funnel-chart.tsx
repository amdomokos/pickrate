"use client"

import { Bar, BarChart, LabelList, XAxis, YAxis, type TooltipContentProps } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import type { FunnelStage } from "@/lib/stats"

const chartConfig = {
  rate: { label: "Share of gateway searches", color: "var(--chart-1)" },
} satisfies ChartConfig

function FunnelTooltip({
  active,
  payload,
  total,
}: Partial<TooltipContentProps<number, string>> & { total: number }) {
  const stage = payload?.[0]?.payload as FunnelStage | undefined
  if (!active || !stage) return null
  return (
    <div className="grid gap-1 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
      <div className="font-medium">{stage.name}</div>
      <div className="text-muted-foreground tabular-nums">
        {stage.count} of {total} gateway searches ({Math.round(stage.rate * 100)}%)
      </div>
    </div>
  )
}

export function FunnelChart({ stages, total }: { stages: FunnelStage[]; total: number }) {
  const data = stages.map((s) => ({ ...s, pct: s.rate * 100 }))

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-44 w-full">
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 40 }} accessibilityLayer>
        <XAxis type="number" domain={[0, 100]} hide />
        <YAxis
          type="category"
          dataKey="name"
          tickLine={false}
          axisLine={false}
          width={64}
        />
        <ChartTooltip cursor={false} content={<FunnelTooltip total={total} />} />
        <Bar dataKey="pct" fill="var(--color-rate)" radius={4} barSize={22} isAnimationActive={false}>
          <LabelList
            dataKey="pct"
            position="right"
            formatter={(v) => `${Math.round(Number(v))}%`}
            className="fill-foreground tabular-nums"
            fontSize={12}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
