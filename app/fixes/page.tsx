import type { Metadata } from "next"

import { PageHeader } from "@/components/pickrate/page-header"
import { PagePlaceholder } from "@/components/pickrate/page-placeholder"

export const metadata: Metadata = { title: "Fixes" }

export default function FixesPage() {
  return (
    <>
      <PageHeader
        title="Fixes"
        description="Fixes you have shipped and whether they held up on retest."
      />
      <PagePlaceholder description="Shipped fixes and their retest results will show here." />
    </>
  )
}
