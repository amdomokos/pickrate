import { ConnectSourceButton } from "@/components/pickrate/connect-source-button"
import { ConnectionBadge } from "@/components/pickrate/connection-badge"
import { CountChange } from "@/components/pickrate/count-change"
import { ProvenanceBadge } from "@/components/pickrate/provenance-badge"
import { TrafficChart } from "@/components/pickrate/traffic-chart"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import type { TrafficChannelData } from "@/lib/dashboard/traffic"
import { formatCount, formatDate } from "@/lib/format"
import {
  channelDescriptions,
  channelLabels,
  trafficMetricLabels,
} from "@/lib/labels"

export function TrafficChannelCard({
  data,
  windowDays,
}: {
  data: TrafficChannelData
  windowDays: number
}) {
  const [headline, ...others] = data.metrics
  const sourceLabel = data.sourceLabel ?? channelLabels[data.channel]

  return (
    <Card>
      <CardHeader>
        <CardTitle>{channelLabels[data.channel]}</CardTitle>
        <CardDescription>{channelDescriptions[data.channel]}</CardDescription>
        <CardAction className="flex flex-wrap justify-end gap-1.5">
          <ConnectionBadge status={data.status} />
          <ProvenanceBadge provenance={data.provenance} />
        </CardAction>
      </CardHeader>

      {data.status === "connected" && headline ? (
        <>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">
                {trafficMetricLabels[headline.metric]}, last {windowDays} days
              </span>
              <span className="font-heading text-3xl font-semibold tracking-tight tabular-nums">
                {formatCount(headline.current)}
              </span>
              <CountChange change={headline.change} windowDays={windowDays} />
              {headline.daysWithData < windowDays && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  Data for {headline.daysWithData} of {windowDays} days
                </span>
              )}
            </div>
            <TrafficChart
              series={data.series}
              metricLabel={trafficMetricLabels[headline.metric]}
            />
            {others.length > 0 && (
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {others.map((m) => (
                  <div key={m.metric} className="flex flex-col gap-0.5">
                    <dt className="text-xs text-muted-foreground">
                      {trafficMetricLabels[m.metric]}
                    </dt>
                    <dd className="font-medium tabular-nums">{formatCount(m.current)}</dd>
                    <dd>
                      <CountChange change={m.change} windowDays={windowDays} />
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </CardContent>
          <CardFooter className="text-xs text-muted-foreground">
            From {sourceLabel}
            {data.connectedAt && `, connected ${formatDate(data.connectedAt)}`}
          </CardFooter>
        </>
      ) : (
        <CardContent>
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Not connected</EmptyTitle>
              <EmptyDescription>
                Connect your {sourceLabel.toLowerCase()} to see{" "}
                {channelLabels[data.channel]} here.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <ConnectSourceButton sourceLabel={sourceLabel} />
            </EmptyContent>
          </Empty>
        </CardContent>
      )}
    </Card>
  )
}
