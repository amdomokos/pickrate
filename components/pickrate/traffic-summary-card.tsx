import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { ConnectionBadge } from "@/components/pickrate/connection-badge"
import { CountChange } from "@/components/pickrate/count-change"
import { ProvenanceBadge } from "@/components/pickrate/provenance-badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
import { weakestProvenance } from "@/lib/dashboard/provenance"
import type { TrafficData } from "@/lib/dashboard/traffic"
import { formatCount, formatDate } from "@/lib/format"
import { channelLabels, trafficMetricLabels } from "@/lib/labels"

export function TrafficSummaryCard({
  traffic,
  trafficHref,
}: {
  traffic: TrafficData
  trafficHref: string
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>AI traffic</CardTitle>
        <CardDescription>
          Last {traffic.windowDays} days
          {traffic.endDate && ` to ${formatDate(traffic.endDate)}`}. Agent
          attribution is estimated.
        </CardDescription>
        <CardAction>
          <ProvenanceBadge provenance={weakestProvenance(traffic.channels)} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Table>
          <TableBody>
            {traffic.channels.map((channel) => {
              const headline = channel.metrics[0]
              return (
                <TableRow key={channel.channel}>
                  <TableCell className="align-top">
                    <div className="flex flex-col gap-1">
                      <span className="font-medium">{channelLabels[channel.channel]}</span>
                      {headline && (
                        <span className="text-xs text-muted-foreground">
                          {trafficMetricLabels[headline.metric]}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right align-top">
                    {headline ? (
                      <div className="flex flex-col items-end gap-1">
                        <span className="font-medium tabular-nums">
                          {formatCount(headline.current)}
                        </span>
                        <CountChange change={headline.change} windowDays={traffic.windowDays} />
                      </div>
                    ) : (
                      <ConnectionBadge status={channel.status} />
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </CardContent>
      <CardFooter>
        <Button
          variant="link"
          className="px-0"
          render={<Link href={trafficHref} />}
          nativeButton={false}
        >
          AI traffic by channel
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      </CardFooter>
    </Card>
  )
}
