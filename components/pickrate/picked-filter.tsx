"use client"

import { useState } from "react"
import { ChevronDownIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { PickedKey, ProductCount, ProductGroups } from "@/lib/dashboard/product-groups"
import { productLabel } from "@/lib/labels"

function Option({
  value,
  label,
  count,
  selected,
  onSelect,
  badge,
}: {
  value: PickedKey | null
  label: string
  count?: number
  selected: boolean
  onSelect: (key: PickedKey | null) => void
  badge?: React.ReactNode
}) {
  return (
    <CommandItem value={label} data-checked={selected} onSelect={() => onSelect(value)}>
      <span className="flex min-w-0 flex-1 items-center gap-1.5">
        <span className="truncate">{label}</span>
        {badge}
      </span>
      {count !== undefined && (
        <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
      )}
    </CommandItem>
  )
}

/** The label the trigger shows for a selection. */
export function pickedKeyLabel(key: PickedKey | null, groups: ProductGroups): string {
  if (key === null) return "Any product"
  if (key === "you") return groups.you?.name ?? "You"
  if (key === "not_you") return "Not you"
  if (key === "built_own") return "Built their own"
  if (key === "other") return "Other (unrecognized)"
  if (key === "rest") return `All other competitors (${groups.rest.length})`
  const id = key.slice("vendor:".length)
  return [...groups.top, ...groups.rest].find((p) => p.vendorId === id)?.name ?? id
}

/**
 * Picked-product filter: you pinned first, Built their own, the top 4
 * competitors, then the rest as one group and Other. Search appears once there
 * are more competitors than fit in the top 4, and finds each one by name.
 */
export function PickedFilter({
  groups,
  value,
  onChange,
}: {
  groups: ProductGroups
  value: PickedKey | null
  onChange: (key: PickedKey | null) => void
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const searchable = groups.rest.length > 0
  const restCount = groups.rest.reduce((sum, p) => sum + p.count, 0)

  const select = (key: PickedKey | null) => {
    onChange(key)
    setOpen(false)
    setSearch("")
  }
  const competitor = (p: ProductCount) => (
    <Option
      key={p.vendorId}
      value={`vendor:${p.vendorId}`}
      label={p.name}
      count={p.count}
      selected={value === `vendor:${p.vendorId}`}
      onSelect={select}
    />
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="outline" size="sm" aria-label="Picked product" />}>
        {pickedKeyLabel(value, groups)}
        <ChevronDownIcon data-icon="inline-end" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-0">
        <Command>
          {searchable && (
            <CommandInput
              placeholder="Search all products…"
              value={search}
              onValueChange={setSearch}
            />
          )}
          <CommandList>
            <CommandEmpty>No product found.</CommandEmpty>
            <CommandGroup>
              <Option value={null} label="Any product" selected={value === null} onSelect={select} />
            </CommandGroup>
            {groups.you && (
              <CommandGroup heading="You">
                <Option
                  value="you"
                  label={groups.you.name}
                  count={groups.you.count}
                  selected={value === "you"}
                  onSelect={select}
                  badge={<Badge>You</Badge>}
                />
              </CommandGroup>
            )}
            {groups.builtOwn && (
              <CommandGroup heading="No vendor">
                <Option
                  value="built_own"
                  label={groups.builtOwn.name}
                  count={groups.builtOwn.count}
                  selected={value === "built_own"}
                  onSelect={select}
                />
              </CommandGroup>
            )}
            {groups.top.length > 0 && (
              <CommandGroup heading="Top competitors">{groups.top.map(competitor)}</CommandGroup>
            )}
            {(searchable || groups.other) && (
              <>
                <CommandSeparator />
                <CommandGroup heading="More">
                  {searchable && (
                    <Option
                      value="rest"
                      label={`All other competitors (${groups.rest.length})`}
                      count={restCount}
                      selected={value === "rest"}
                      onSelect={select}
                    />
                  )}
                  {groups.other && (
                    <Option
                      value="other"
                      label={productLabel("other", groups.other.name)}
                      count={groups.other.count}
                      selected={value === "other"}
                      onSelect={select}
                    />
                  )}
                </CommandGroup>
              </>
            )}
            {searchable && search.trim() !== "" && (
              <CommandGroup heading="Other competitors">{groups.rest.map(competitor)}</CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
