import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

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
import type { WhatWeTested } from "@/lib/dashboard/overview"
import type { ProvenanceKind } from "@/lib/data/types"
import { formatDate, formatPct } from "@/lib/format"
import { frameworkLabels, harnessLabels } from "@/lib/labels"

export function WhatWeTestedCard({
  tested,
  shownDate,
  isLatest,
  testsHref,
  vendorName,
  provenance,
}: {
  tested: WhatWeTested
  shownDate: string
  isLatest: boolean
  testsHref: string
  vendorName: string
  provenance: ProvenanceKind
}) {
  const items: Array<[string, string]> = [
    ["Prompts", `${tested.promptsUsed} of ${tested.promptsTotal} in the prompt set`],
    [
      "Starter projects",
      tested.frameworks.map((f) => frameworkLabels[f] ?? f).join(", "),
    ],
    [`${tested.models.length} models`, tested.models.join(", ")],
    ["Agents", tested.harnesses.map((h) => harnessLabels[h]).join(", ")],
    [
      "Run types",
      `${tested.modes.agent} open tasks, ${tested.modes.memory} memory only, ${tested.modes.forced} told which to use`,
    ],
    ["Gateway search", `${tested.gatewayRuns} open tasks with a shortlist`],
    [
      `Works every time (pass^${tested.passK.k})`,
      tested.passK.value === null
        ? "Not enough repeat runs yet"
        : `${formatPct(tested.passK.value)} for ${vendorName}, across ${tested.passK.prompts} prompts`,
    ],
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>What we tested</CardTitle>
        <CardDescription>
          {isLatest ? "Latest test" : "Test"}, {formatDate(shownDate)}.
        </CardDescription>
        <CardAction>
          <ProvenanceBadge provenance={provenance} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <dl className="flex flex-col gap-3">
          {items.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
      <CardFooter className="flex-col items-start gap-2">
        <p className="text-xs text-muted-foreground">
          ± is the 95% range. A real change falls outside it.
        </p>
        <Button
          variant="link"
          className="px-0"
          render={<Link href={testsHref} />}
          nativeButton={false}
        >
          All test rounds
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      </CardFooter>
    </Card>
  )
}
