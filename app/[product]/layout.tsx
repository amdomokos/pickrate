import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { getProductName, getTestDates } from "@/lib/dashboard/load"
import { ACCOUNT_PRODUCT_IDS, DEMO_CATEGORY } from "@/lib/demo-config"

// One prerendered dashboard per product the account owns.
export function generateStaticParams() {
  return ACCOUNT_PRODUCT_IDS.map((product) => ({ product }))
}

// The layout never awaits `params`: client components read the product with
// useParams(), and pages check it. That keeps navigations into the product
// instant. See the Next.js "Instant navigation" guide.
export default async function ProductLayout({ children }: LayoutProps<"/[product]">) {
  const [products, testDates] = await Promise.all([
    Promise.all(
      ACCOUNT_PRODUCT_IDS.map(async (id) => ({
        id,
        name: (await getProductName(id, DEMO_CATEGORY)) ?? id,
      }))
    ),
    getTestDates(DEMO_CATEGORY),
  ])

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <SiteHeader products={products} testDates={testDates} />
        <div className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
