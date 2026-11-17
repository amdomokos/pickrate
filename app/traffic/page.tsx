import type { Metadata } from "next"

import { PageHeader } from "@/components/pickrate/page-header"
import { PagePlaceholder } from "@/components/pickrate/page-placeholder"

export const metadata: Metadata = { title: "AI traffic" }

export default function TrafficPage() {
  return (
    <>
      <PageHeader
        title="AI traffic"
        description="Visits to your docs and site from AI agents."
      />
      <PagePlaceholder description="AI traffic by source will show here." />
    </>
  )
}
