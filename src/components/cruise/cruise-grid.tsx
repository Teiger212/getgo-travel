import { Users } from "lucide-react"
import { getTranslations } from "next-intl/server"
import { EmptyState } from "@/components/shared/empty-state"
import { FeaturedHeroCard } from "@/components/shared/featured-hero-card"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { RevealableGrid } from "@/components/shared/revealable-grid"
import { StaggerGridItem } from "@/components/shared/stagger-grid"
import { getBestForLabels } from "@/lib/best-for-labels"
import { CruiseFilters } from "./cruise-filters"

export interface CruiseCardData extends ProductCardData {
  /** Localized group size display, pulled from cruiseTranslation.groupSize. */
  groupSize?: string
  cabinCount?: number
}

interface CruiseGridProps {
  cruises: CruiseCardData[]
  totalCount: number
  filteredCount: number
  featuredItem?: ProductCardData | null
  lockedFilters?: string[]
  /**
   * Pulls the desktop filter row up as a raised card over the page banner.
   * Used by /cruises, where the header carries a full-bleed photograph.
   */
  floatingFilters?: boolean
}

/** Four across from `xl` up; steps down so cards never get cramped. */
const GRID_CLASS = "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7 xl:grid-cols-4"

export async function CruiseGrid({
  cruises,
  totalCount,
  filteredCount,
  featuredItem,
  lockedFilters,
  floatingFilters,
}: CruiseGridProps) {
  const ct = await getTranslations("cruises")
  const tc = await getTranslations("common")

  const bestForLabels = getBestForLabels(tc)

  return (
    <div className={floatingFilters ? "mt-8 lg:-mt-20" : "mt-8 lg:mt-10"}>
      {/* Filters run across the top so the grid keeps the full container width.
          One instance: the toolbar renders on desktop, the sheet on mobile. */}
      <CruiseFilters
        totalCount={totalCount}
        filteredCount={filteredCount}
        lockedFilters={lockedFilters}
        variant="toolbar"
        floatingToolbar={floatingFilters}
      />

      {featuredItem && (
        <div className="mt-8 lg:mt-10">
          <FeaturedHeroCard
            item={featuredItem}
            href="/cruises"
            editorPickLabel={tc("editorsPick")}
            viewLabel={tc("viewThisCruise")}
            fromLabel={tc("from")}
            perGuestLabel={tc("perGuest")}
          />
        </div>
      )}

      <div className="mt-8 lg:mt-10">
        {cruises.length === 0 ? (
          <EmptyState
            heading={ct("noResults")}
            body={tc("emptyStateBody")}
            clearLabel={tc("clearFilters")}
          />
        ) : (
          <RevealableGrid
            className={GRID_CLASS}
            cards={cruises.map((cruise, index) => (
              <StaggerGridItem key={cruise.slug}>
                <ProductCard
                  item={cruise}
                  href="/cruises"
                  fromLabel={tc("from")}
                  perGuestLabel={tc("perGuest")}
                  viewLabel={tc("view")}
                  bestForLabels={bestForLabels}
                  priority={index < 4}
                  meta={
                    <>
                      {cruise.groupSize && (
                        <span className="flex items-center gap-1">
                          <Users className="size-3.5" />
                          {cruise.groupSize}
                        </span>
                      )}
                      {cruise.cabinCount && (
                        <span className="flex items-center gap-1">
                          {ct("cabinsCount", { count: cruise.cabinCount })}
                        </span>
                      )}
                    </>
                  }
                />
              </StaggerGridItem>
            ))}
          />
        )}
      </div>
    </div>
  )
}
