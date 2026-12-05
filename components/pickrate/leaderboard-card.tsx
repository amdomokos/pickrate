import { HammerIcon } from "lucide-react"

import { ProvenanceBadge } from "@/components/pickrate/provenance-badge"
import { RateWithRange } from "@/components/pickrate/rate-with-range"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { LeaderboardRow } from "@/lib/dashboard/overview"
import type { ProvenanceKind } from "@/lib/data/types"
import { productLabel } from "@/lib/labels"
import { cn } from "@/lib/utils"

/** Bar to the rate, with a thin line across the 95% range. */
function RangeBar({ row, scale }: { row: LeaderboardRow; scale: number }) {
  const pct = (v: number) => `${(v / scale) * 100}%`
  const { rate } = row
  return (
    <div className="relative h-2.5 w-full rounded-full bg-muted" aria-hidden>
      <div
        className={cn(
          "absolute inset-y-0 left-0 rounded-full",
          row.kind === "you" ? "bg-chart-1" : row.kind === "built_own" ? "bg-chart-2" : "bg-chart-4"
        )}
        style={{ width: pct(rate.rate) }}
      />
      {!rate.tooFew && (
        <div
          className="absolute top-1/2 h-3.5 -translate-y-1/2 border-x-2 border-foreground/50"
          style={{ left: pct(rate.low), width: pct(rate.high - rate.low) }}
        >
          <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-foreground/50" />
        </div>
      )}
    </div>
  )
}

export function LeaderboardCard({
  rows,
  runCount,
  provenance,
}: {
  rows: LeaderboardRow[]
  runCount: number
  provenance: ProvenanceKind
}) {
  const scale = Math.min(
    1,
    Math.ceil(Math.max(...rows.map((r) => r.rate.high), 0.1) * 10) / 10
  )
  const n = rows[0]?.rate.n ?? 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>Who agents picked</CardTitle>
        <CardDescription>
          Share of {n} runs where the agent could pick any tool (out of {runCount} in
          this test). Lines show the 95% range. Shows the top 4 competitors;
          the rest share one row.
        </CardDescription>
        <CardAction>
          <ProvenanceBadge provenance={provenance} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead className="w-28">Pick rate</TableHead>
              <TableHead className="w-2/5">
                <span className="sr-only">Pick rate bar</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.key}
                className={cn(row.kind === "built_own" && "bg-warning/10 hover:bg-warning/15")}
              >
                <TableCell>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn(row.kind === "you" && "font-medium")}>
                      {row.kind === "rest"
                        ? `${row.name} (${row.members})`
                        : productLabel(row.key, row.name)}
                    </span>
                    {row.kind === "you" && <Badge>You</Badge>}
                    {row.kind === "built_own" && (
                      <Badge variant="warning">
                        <HammerIcon data-icon="inline-start" />
                        No vendor
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <RateWithRange rate={row.rate} />
                </TableCell>
                <TableCell>
                  <RangeBar row={row} scale={scale} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
