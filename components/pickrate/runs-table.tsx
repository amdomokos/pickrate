"use client"

import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_equalsString,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react"
import { useMemo, useState } from "react"

import { PickedFilter } from "@/components/pickrate/picked-filter"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  countPicks,
  groupProducts,
  idsForPickedKey,
  type PickedKey,
} from "@/lib/dashboard/product-groups"
import type { RunRow } from "@/lib/dashboard/tests"
import { formatTime, formatUsd } from "@/lib/format"
import { failureTypeLabel, harnessLabels, modeLabels, productLabel } from "@/lib/labels"
import { cn } from "@/lib/utils"

const features = tableFeatures({
  columnFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { equalsString: filterFn_equalsString },
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
})

const helper = createColumnHelper<typeof features, RunRow>()

function outcome(value: boolean | null): string {
  return value === null ? "Not tested" : value ? "Yes" : "No"
}

const columns = helper.columns([
  helper.accessor("createdAt", {
    header: "Time (UTC)",
    sortFn: "alphanumeric",
    cell: (info) => <span className="tabular-nums">{formatTime(info.getValue())}</span>,
  }),
  helper.accessor("model", {
    header: "Model",
    filterFn: "equalsString",
    sortFn: "alphanumeric",
  }),
  helper.accessor("harness", {
    header: "Agent",
    enableSorting: false,
    cell: (info) => harnessLabels[info.getValue()],
  }),
  helper.accessor("mode", {
    header: "Run type",
    filterFn: "equalsString",
    enableSorting: false,
    cell: (info) => modeLabels[info.getValue()],
  }),
  helper.accessor("prompt", {
    header: "Prompt",
    enableSorting: false,
    // Long prompts are cut off; resting on one shows the full text.
    cell: (info) => (
      <Tooltip>
        <TooltipTrigger
          delay={500}
          className="block max-w-56 cursor-default truncate rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {info.getValue()}
        </TooltipTrigger>
        <TooltipContent className="max-w-sm text-sm leading-snug">
          {info.getValue()}
        </TooltipContent>
      </Tooltip>
    ),
  }),
  helper.accessor("picked", {
    header: "Picked",
    // Filter value: the picked-vendor ids to keep (one product or a group).
    filterFn: (row, _columnId, ids: string[]) => ids.includes(row.original.pickedVendorId),
    sortFn: "alphanumeric",
    cell: (info) => (
      <span className="flex items-center gap-1.5">
        {productLabel(info.row.original.pickedVendorId, info.getValue())}
        {info.row.original.pickedIsYou && <Badge>You</Badge>}
      </span>
    ),
  }),
  helper.accessor("setupOk", {
    header: "Set up",
    enableSorting: false,
    cell: (info) => outcome(info.getValue()),
  }),
  helper.accessor("working", {
    header: "Working",
    enableSorting: false,
    cell: (info) => outcome(info.getValue()),
  }),
  helper.accessor("failureType", {
    header: "Failure",
    enableSorting: false,
    cell: (info) => {
      const value = info.getValue()
      return value ? failureTypeLabel(value) : <span className="text-muted-foreground">–</span>
    },
  }),
  helper.accessor("costUsd", {
    header: "Cost",
    sortFn: "basic",
    cell: (info) => <span className="tabular-nums">{formatUsd(info.getValue())}</span>,
  }),
])

const PAGE_SIZE = 15

