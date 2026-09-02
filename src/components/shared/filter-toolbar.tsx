"use client"

import { Check, ChevronDown, X } from "lucide-react"
import { Fragment } from "react"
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
  /**
   * Renders the row as a raised white card instead of a flush bar — used when
   * the toolbar is pulled up over a photographic page banner.
   */
  floating?: boolean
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
  floating,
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
    <div
      className={cn(
        "hidden lg:block",
        floating
          ? // `relative z-10` keeps the card above the banner's absolutely
            // positioned bottom fade, which would otherwise paint over it.
            // Narrower than the grid it sits over — a centred island, not a full-width bar.
            "relative z-10 mx-auto w-3/4 min-w-fit rounded-2xl border border-border/60 bg-background px-5 shadow-[0_1px_2px_rgba(19,78,74,0.08),0_8px_16px_-8px_rgba(19,78,74,0.20),0_24px_50px_-20px_rgba(19,78,74,0.45)]"
          : "sticky top-16 z-20 -mx-4 bg-background/95 px-4 backdrop-blur-[2px]",
      )}
    >
      <div
        className={cn(
          "flex flex-wrap items-center py-4",
          floating ? "justify-center gap-4" : "gap-2 border-b border-border",
          floating && hasActiveFilters && "border-b border-border",
        )}
      >
        {sections.map((section) => {
          const count = section.activeValues.length
          const Icon = section.icon
          return (
            <Fragment key={section.id}>
              <Popover>
                <PopoverTrigger asChild disabled={section.disabled}>
                  <Button
                    variant="outline"
                    className={cn(
                      "rounded-full font-medium",
                      floating
                        ? "h-12 min-w-36 flex-1 justify-start gap-2.5 border-border/70 px-4 text-[15px]"
                        : "h-11 px-4",
                      section.disabled && "pointer-events-none opacity-50",
                      count > 0 && "border-primary/40 bg-primary/5 text-primary",
                    )}
                  >
                    {floating && Icon && <Icon className="size-4 shrink-0 text-muted-foreground" />}
                    {section.label}
                    {count > 0 && (
                      <Badge variant="secondary" className="ml-2">
                        {count}
                      </Badge>
                    )}
                    <ChevronDown
                      className={cn("size-4 shrink-0 opacity-60", floating ? "ml-auto" : "ml-1.5")}
                    />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-72 p-2">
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
            </Fragment>
          )
        })}

        {floating ? (
          <>
            <div aria-hidden className="mx-1 h-8 w-px shrink-0 bg-border" />
            <div className="shrink-0 [&_[data-slot=select-trigger]]:h-12 [&_[data-slot=select-trigger]]:w-auto [&_[data-slot=select-trigger]]:min-w-48 [&_[data-slot=select-trigger]]:rounded-full [&_[data-slot=select-trigger]]:border-border/70 [&_[data-slot=select-trigger]]:px-4 [&_[data-slot=select-trigger]]:text-[15px] [&_[data-slot=select-trigger]]:font-medium [&_[data-slot=select-trigger]]:shadow-none">
              {sortControl}
            </div>
          </>
        ) : (
          <div className="ml-auto flex items-center gap-4">
            <p className="text-sm text-muted-foreground">{resultsText}</p>
            <div className="w-52">{sortControl}</div>
          </div>
        )}
      </div>

      {hasActiveFilters && (
        <div
          className={cn(
            "flex flex-wrap items-center gap-2 py-3",
            floating ? "justify-center" : "border-b border-border",
          )}
        >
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
