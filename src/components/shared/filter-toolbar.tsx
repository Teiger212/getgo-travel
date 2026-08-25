"use client"

import { Check, ChevronDown, X } from "lucide-react"
import type { FilterSection } from "@/components/shared/filter-sidebar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface FilterToolbarProps {
  sections: FilterSection[]
  /** Rendered on the right of the toolbar row — the shared sort <Select>. */
  sortControl: React.ReactNode
  resultsText: string
  clearAllLabel: string
  onClearAll: () => void
  hasActiveFilters: boolean
}

interface ActiveChip {
  sectionId: string
  value: string
  label: string
  onRemove: () => void
}

/**
 * Horizontal filter row for wide catalogue pages: one dropdown per section,
 * sort on the right, and the current selection spelled out as removable chips
 * underneath. Replaces the left sidebar so the grid gets the full container.
 */
export function FilterToolbar({
  sections,
  sortControl,
  resultsText,
  clearAllLabel,
  onClearAll,
  hasActiveFilters,
}: FilterToolbarProps) {
  const chips: ActiveChip[] = sections.flatMap((section) =>
    section.activeValues.map((value) => ({
      sectionId: section.id,
      value,
      label: section.options.find((o) => o.value === value)?.label ?? value,
      onRemove: () => section.onChange(value, false),
    })),
  )

  return (
    /* Sticks under the nav (64px once the contact strip collapses) so filters
       stay reachable deep into a long grid. The sticky element has to be this
       outer wrapper — its parent spans the whole grid, which is the travel room
       sticky positioning needs. */
    <div className="sticky top-16 z-20 -mx-4 hidden bg-background/95 px-4 backdrop-blur-[2px] lg:block">
      <div className="flex flex-wrap items-center gap-2 border-b border-border py-4">
        {sections.map((section) => {
          const count = section.activeValues.length
          return (
            <Popover key={section.id}>
              <PopoverTrigger asChild disabled={section.disabled}>
                <Button
                  variant="outline"
                  className={cn(
                    "h-11 rounded-full px-4 font-medium",
                    section.disabled && "pointer-events-none opacity-50",
                    count > 0 && "border-primary/40 bg-primary/5 text-primary",
                  )}
                >
                  {section.label}
                  {count > 0 && (
                    <Badge variant="secondary" className="ml-2">
                      {count}
                    </Badge>
                  )}
                  <ChevronDown className="ml-1.5 size-4 shrink-0 opacity-60" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-64 p-2">
                <div className="flex flex-col">
                  {section.options.map((option) => {
                    const checked = section.activeValues.includes(option.value)
                    return (
                      <label
                        key={option.value}
                        htmlFor={`${section.id}-${option.value}`}
                        className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-2.5 text-sm transition-colors hover:bg-muted"
                      >
                        <Checkbox
                          id={`${section.id}-${option.value}`}
                          checked={checked}
                          onCheckedChange={(next) => section.onChange(option.value, !!next)}
                        />
                        <span className="leading-none">{option.label}</span>
                        {checked && <Check className="ml-auto size-4 text-primary" />}
                      </label>
                    )
                  })}
                </div>
              </PopoverContent>
            </Popover>
          )
        })}

        <div className="ml-auto flex items-center gap-4">
          <p className="text-sm text-muted-foreground">{resultsText}</p>
          <div className="w-52">{sortControl}</div>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border py-3">
          {chips.map((chip) => (
            <button
              key={`${chip.sectionId}-${chip.value}`}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-muted/70"
            >
              {chip.label}
              <X className="size-3.5 opacity-60" />
            </button>
          ))}
          <button
            type="button"
            onClick={onClearAll}
            className="ml-1 text-sm font-medium text-primary transition-colors hover:text-primary/80"
          >
            {clearAllLabel}
          </button>
        </div>
      )}
    </div>
  )
}
