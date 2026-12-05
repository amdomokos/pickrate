"use client"

import { Suspense } from "react"
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatDate } from "@/lib/format"
import {
  pagePathOf,
  parseTestParam,
  productIdOf,
  productPath,
  testPickerPaths,
} from "@/lib/nav"

interface Props {
  testDates: string[] // newest first
}

function Picker({ testDates, test }: Props & { test: string | null }) {
  const productId = productIdOf(useParams())
  const pathname = usePathname()
  const router = useRouter()
  const page = pagePathOf(pathname, productId)
  if (page === null || !testPickerPaths.includes(page) || testDates.length === 0) {
    return null
  }

  const latest = testDates[0]
  const label = (date: string) =>
    date === latest ? `${formatDate(date)} (latest)` : formatDate(date)
  const items = testDates.map((date) => ({ value: date, label: label(date) }))

  return (
    <Select
      items={items}
      value={test ?? latest}
      onValueChange={(next) => {
        const date = next as string
        router.push(productPath(productId, page, date === latest ? null : date))
      }}
    >
      <SelectTrigger aria-label="Test round" size="sm">
        <SelectValue>{(value: string) => `Test: ${label(value)}`}</SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="end">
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

function PickerWithUrl(props: Props) {
  const test = parseTestParam(useSearchParams().get("test") ?? undefined, props.testDates)
  return <Picker {...props} test={test} />
}

/**
 * Header picker for which test round the Overview and Tests pages show.
 * The choice lives in the URL as ?test=YYYY-MM-DD; no param means latest.
 */
export function TestPicker(props: Props) {
  // Outer boundary: the product is unknown in the generic /[product] shell.
  return (
    <Suspense fallback={null}>
      <Suspense fallback={<Picker {...props} test={null} />}>
        <PickerWithUrl {...props} />
      </Suspense>
    </Suspense>
  )
}
