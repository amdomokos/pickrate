"use client"

import { useRouter } from "next/navigation"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { TRAFFIC_WINDOW_DAYS, TRAFFIC_WINDOW_OPTIONS } from "@/lib/dashboard/traffic"
import { productPath } from "@/lib/nav"

/** 7 / 30 / 90-day window for the AI traffic page, kept in the URL as ?days=. */
export function TrafficWindowToggle({
  productId,
  windowDays,
}: {
  productId: string
  windowDays: number
}) {
  const router = useRouter()

  return (
    <ToggleGroup
      aria-label="Traffic window"
      variant="outline"
      size="sm"
      spacing={0}
      value={[String(windowDays)]}
      onValueChange={(values) => {
        const days = Number(values[0])
        if (!days) return // clicking the active option clears it; keep the window
        const base = productPath(productId, "/traffic")
        router.replace(days === TRAFFIC_WINDOW_DAYS ? base : `${base}?days=${days}`)
      }}
    >
      {TRAFFIC_WINDOW_OPTIONS.map((days) => (
        <ToggleGroupItem key={days} value={String(days)}>
          {days} days
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
