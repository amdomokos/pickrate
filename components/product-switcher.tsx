"use client"

import { useParams, usePathname, useRouter } from "next/navigation"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { pagePathOf, productIdOf, productPath } from "@/lib/nav"

/**
 * The account's own products. With one product it is just the name; with
 * more, picking one keeps you on the same page for that product.
 */
export function ProductSwitcher({
  products,
}: {
  products: Array<{ id: string; name: string }>
}) {
  const productId = productIdOf(useParams())
  const pathname = usePathname()
  const router = useRouter()
  const current = products.find((p) => p.id === productId)

  if (products.length <= 1) {
    return <span className="truncate text-sm font-medium">{current?.name ?? productId}</span>
  }

  const items = products.map((p) => ({ value: p.id, label: p.name }))
  return (
    <Select
      items={items}
      value={productId}
      onValueChange={(next) => {
        router.push(productPath(next as string, pagePathOf(pathname, productId) ?? ""))
      }}
    >
      <SelectTrigger aria-label="Product" size="sm" className="min-w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start">
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
