import Link from "next/link"
import {
  ArrowRightIcon,
  CheckIcon,
  CircleDotIcon,
  FileTextIcon,
  XIcon,
} from "lucide-react"

import { ProvenanceBadge } from "@/components/pickrate/provenance-badge"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ExampleRun } from "@/lib/dashboard/load"
import type { TopIssue } from "@/lib/dashboard/overview"
import type { ProvenanceKind } from "@/lib/data/types"
import { formatDate, formatTime, formatUsd } from "@/lib/format"
import {
  failureTypeLabel,
  frameworkLabels,
  harnessLabels,
  modeLabels,
  pickSourceLabels,
  suggestionStatusLabels,
  suggestionTargetLabels,
} from "@/lib/labels"
import { cn } from "@/lib/utils"

type StepStatus = "ok" | "failed" | "info"

interface Step {
  title: string
  status: StepStatus
  detail: React.ReactNode
}

const statusIcons = { ok: CheckIcon, failed: XIcon, info: CircleDotIcon }

function yesNo(value: boolean | null): string {
  return value === null ? "Not tested" : value ? "Yes" : "No"
}

function buildSteps(example: ExampleRun, names: Record<string, string>): Step[] {
  const { run, prompt, vendorName, toolCalls } = example
  const steps: Step[] = [
    {
      title: `Prompt: “${prompt?.text ?? run.promptId}”`,
      status: "info",
      detail: `${run.model} in ${harnessLabels[run.harness]}, ${
        prompt ? frameworkLabels[prompt.framework] ?? prompt.framework : "unknown"
      } starter project.`,
    },
    run.mode === "forced"
      ? {
          title: `Told to use ${vendorName}`,
          status: "info",
          detail: "A forced run: the prompt named the product to use.",
        }
      : {
          title: `Chose ${vendorName}${
            run.pickSource ? ` (${pickSourceLabels[run.pickSource].toLowerCase()})` : ""
          }`,
          status: "info",
          detail: run.shortlist
            ? `Gateway shortlist: ${run.shortlist.map((id) => names[id] ?? id).join(", ")}.`
            : "No gateway shortlist in this run.",
        },
    ...toolCalls.map(
      (call): Step => ({
        title: `Called ${call.tool} on ${call.server}${call.ok ? "" : ", failed"}`,
        status: call.ok ? "ok" : "failed",
        detail: [
          `Arguments valid: ${call.argsValid ? "yes" : "no"}`,
          call.latencyMs !== undefined ? `${call.latencyMs} ms` : null,
          call.errorKind ? `Error: ${call.errorKind.replaceAll("_", " ")}` : null,
        ]
          .filter(Boolean)
          .join(" · "),
      })
    ),
    {
      title: run.setupOk ? "Setup passed" : "Setup failed",
      status: run.setupOk ? "ok" : "failed",
      detail: "Install, config and build checked by code.",
    },
    {
      title: `Not working: ${failureTypeLabel(run.failureType ?? "unknown")}`,
      status: "failed",
      detail: "The success check did not pass, so this run counts as not working.",
    },
  ]
  return steps
}

