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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ByModelRow } from "@/lib/dashboard/overview"
import type { ProvenanceKind } from "@/lib/data/types"

export function ByModelCard({
  rows,
  provenance,
}: {
  rows: ByModelRow[]
  provenance: ProvenanceKind
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>By model</CardTitle>
        <CardDescription>This test. Success counts only tested runs.</CardDescription>
        <CardAction>
          <ProvenanceBadge provenance={provenance} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Model</TableHead>
              <TableHead className="text-right">Runs</TableHead>
              <TableHead>Pick rate</TableHead>
              <TableHead>Success rate</TableHead>
              <TableHead>Build rate</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.model}>
                <TableCell className="font-medium">{row.model}</TableCell>
                <TableCell className="text-right tabular-nums">{row.runs}</TableCell>
                <TableCell>
                  <RateWithRange rate={row.pick} />
                </TableCell>
                <TableCell>
                  <RateWithRange rate={row.success} nLabel="tested runs" />
                </TableCell>
                <TableCell>
                  <RateWithRange rate={row.build} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
