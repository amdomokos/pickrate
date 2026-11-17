import type { Metadata } from "next"

import { PageHeader } from "@/components/pickrate/page-header"
import { PagePlaceholder } from "@/components/pickrate/page-placeholder"

export const metadata: Metadata = { title: "Tests" }

export default function TestsPage() {
  return (
    <>
      <PageHeader
        title="Tests"
        description="The prompts, models and runs behind every number."
      />
      <PagePlaceholder description="Test runs and what was tested will show here." />
    </>
  )
}
