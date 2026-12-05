import { MinusIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react"

import { formatPctChange } from "@/lib/format"
import { cn } from "@/lib/utils"

/**
 * Change in a count vs the previous window, e.g. "+22% vs previous 30 days".
 * Counts have no range, so this is not labeled as a real change.
 */
export function CountChange({
  change,
  windowDays,
  className,
}: {
  change: number | null
  windowDays: number
  className?: string
}) {
  if (change === null) {
    return (
      <span className={cn("text-xs text-muted-foreground", className)}>
        No earlier {windowDays} days to compare
      </span>
    )
  }
  const Icon = change > 0.005 ? TrendingUpIcon : change < -0.005 ? TrendingDownIcon : MinusIcon
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums",
        className
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {formatPctChange(change)} vs previous {windowDays} days
    </span>
  )
}
