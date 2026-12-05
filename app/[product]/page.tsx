import { Suspense } from "react"
import { notFound } from "next/navigation"

import { ByModelCard } from "@/components/pickrate/by-model-card"
import { EarlierTestNotice } from "@/components/pickrate/earlier-test-notice"
import { FunnelCard } from "@/components/pickrate/funnel-card"
import { KpiCard } from "@/components/pickrate/kpi-card"
import { LeaderboardCard } from "@/components/pickrate/leaderboard-card"
import { NoRunsYet } from "@/components/pickrate/no-runs-yet"
import { PageHeader } from "@/components/pickrate/page-header"
import { PageSkeleton } from "@/components/pickrate/page-skeleton"
import { PickSourcesCard } from "@/components/pickrate/pick-sources-card"
import { SampleDataAlert } from "@/components/pickrate/sample-data-alert"
import { TopIssueCard } from "@/components/pickrate/top-issue-card"
import { TrafficSummaryCard } from "@/components/pickrate/traffic-summary-card"
import { TrendCard } from "@/components/pickrate/trend-card"
import { WhatWeTestedCard } from "@/components/pickrate/what-we-tested-card"
import { getOverviewData, getTestDates, getTrafficData } from "@/lib/dashboard/load"
import { ACCOUNT_PRODUCT_IDS, DEMO_CATEGORY } from "@/lib/demo-config"
import { formatDate } from "@/lib/format"
import { parseTestParam, productPath } from "@/lib/nav"

// The page reads the URL (?test=), so it streams in behind a skeleton. The
// boundary sits inside the page so it also covers client navigations.
export default function OverviewPage(props: PageProps<"/[product]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OverviewContent {...props} />
    </Suspense>
  )
}

async function OverviewContent({
  params,
  searchParams,
}: PageProps<"/[product]">) {
  const { product } = await params
  if (!ACCOUNT_PRODUCT_IDS.includes(product)) notFound()
  const testDates = await getTestDates(DEMO_CATEGORY)
  const test = parseTestParam((await searchParams).test, testDates)

  const [data, traffic] = await Promise.all([
    getOverviewData(product, DEMO_CATEGORY, test),
    getTrafficData(product),
  ])

  if (!data) {
    return (
      <>
        <PageHeader title="Overview" />
        <NoRunsYet />
      </>
    )
  }

  const { overview, example } = data
  const { provenance, whatWeTested } = overview
  const isLatest = overview.shownDate === overview.latestDate

  return (
    <>
      <PageHeader
        title={overview.vendor.name}
        description={`${isLatest ? "Last test" : "Test from"} ${formatDate(overview.shownDate)} · ${overview.runCount} runs · ${whatWeTested.promptsUsed} prompts · ${whatWeTested.models.length} models`}
      >
        {!isLatest && <EarlierTestNotice latestHref={productPath(product)} />}
      </PageHeader>
      <SampleDataAlert provenance={provenance} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {overview.kpis.map((kpi) => (
          <KpiCard
            key={kpi.metric}
            kpi={kpi}
            previousDate={overview.previousDate}
            provenance={provenance}
          />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TrendCard
          trend={overview.trend}
          shownDate={overview.shownDate}
          provenance={overview.trendProvenance}
        />
        <LeaderboardCard
          rows={overview.leaderboard}
          runCount={overview.runCount}
          provenance={provenance}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ByModelCard rows={overview.byModel} provenance={provenance} />
        <FunnelCard funnel={overview.funnel} provenance={provenance} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <TopIssueCard
            issue={overview.topIssue}
            example={example}
            vendorName={overview.vendor.name}
            names={overview.vendorNames}
            provenance={provenance}
            suggestionsHref={productPath(product, "/suggestions")}
          />
        </div>
        <PickSourcesCard
          pickSources={overview.pickSources}
          vendorName={overview.vendor.name}
          provenance={provenance}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TrafficSummaryCard traffic={traffic} trafficHref={productPath(product, "/traffic")} />
        <WhatWeTestedCard
          tested={whatWeTested}
          shownDate={overview.shownDate}
          isLatest={isLatest}
          testsHref={productPath(product, "/tests", test)}
          vendorName={overview.vendor.name}
          provenance={provenance}
        />
      </div>
    </>
  )
}
