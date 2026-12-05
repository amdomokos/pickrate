import { Suspense } from "react"

import { ModeToggle } from "@/components/mode-toggle"
import { ProductSwitcher } from "@/components/product-switcher"
import { TestPicker } from "@/components/test-picker"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { DEMO_CATEGORY, categoryLabels } from "@/lib/demo-config"

export function SiteHeader({
  products,
  testDates,
}: {
  products: Array<{ id: string; name: string }>
  testDates: string[]
}) {
  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
      <SidebarTrigger />
      <Separator orientation="vertical" className="mx-1 my-4" />
      {/* The product is unknown only in the generic /[product] shell, which 404s. */}
      <Suspense fallback={null}>
        <ProductSwitcher products={products} />
      </Suspense>
      <Badge variant="secondary" className="hidden sm:inline-flex">
        {categoryLabels[DEMO_CATEGORY] ?? DEMO_CATEGORY}
      </Badge>
      <div className="ml-auto flex items-center gap-2">
        <TestPicker testDates={testDates} />
        <ModeToggle />
      </div>
    </header>
  )
}
