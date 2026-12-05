import { FunnelChart } from "@/components/pickrate/funnel-chart"
import { ProvenanceBadge } from "@/components/pickrate/provenance-badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { OverviewData } from "@/lib/dashboard/overview"
import type { ProvenanceKind } from "@/lib/data/types"
import { formatPoints } from "@/lib/format"

export function FunnelCard({
  funnel,
  provenance,
}: {
  funnel: OverviewData["funnel"]
  provenance: ProvenanceKind
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Where you lose agents</CardTitle>
        <CardDescription>
          Share of {funnel.n} gateway searches in this test.
        </CardDescription>
        <CardAction>
          <ProvenanceBadge provenance={provenance} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <FunnelChart stages={funnel.stages} total={funnel.n} />
      </CardContent>
      <CardFooter className="flex-col items-start gap-1 text-xs">
        {funnel.biggestDrop && (
          <p>
            Biggest drop: {funnel.biggestDrop.from.toLowerCase()} →{" "}
            {funnel.biggestDrop.to.toLowerCase()} (
            <span className="tabular-nums">{formatPoints(-funnel.biggestDrop.drop)}</span> pts).
          </p>
        )}
        <p className="text-muted-foreground">
          Only runs with a gateway shortlist count here, because only they show
          whether the agent saw you. Found matches the Top-5 rate.
        </p>
      </CardFooter>
    </Card>
  )
}
