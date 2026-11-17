import { DateRangeSelect } from "@/components/date-range-select"
import { ModeToggle } from "@/components/mode-toggle"
import {
  ProductSwitcher,
  type ProductOption,
} from "@/components/product-switcher"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { specialVendorIds } from "@/lib/data/ids"
import { getDataSource } from "@/lib/data/source"
import {
  DEMO_CATEGORY,
  DEMO_VENDOR_ID,
  categoryLabels,
} from "@/lib/demo-config"

// Products the switcher offers: every vendor except built_own and other.
async function getProducts(category: string): Promise<ProductOption[]> {
  "use cache"
  const source = await getDataSource()
  const vendors = await source.getVendors(category)
  return vendors
    .filter((v) => !(specialVendorIds as readonly string[]).includes(v.id))
    .map((v) => ({ label: v.name, value: v.id }))
}

export async function SiteHeader() {
  const products = await getProducts(DEMO_CATEGORY)

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
      <SidebarTrigger />
      <Separator orientation="vertical" className="mx-1 my-4" />
      <ProductSwitcher products={products} defaultProductId={DEMO_VENDOR_ID} />
      <Badge variant="secondary" className="hidden sm:inline-flex">
        {categoryLabels[DEMO_CATEGORY] ?? DEMO_CATEGORY}
      </Badge>
      <div className="ml-auto flex items-center gap-2">
        <div className="hidden md:block">
          <DateRangeSelect />
        </div>
        <ModeToggle />
      </div>
    </header>
  )
}
