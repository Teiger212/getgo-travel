"use client"

import { Clock, MapPin, Users } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useCallback, useMemo } from "react"
import { FilterBar, type SortOptionConfig } from "@/components/shared/filter-bar"
import type { FilterSection } from "@/components/shared/filter-sidebar"
import { useFilterState } from "@/hooks/use-filter-state"
import { usePathname } from "@/i18n/navigation"
import { readAttributionState } from "@/lib/analytics/attribution"
import { trackFilterApplied } from "@/lib/analytics/events"
import { buildBestForFilterOptions } from "@/lib/best-for-labels"
import { TOUR_FILTER_KEYS } from "@/lib/tour-filter-helpers"

const REGIONS = [
  "halong",
  "hanoi",
  "sapa",
  "northeast",
  "ninhbinh",
  "hue",
  "hoian",
  "centralHighlands",
  "southCoast",
  "hochiminh",
  "mekong",
] as const

interface TourFiltersProps {
  totalCount: number
  filteredCount: number
  lockedFilters?: string[]
  variant?: "sidebar" | "toolbar"
  floatingToolbar?: boolean
}

export function TourFilters({
  totalCount,
  filteredCount,
  lockedFilters = [],
  variant = "sidebar",
  floatingToolbar,
}: TourFiltersProps) {
  const t = useTranslations("tours")
  const tl = useTranslations("listing")
  const tc = useTranslations("common")
  const locale = useLocale()
  const pathname = usePathname()

  const {
    sort,
    getParamValues,
    setParam,
    handleMultiChange,
    clearFilters,
    activeCount,
    hasActiveFilters,
  } = useFilterState({ filterKeys: [...TOUR_FILTER_KEYS] })

  const trackedHandleMultiChange = useCallback(
    (key: string, value: string, checked: boolean) => {
      trackFilterApplied({
        attribution: readAttributionState(),
        action: checked ? "add" : "remove",
        filterKey: key,
        filterValue: value,
        locale,
        page: "tours",
        pagePath: pathname,
      })
      handleMultiChange(key, value, checked)
    },
    [handleMultiChange, locale, pathname],
  )

  const trackedSetSort = useCallback(
    (v: string) => {
      trackFilterApplied({
        attribution: readAttributionState(),
        action: "set",
        filterKey: "sort",
        filterValue: v,
        locale,
        page: "tours",
        pagePath: pathname,
      })
      setParam("sort", v)
    },
    [setParam, locale, pathname],
  )

  // Booleans, not the array: the `lockedFilters = []` default is a new array
  // every render, which would recompute the sections every time.
  const regionLocked = lockedFilters.includes("region")
  const durationLocked = lockedFilters.includes("duration")

  const sections: FilterSection[] = useMemo(
    () => [
      {
        id: "region",
        label: t("regionFilter"),
        icon: MapPin,
        disabled: regionLocked,
        options: REGIONS.map((r) => ({ value: r, label: t(`region_${r}`) })),
        activeValues: getParamValues("region"),
        onChange: (value, checked) => trackedHandleMultiChange("region", value, checked),
      },
      {
        id: "duration",
        label: t("duration"),
        icon: Clock,
        disabled: durationLocked,
        options: [
          { value: "day", label: t("dayTours") },
          { value: "short", label: t("shortDuration") },
          { value: "medium", label: t("mediumDuration") },
          { value: "long", label: t("longDuration") },
        ],
        activeValues: getParamValues("duration"),
        onChange: (value, checked) => trackedHandleMultiChange("duration", value, checked),
      },
      {
        id: "bestFor",
        label: tc("bestFor") ?? "Best For",
        icon: Users,
        options: buildBestForFilterOptions(tc),
        activeValues: getParamValues("bestFor"),
        onChange: (value, checked) => trackedHandleMultiChange("bestFor", value, checked),
      },
    ],
    [t, tc, regionLocked, durationLocked, getParamValues, trackedHandleMultiChange],
  )

  const sortOptions: SortOptionConfig[] = useMemo(
    () => [
      { value: "rating", label: t("topRated") },
      { value: "price-asc", label: t("priceLowHigh") },
      { value: "price-desc", label: t("priceHighLow") },
      { value: "duration", label: t("sortDuration") },
      { value: "name", label: t("nameAZ") },
    ],
    [t],
  )

  const resultsText =
    filteredCount === totalCount
      ? t("toursCount", { count: totalCount })
      : t("toursFiltered", { filtered: filteredCount, total: totalCount })

  return (
    <FilterBar
      sections={sections}
      sortOptions={sortOptions}
      sort={sort}
      onSortChange={trackedSetSort}
      totalCount={totalCount}
      filteredCount={filteredCount}
      resultsText={resultsText}
      sheetTitle={t("filterTours")}
      filtersLabel={tl("filters")}
      clearAllLabel={tl("clearAll")}
      onClearAll={clearFilters}
      activeCount={activeCount}
      hasActiveFilters={hasActiveFilters}
      variant={variant}
      floatingToolbar={floatingToolbar}
      sortPrefix={floatingToolbar ? t("sortBy") : undefined}
    />
  )
}
