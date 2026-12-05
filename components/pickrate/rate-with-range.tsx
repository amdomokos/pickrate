import { cn } from "@/lib/utils"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { formatHalfRange, formatPct, formatRange } from "@/lib/format"
import type { RateWithRange as Rate } from "@/lib/stats"

/**
 * A rate with its 95% range, e.g. "31% ±6". Below 30 runs it says so instead
 * of showing a range.
 */
export function RateWithRange({
  rate,
  nLabel = "runs",
  size = "sm",
  className,
}: {
  rate: Rate
  nLabel?: string
  size?: "sm" | "lg"
  className?: string
}) {
  if (rate.tooFew) {
    return (
      <span
        className={cn(
          "text-muted-foreground",
          size === "sm" && "flex flex-col text-xs leading-tight",
          className
        )}
      >
        <span>Not enough runs yet</span>{" "}
        <span className="tabular-nums">(n = {rate.n})</span>
      </span>
    )
  }

  return (
    <Tooltip>
      <TooltipTrigger
        className={cn(
          "inline-flex cursor-help items-baseline gap-1 rounded-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
          className
        )}
      >
        <span
          className={cn(
            size === "lg" && "font-heading text-3xl font-semibold tracking-tight"
          )}
        >
          {formatPct(rate.rate)}
        </span>
        <span
          className={cn(
            "text-muted-foreground",
            size === "lg" ? "text-sm" : "text-xs"
          )}
        >
          {formatHalfRange(rate)}
        </span>
      </TooltipTrigger>
      <TooltipContent>
        95% range {formatRange(rate)} · n = {rate.n} {nLabel}
      </TooltipContent>
    </Tooltip>
  )
}