function RunSheet({ example, names }: { example: ExampleRun; names: Record<string, string> }) {
  const { run, prompt, toolCalls } = example
  const fields: Array<[string, React.ReactNode]> = [
    ["Run id", <code key="id" className="font-mono text-xs">{run.id}</code>],
    ["Time", `${formatDate(run.createdAt)}, ${formatTime(run.createdAt)} UTC`],
    ["Prompt", prompt?.text ?? run.promptId],
    ["Model", run.model],
    ["Agent", harnessLabels[run.harness]],
    ["Mode", modeLabels[run.mode]],
    ["Shortlist", run.shortlist?.map((id) => names[id] ?? id).join(", ") ?? "None"],
    ["Picked", names[run.pickedVendorId] ?? run.pickedVendorId],
    ["Pick source", run.pickSource ? pickSourceLabels[run.pickSource] : "None"],
    ["Set up", yesNo(run.setupOk)],
    ["Working", yesNo(run.working)],
    ["Failure", run.failureType ? failureTypeLabel(run.failureType) : "None"],
    ["Tokens", `${run.tokensIn.toLocaleString("en-US")} in, ${run.tokensOut.toLocaleString("en-US")} out`],
    ["Cost", formatUsd(run.costUsd)],
    ["Duration", `${Math.round(run.durationSec)} s`],
    ["Dataset", run.datasetVersion],
  ]

  return (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" size="sm" />}>
        <FileTextIcon data-icon="inline-start" />
        Full run
      </SheetTrigger>
      <SheetContent className="sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Full run</SheetTitle>
          <SheetDescription>
            Every field of the example run and each tool call it made.
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-6 overflow-y-auto px-4 pb-6">
          <div className="flex items-center gap-2">
            <ProvenanceBadge provenance={run.provenance} />
          </div>
          <Table>
            <TableBody>
              {fields.map(([label, value]) => (
                <TableRow key={label}>
                  <TableCell className="w-32 align-top text-muted-foreground">{label}</TableCell>
                  <TableCell className="whitespace-normal">{value}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex flex-col gap-2">
            <h3 className="font-heading text-sm font-medium">Tool calls</h3>
            {toolCalls.length === 0 ? (
              <p className="text-muted-foreground">No tool calls were logged.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8">#</TableHead>
                    <TableHead>Tool</TableHead>
                    <TableHead>Args valid</TableHead>
                    <TableHead>Result</TableHead>
                    <TableHead className="text-right">Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {toolCalls.map((call) => (
                    <TableRow key={call.seq}>
                      <TableCell className="tabular-nums">{call.seq + 1}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span>{call.tool}</span>
                          <span className="text-xs text-muted-foreground">{call.server}</span>
                        </div>
                      </TableCell>
                      <TableCell>{call.argsValid ? "Yes" : "No"}</TableCell>
                      <TableCell>
                        {call.ok ? "OK" : `Failed: ${call.errorKind?.replaceAll("_", " ") ?? "error"}`}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {call.latencyMs !== undefined ? `${call.latencyMs} ms` : "–"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

export function TopIssueCard({
  issue,
  example,
  vendorName,
  names,
  provenance,
  suggestionsHref,
}: {
  suggestionsHref: string
  issue: TopIssue | null
  example: ExampleRun | null
  vendorName: string
  names: Record<string, string>
  provenance: ProvenanceKind
}) {
  if (!issue) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Top issue</CardTitle>
          <CardDescription>
            No failed runs for {vendorName} in this test.
          </CardDescription>
          <CardAction>
            <ProvenanceBadge provenance={provenance} />
          </CardAction>
        </CardHeader>
      </Card>
    )
  }

  const steps = example ? buildSteps(example, names) : []
  const { suggestion } = issue

  return (
    <Card>
      <CardHeader>
        <CardDescription>
          Top issue · seen in{" "}
          <span className="tabular-nums">
            {issue.count} of {issue.testedRuns}
          </span>{" "}
          tested runs of {vendorName} in this test
        </CardDescription>
        <CardTitle className="text-lg">{failureTypeLabel(issue.failureType)}</CardTitle>
        <CardAction>
          <ProvenanceBadge provenance={provenance} />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {example && (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-heading text-sm font-medium">
                Evidence trail from an example run
              </h3>
              <RunSheet example={example} names={names} />
            </div>
            <Accordion>
              {steps.map((step, i) => {
                const Icon = statusIcons[step.status]
                return (
                  <AccordionItem key={i} value={`step-${i}`}>
                    <AccordionTrigger>
                      <span className="flex items-start gap-2">
                        <Icon
                          aria-hidden
                          className={cn(
                            "mt-0.5 size-4 shrink-0",
                            step.status === "failed" ? "text-warning" : "text-muted-foreground"
                          )}
                        />
                        <span className="font-normal">{step.title}</span>
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="pl-6 text-muted-foreground">
                      {step.detail}
                    </AccordionContent>
                  </AccordionItem>
                )
              })}
            </Accordion>
          </div>
        )}
        <Separator />
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-sm font-medium">Suggested fix</h3>
            {suggestion && (
              <>
                <Badge variant="secondary">
                  {suggestionTargetLabels[suggestion.target]}
                </Badge>
                <Badge variant="outline">{suggestionStatusLabels[suggestion.status]}</Badge>
                <ProvenanceBadge provenance={suggestion.provenance} />
              </>
            )}
          </div>
          {suggestion ? (
            <>
              <p className="text-xs break-all text-muted-foreground">{suggestion.targetRef}</p>
              <p>
                {suggestion.proposedText ?? "A fix is planned. The text is not drafted yet."}
              </p>
            </>
          ) : (
            <p className="text-muted-foreground">No fix is drafted for this issue yet.</p>
          )}
          <div>
            <Button
              variant="link"
              className="px-0"
              render={<Link href={suggestionsHref} />}
              nativeButton={false}
            >
              All suggestions
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
