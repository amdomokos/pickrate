import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound } from "next/navigation"

import { PageHeader } from "@/components/pickrate/page-header"
import { PageSkeleton } from "@/components/pickrate/page-skeleton"
import { SampleDataAlert } from "@/components/pickrate/sample-data-alert"
import { TrafficChannelCard } from "@/components/pickrate/traffic-channel-card"
import { TrafficWindowToggle } from "@/components/pickrate/traffic-window-toggle"
import { getTrafficData } from "@/lib/dashboard/load"
import { weakestProvenance } from "@/lib/dashboard/provenance"
import { parseTrafficWindow } from "@/lib/dashboard/traffic"
import { ACCOUNT_PRODUCT_IDS } from "@/lib/demo-config"
import { formatDate } from "@/lib/format"

export const metadata: Metadata = { title: "AI traffic" }

// Reads ?days=, so it streams in behind a skeleton (see the Overview page).
export default function TrafficPage(props: PageProps<"/[product]/traffic">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TrafficContent {...props} />
    </Suspense>
  )
}

async function TrafficContent({
  params,
  searchParams,
}: PageProps<"/[product]/traffic">) {
  const { product } = await params
  if (!ACCOUNT_PRODUCT_IDS.includes(product)) notFound()
  const windowDays = parseTrafficWindow((await searchParams).days)
  const traffic = await getTrafficData(product, windowDays)
  const connected = traffic.channels.filter((c) => c.status === "connected").length

  return (
    <>
      <PageHeader
        title="AI traffic"
        description={`Last ${traffic.windowDays} days${
          traffic.endDate ? ` to ${formatDate(traffic.endDate)}` : ""
        } · ${connected} of ${traffic.channels.length} channels connected`}
      >
        <TrafficWindowToggle productId={product} windowDays={traffic.windowDays} />
      </PageHeader>
      <SampleDataAlert provenance={weakestProvenance(traffic.channels)}>
        Illustrative traffic for a fictional company, Example Auth Co. Not real
        logs.
      </SampleDataAlert>
      <p className="text-sm text-muted-foreground">
        These are counts, not rates, so changes show no range. Which visits come
        from agents is estimated from user agents and request patterns.
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        {traffic.channels.map((channel) => (
          <TrafficChannelCard
            key={channel.channel}
            data={channel}
            windowDays={traffic.windowDays}
          />
        ))}
      </div>
    </>
  )
}
