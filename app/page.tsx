import { PageHeader } from "@/components/pickrate/page-header"
import { PagePlaceholder } from "@/components/pickrate/page-placeholder"

export default function OverviewPage() {
  return (
    <>
      <PageHeader
        title="Overview"
        description="How often AI agents pick your product and get it working."
      />
      <PagePlaceholder description="Pick rate, success rate, the leaderboard and the funnel will show here." />
    </>
  )
}
