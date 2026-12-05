import type { Metadata } from "next"

import { PageHeader } from "@/components/pickrate/page-header"
import { PagePlaceholder } from "@/components/pickrate/page-placeholder"

export const metadata: Metadata = { title: "Matchups" }

export default function MatchupsPage() {
  return (
    <>
      <PageHeader
        title="Matchups"
        description="Compare your product with another one in the same category."
      />
      <PagePlaceholder description="Side-by-side stats and a checked summary will show here." />
    </>
  )
}
