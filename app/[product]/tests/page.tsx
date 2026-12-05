import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound } from "next/navigation"

import { EarlierTestNotice } from "@/components/pickrate/earlier-test-notice"
import { NoRunsYet } from "@/components/pickrate/no-runs-yet"
import { PageHeader } from "@/components/pickrate/page-header"
import { PageSkeleton } from "@/components/pickrate/page-skeleton"
import { ProvenanceBadge } from "@/components/pickrate/provenance-badge"
import { RunsTable } from "@/components/pickrate/runs-table"
import { SampleDataAlert } from "@/components/pickrate/sample-data-alert"
import { TestRoundsCard } from "@/components/pickrate/test-rounds-card"
import { WhatWeTestedCard } from "@/components/pickrate/what-we-tested-card"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getTestDates, getTestsData } from "@/lib/dashboard/load"
import { ACCOUNT_PRODUCT_IDS, DEMO_CATEGORY } from "@/lib/demo-config"
import { formatDate } from "@/lib/format"
import { parseTestParam, productPath } from "@/lib/nav"

export const metadata: Metadata = { title: "Tests" }

// Reads ?test=, so it streams in behind a skeleton (see the Overview page).
export default function TestsPage(props: PageProps<"/[product]/tests">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TestsContent {...props} />
    </Suspense>
  )
}

async function TestsContent({
  params,
  searchParams,
}: PageProps<"/[product]/tests">) {
  const { product } = await params
  if (!ACCOUNT_PRODUCT_IDS.includes(product)) notFound()
  const testDates = await getTestDates(DEMO_CATEGORY)
  const test = parseTestParam((await searchParams).test, testDates)
  const data = await getTestsData(product, DEMO_CATEGORY, test)
  const { overview } = data

  if (!overview || !data.shownDate || !data.latestDate) {
    return (
      <>
        <PageHeader title="Tests" />
        <NoRunsYet />
      </>
    )
  }

  const isLatest = data.shownDate === data.latestDate

  return (
    <>
      <PageHeader
        title="Tests"
        description="The prompts, models and runs behind every number."
      >
        {!isLatest && <EarlierTestNotice latestHref={productPath(product, "/tests")} />}
      </PageHeader>
      <SampleDataAlert provenance={data.provenance} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <TestRoundsCard
            rounds={data.rounds}
            shownDate={data.shownDate}
            latestDate={data.latestDate}
            productId={product}
            vendorName={overview.vendor.name}
            provenance={data.provenance}
          />
        </div>
        <WhatWeTestedCard
          tested={overview.whatWeTested}
          shownDate={data.shownDate}
          isLatest={isLatest}
          testsHref={productPath(product, "/tests", test)}
          vendorName={overview.vendor.name}
          provenance={overview.provenance}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Runs in this test</CardTitle>
          <CardDescription>
            All {data.shownRuns.length} runs from {formatDate(data.shownDate)}. Memory-only
            runs are not set up or tested. Runs where agents picked you are tinted.
          </CardDescription>
          <CardAction>
            <ProvenanceBadge provenance={overview.provenance} />
          </CardAction>
        </CardHeader>
        <CardContent>
          {/* key resets filters and paging when the test changes */}
          <RunsTable key={data.shownDate} data={data.shownRuns} youId={data.vendorId} />
        </CardContent>
      </Card>
    </>
  )
}
