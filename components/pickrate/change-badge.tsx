import { MinusIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { formatPoints } from "@/lib/format"
import type { RateDifference } from "@/lib/stats"

/**
 * "Real change −12" or "Within normal variation". A real change for the
 * worse uses the warning style; the text and icon always say which way it went.
 */
export function ChangeBadge({
  change,
  higherIsBetter = true,
}: {
  change: RateDifference
  higherIsBetter?: boolean
}) {
  if (!change.significant) {
    return (
      <Badge variant="outline">
        <MinusIcon data-icon="inline-start" />
        Within normal variation
      </Badge>
    )
  }

  const up = change.delta > 0
  const worse = up !== higherIsBetter
  const Icon = up ? TrendingUpIcon : TrendingDownIcon

  return (
    <Badge variant={worse ? "warning" : "secondary"}>
      <Icon data-icon="inline-start" />
      Real change {formatPoints(change.delta)}
    </Badge>
  )
}
