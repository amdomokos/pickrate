import { PickRateTrendChart } from "@/components/pickrate/pick-rate-trend-chart"
import { ProvenanceBadge } from "@/components/pickrate/provenance-badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { OverviewData } from "@/lib/dashboard/overview"
import type { ProvenanceKind } from "@/lib/data/types"

export function TrendCard({
  trend,
  shownDate,
  provenance,
}: {
  trend: OverviewData["trend"]
  shownDate: string
  provenance: ProvenanceKind
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pick rate over time</CardTitle>
        <CardDescription>
          One point per weekly test. The shaded band is the 95% range. Dashed
          lines mark models added to the tests. A solid line marks the test on
          screen when it is not the latest.
        </CardDescription>
        <CardAction>
          <ProvenanceBadge provenance={provenance} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <PickRateTrendChart
          points={trend.points}
          modelsAdded={trend.modelsAdded}
          shownDate={shownDate}
        />
      </CardContent>
    </Card>
  )
}
