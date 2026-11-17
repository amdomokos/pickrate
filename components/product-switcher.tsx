"use client"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export interface ProductOption {
  label: string
  value: string
}

export function ProductSwitcher({
  products,
  defaultProductId,
}: {
  products: ProductOption[]
  defaultProductId: string
}) {
  return (
    <Select items={products} defaultValue={defaultProductId}>
      <SelectTrigger aria-label="Product" className="min-w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start">
        <SelectGroup>
          {products.map((product) => (
            <SelectItem key={product.value} value={product.value}>
              {product.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
