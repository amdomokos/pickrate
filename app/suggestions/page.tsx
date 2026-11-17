import type { Metadata } from "next"

import { PageHeader } from "@/components/pickrate/page-header"
import { PagePlaceholder } from "@/components/pickrate/page-placeholder"

export const metadata: Metadata = { title: "Suggestions" }

export default function SuggestionsPage() {
  return (
    <>
      <PageHeader
        title="Suggestions"
        description="Fixes that help agents use your product, ranked by expected lift."
      />
      <PagePlaceholder description="Suggested fixes and their evidence will show here." />
    </>
  )
}
