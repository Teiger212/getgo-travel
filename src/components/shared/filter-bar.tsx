"use client"

import { ArrowUpDown, SlidersHorizontal } from "lucide-react"
import { VisuallyHidden } from "radix-ui"
import type { FilterSection } from "@/components/shared/filter-sidebar"
import { FilterSidebar } from "@/components/shared/filter-sidebar"
import { FilterToolbar } from "@/components/shared/filter-toolbar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

export interface SortOptionConfig {
  value: string
  label: string
}

export interface FilterBarProps {
  sections: FilterSection[]
  sortOptions: SortOptionConfig[]
  sort: string
  onSortChange: (value: string) => void
  totalCount: number
  filteredCount: number
  resultsText: string
  sheetTitle: string
  filtersLabel: string
  clearAllLabel: string
  onClearAll: () => void
  activeCount: number
  hasActiveFilters: boolean
  /**
   * `sidebar` (default) stacks the filters in a left rail; `toolbar` lays them
   * out as a horizontal row above the grid so the cards get the full width.
   */
  variant?: "sidebar" | "toolbar"
  /** Toolbar-only: raised card styling for a toolbar overlapping a banner. */
  floatingToolbar?: boolean
  /** Prefix shown inside the sort trigger, e.g. "Sort by: Top rated". */
  sortPrefix?: string
}

export function FilterBar({
  sections,
  sortOptions,
  sort,
  onSortChange,
  filteredCount,
  resultsText,
  sheetTitle,
  filtersLabel,
  clearAllLabel,
  onClearAll,
  activeCount,
  hasActiveFilters,
  variant = "sidebar",
  floatingToolbar,
  sortPrefix,
}: FilterBarProps) {
  /**
   * `compact` is the phone row: no "Sort by:" prefix (the arrows icon carries
   * it) and a value that truncates, so the control shrinks to the space left
   * beside the Filters button instead of widening the page. In Vietnamese the
   * full label is ~300px — wider than the row on a 393px phone — and a page
   * wider than the screen stretches the fixed header and pushes the tab bar
   * off the bottom.
   */
  const renderSort = (compact = false) => (
    <Select value={sort} onValueChange={onSortChange}>
      <SelectTrigger
        aria-label={compact ? sortPrefix : undefined}
        className={cn(
          "min-h-11 w-full",
          // Radix drops `className` on the value, so it is styled from here.
          compact &&
            "min-w-0 *:data-[slot=select-value]:!block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:flex-1 *:data-[slot=select-value]:truncate *:data-[slot=select-value]:text-left",
        )}
      >
        <ArrowUpDown className="mr-2 size-4 shrink-0" />
        {sortPrefix && !compact && <span className="shrink-0">{sortPrefix}:</span>}
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" className="min-w-56">
        {sortOptions.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )

  return (
    <>
      {variant === "toolbar" ? (
        <FilterToolbar
          sections={sections}
          sortControl={renderSort()}
          resultsText={resultsText}
          clearAllLabel={clearAllLabel}
          onClearAll={onClearAll}
          hasActiveFilters={hasActiveFilters}
          floating={floatingToolbar}
        />
      ) : (
        <div className="hidden lg:block">
          <p className="mb-3 text-sm text-muted-foreground">{resultsText}</p>
          <div className="mb-4">{renderSort()}</div>
          <FilterSidebar
            sections={sections}
            clearAllLabel={clearAllLabel}
            onClearAll={onClearAll}
            hasActiveFilters={hasActiveFilters}
          />
        </div>
      )}

      <div className="sticky top-30 z-10 -mx-4 bg-background/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="flex gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="h-11 shrink-0 px-4">
                <SlidersHorizontal className="mr-2 size-4" />
                {filtersLabel}
                {activeCount > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {activeCount}
                  </Badge>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent
              side="bottom"
              className="!gap-0 !rounded-t-2xl !p-0"
              showCloseButton={false}
            >
              <VisuallyHidden.Root>
                <SheetTitle>{sheetTitle}</SheetTitle>
              </VisuallyHidden.Root>
              <div className="flex items-center justify-between px-6 py-4">
                <span className="text-lg font-semibold">{sheetTitle}</span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={onClearAll}
                    className="text-sm font-medium text-primary active:text-primary/70"
                  >
                    {clearAllLabel}
                  </button>
                )}
              </div>
              <div className="max-h-[calc(60svh/var(--page-zoom))] overflow-y-auto px-6 py-2">
                <FilterSidebar
                  sections={sections}
                  clearAllLabel={clearAllLabel}
                  onClearAll={onClearAll}
                  hasActiveFilters={false}
                />
              </div>
              <div className="px-6 py-4">
                <SheetClose asChild>
                  <Button className="h-12 w-full text-base font-semibold">{resultsText}</Button>
                </SheetClose>
              </div>
            </SheetContent>
          </Sheet>

          <div className="min-w-0 flex-1">{renderSort(true)}</div>
        </div>
      </div>
      <p className="my-3 text-sm text-muted-foreground lg:hidden">{resultsText}</p>
    </>
  )
}
