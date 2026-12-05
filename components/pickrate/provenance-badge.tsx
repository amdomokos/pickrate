import { badgeVariants } from "@/components/ui/badge"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { ProvenanceKind } from "@/lib/data/types"
import { provenanceLabels } from "@/lib/labels"

const variants = {
  sample: "outline",
  public: "secondary",
  measured: "default",
} as const

const defaultSources: Record<ProvenanceKind, string> = {
  sample:
    "Generated for this demo from a fixed seed. These are not real test results.",
  public: "From a public dataset. The source is linked on the page.",
  measured: "From Pickrate test runs.",
}

export function ProvenanceBadge({
  provenance,
  source,
}: {
  provenance: ProvenanceKind
  source?: string
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        className={badgeVariants({ variant: variants[provenance] })}
      >
        {provenanceLabels[provenance]}
      </TooltipTrigger>
      <TooltipContent>{source ?? defaultSources[provenance]}</TooltipContent>
    </Tooltip>
  )
}
