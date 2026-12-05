import { InfoIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import type { ProvenanceKind } from "@/lib/data/types"

/** Shown on any page whose numbers come from sample data. */
export function SampleDataAlert({
  provenance,
  children,
}: {
  provenance: ProvenanceKind
  children?: React.ReactNode
}) {
  if (provenance !== "sample") return null
  return (
    <Alert>
      <InfoIcon />
      <AlertTitle>Sample data</AlertTitle>
      <AlertDescription>
        {children ??
          "Illustrative numbers for a fictional company, Example Auth Co. These are not real test results."}
      </AlertDescription>
    </Alert>
  )
}