function FilterSelect({
  label,
  allLabel,
  options,
  value,
  onChange,
}: {
  label: string
  allLabel: string
  options: Array<{ label: string; value: string }>
  value: string | undefined
  onChange: (value: string | undefined) => void
}) {
  const items = [{ label: allLabel, value: null }, ...options]
  return (
    <Select
      items={items}
      value={value ?? null}
      onValueChange={(next) => onChange((next as string | null) ?? undefined)}
    >
      <SelectTrigger aria-label={label} size="sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start">
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value ?? "all"} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function distinct(rows: RunRow[], key: "model" | "mode"): string[] {
  return [...new Set(rows.map((r) => r[key]))].sort()
}

// Quick presets for the questions people ask most.
const quickPicks: Array<{ key: PickedKey | null; label: string }> = [
  { key: null, label: "All" },
  { key: "you", label: "You" },
  { key: "not_you", label: "Not you" },
  { key: "built_own", label: "Built their own" },
]

export function RunsTable({ data, youId }: { data: RunRow[]; youId: string }) {
  const [pickedKey, setPickedKey] = useState<PickedKey | null>(null)
  const groups = useMemo(() => {
    const counts = countPicks(data)
    if (!counts.some((c) => c.vendorId === youId)) {
      // Keep your product in the list even when no run picked it.
      const name = data.find((r) => r.pickedIsYou)?.picked ?? "Your product"
      counts.push({ vendorId: youId, name, count: 0 })
    }
    return groupProducts(counts, youId)
  }, [data, youId])

  const table = useTable({
    features,
    columns,
    data,
    initialState: {
      sorting: [{ id: "createdAt", desc: true }],
      pagination: { pageIndex: 0, pageSize: PAGE_SIZE },
    },
  })

  const selectPicked = (key: PickedKey | null) => {
    setPickedKey(key)
    table.getColumn("picked")?.setFilterValue(idsForPickedKey(key, groups, youId))
  }
  const quickValue = quickPicks.find((q) => q.key === pickedKey)

  const filterValue = (id: string) =>
    table.getColumn(id)?.getFilterValue() as string | undefined
  const setFilter = (id: string) => (value: string | undefined) =>
    table.getColumn(id)?.setFilterValue(value)

  const rows = table.getRowModel().rows
  const filteredCount = table.getFilteredRowModel().rows.length
  const { pageIndex } = table.state.pagination

  return (
    <div className="flex flex-col gap-4">
      <ToggleGroup
        aria-label="Quick filter by picked product"
        variant="outline"
        size="sm"
        spacing={0}
        value={quickValue ? [quickValue.label] : []}
        onValueChange={(values) => {
          const next = quickPicks.find((q) => q.label === values[0])
          if (next) selectPicked(next.key)
        }}
      >
        {quickPicks.map((q) => (
          <ToggleGroupItem key={q.label} value={q.label}>
            {q.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect
          label="Model"
          allLabel="All models"
          options={distinct(data, "model").map((m) => ({ label: m, value: m }))}
          value={filterValue("model")}
          onChange={setFilter("model")}
        />
        <FilterSelect
          label="Run type"
          allLabel="All run types"
          options={distinct(data, "mode").map((m) => ({
            label: modeLabels[m as RunRow["mode"]],
            value: m,
          }))}
          value={filterValue("mode")}
          onChange={setFilter("mode")}
        />
        <PickedFilter groups={groups} value={pickedKey} onChange={selectPicked} />
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          {filteredCount} of {data.length} runs
        </span>
      </div>

      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => {
                const sorted = header.column.getIsSorted()
                const SortIcon =
                  sorted === "asc" ? ArrowUpIcon : sorted === "desc" ? ArrowDownIcon : ArrowUpDownIcon
                return (
                  <TableHead
                    key={header.id}
                    aria-sort={
                      sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined
                    }
                  >
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-2"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        <table.FlexRender header={header} />
                        <SortIcon data-icon="inline-end" />
                      </Button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                )
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                No runs match these filters.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow
                key={row.id}
                className={cn(row.original.pickedIsYou && "bg-primary/5")}
              >
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id}>
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="flex items-center justify-end gap-2">
        <span className="text-xs text-muted-foreground tabular-nums">
          Page {table.getPageCount() === 0 ? 0 : pageIndex + 1} of {table.getPageCount()}
        </span>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
        >
          <ChevronLeftIcon />
          <span className="sr-only">Previous page</span>
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
        >
          <ChevronRightIcon />
          <span className="sr-only">Next page</span>
        </Button>
      </div>
    </div>
  )
}
