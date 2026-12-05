import Link from "next/link"

import { ProvenanceBadge } from "@/components/pickrate/provenance-badge"
import { RateWithRange } from "@/components/pickrate/rate-with-range"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { TestRoundRow } from "@/lib/dashboard/tests"
import type { ProvenanceKind } from "@/lib/data/types"
import { formatDate } from "@/lib/format"
import { productPath } from "@/lib/nav"

export function TestRoundsCard({
  rounds,
  shownDate,
  latestDate,
  productId,
  vendorName,
  provenance,
}: {
  rounds: TestRoundRow[]
  shownDate: string
  latestDate: string
  productId: string
  vendorName: string
  provenance: ProvenanceKind
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Test rounds</CardTitle>
        <CardDescription>
          Every weekly test, newest first. Rates are for {vendorName}. Pick a
          date to show that test.
        </CardDescription>
        <CardAction>
          <ProvenanceBadge provenance={provenance} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Runs</TableHead>
              <TableHead>Models</TableHead>
              <TableHead>Pick rate</TableHead>
              <TableHead>Success rate</TableHead>
              <TableHead>Build rate</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rounds.map((round) => (
              <TableRow key={round.date} aria-current={round.date === shownDate || undefined}>
                <TableCell className="font-medium">
                  <span className="flex items-center gap-2">
                    <Link
                      href={productPath(
                        productId,
                        "/tests",
                        round.date === latestDate ? null : round.date
                      )}
                      className="underline-offset-4 hover:underline"
                    >
                      {formatDate(round.date)}
                    </Link>
                    {round.date === shownDate && <Badge variant="secondary">Shown</Badge>}
                  </span>
                </TableCell>
                <TableCell className="text-right tabular-nums">{round.runs}</TableCell>
                <TableCell className="text-muted-foreground tabular-nums">
                  {round.models.length}
                </TableCell>
                <TableCell>
                  <RateWithRange rate={round.pick} />
                </TableCell>
                <TableCell>
                  <RateWithRange rate={round.success} nLabel="tested runs" />
                </TableCell>
                <TableCell>
                  <RateWithRange rate={round.build} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
