import { ChangeBadge } from "@/components/pickrate/change-badge"
import { ProvenanceBadge } from "@/components/pickrate/provenance-badge"
import { RateWithRange } from "@/components/pickrate/rate-with-range"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Kpi } from "@/lib/dashboard/overview"
import type { ProvenanceKind } from "@/lib/data/types"
import { formatPoints, formatShortDate } from "@/lib/format"

export function KpiCard({
  kpi,
  previousDate,
  provenance,
}: {
  kpi: Kpi
  previousDate: string | null
  provenance: ProvenanceKind
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{kpi.metric}</CardTitle>
        <CardAction>
          <ProvenanceBadge provenance={provenance} />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <RateWithRange rate={kpi.current} nLabel={kpi.nLabel} size="lg" />
        <p className="text-xs text-muted-foreground tabular-nums">
          n = {kpi.current.n} {kpi.nLabel}
        </p>
      </CardContent>
      <CardContent className="flex flex-wrap items-center gap-2">
        {kpi.change ? (
          <>
            <ChangeBadge change={kpi.change} higherIsBetter={kpi.higherIsBetter} />
            <span className="text-xs text-muted-foreground tabular-nums">
              {/* A real change already shows its size in the badge. */}
              {kpi.change.significant
                ? "vs "
                : `${formatPoints(kpi.change.delta)} pts vs `}
              {previousDate ? formatShortDate(previousDate) : "last test"}
            </span>
          </>
        ) : (
          <Badge variant="outline">
            {previousDate ? "Too few runs to compare" : "No earlier test"}
          </Badge>
        )}
      </CardContent>
      <CardFooter>
        <CardDescription className="text-xs">{kpi.description}</CardDescription>
      </CardFooter>
    </Card>
  )
}
