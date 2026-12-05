import { ProvenanceBadge } from "@/components/pickrate/provenance-badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress"
import type { OverviewData } from "@/lib/dashboard/overview"
import type { ProvenanceKind } from "@/lib/data/types"
import { pickSourceLabels } from "@/lib/labels"

export function PickSourcesCard({
  pickSources,
  vendorName,
  provenance,
}: {
  pickSources: OverviewData["pickSources"]
  vendorName: string
  provenance: ProvenanceKind
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Where picks came from</CardTitle>
        <CardDescription>
          How the agent found {vendorName}, across {pickSources.n} picks in this test.
        </CardDescription>
        <CardAction>
          <ProvenanceBadge provenance={provenance} />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {pickSources.rows.map((row) => (
          <Progress key={row.source} value={row.share * 100}>
            <ProgressLabel>
              {pickSourceLabels[row.source]}{" "}
              <span className="font-normal text-muted-foreground tabular-nums">
                ({row.count})
              </span>
            </ProgressLabel>
            <ProgressValue />
          </Progress>
        ))}
      </CardContent>
    </Card>
  )
}
