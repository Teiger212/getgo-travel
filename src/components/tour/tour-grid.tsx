import { getTranslations } from "next-intl/server"
import { EmptyState } from "@/components/shared/empty-state"
import { FeaturedHeroCard } from "@/components/shared/featured-hero-card"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { RevealableGrid } from "@/components/shared/revealable-grid"
import { StaggerGridItem } from "@/components/shared/stagger-grid"
import { getBestForLabels } from "@/lib/best-for-labels"
import { TourFilters } from "./tour-filters"

export interface TourCardData extends ProductCardData {
  durationDays: number
  regions?: string[]
  highlights?: string[]
}

interface TourGridProps {
  tours: TourCardData[]
  totalCount: number
  filteredCount: number
  featuredItem?: ProductCardData | null
  lockedFilters?: string[]
  /**
   * Pulls the desktop filter row up as a raised card over the page banner.
   * Used by /tours, where the header carries a full-bleed photograph.
   */
  floatingFilters?: boolean
}

/** Four across from `xl` up; steps down so cards never get cramped. */
const GRID_CLASS = "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7 xl:grid-cols-4"

export async function TourGrid({
  tours,
  totalCount,
  filteredCount,
  featuredItem,
  lockedFilters,
  floatingFilters,
}: TourGridProps) {
  const t = await getTranslations("tours")
  const tc = await getTranslations("common")

  const bestForLabels = getBestForLabels(tc)

  return (
    <div className={floatingFilters ? "mt-8 lg:-mt-20" : "mt-8 lg:mt-10"}>
      {/* Filters run across the top so the grid keeps the full container width.
          One instance: the toolbar renders on desktop, the sheet on mobile. */}
      <TourFilters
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
            href="/tours"
            editorPickLabel={tc("editorsPick")}
            viewLabel={tc("viewThisTour")}
            fromLabel={tc("from")}
            perGuestLabel={tc("perGuest")}
          />
        </div>
      )}

      <div className="mt-8 lg:mt-10">
        {tours.length === 0 ? (
          <EmptyState
            heading={t("noResults")}
            body={tc("emptyStateBody")}
            clearLabel={tc("clearFilters")}
          />
        ) : (
          <RevealableGrid
            className={GRID_CLASS}
            cards={tours.map((tour, index) => (
              <StaggerGridItem key={tour.slug}>
                <ProductCard
                  item={{
                    ...tour,
                    regionId: tour.regionId ?? tour.regions?.[0],
                  }}
                  href="/tours"
                  fromLabel={tc("from")}
                  perGuestLabel={tc("perGuest")}
                  viewLabel={tc("view")}
                  bestForLabels={bestForLabels}
                  priority={index < 4}
                />
              </StaggerGridItem>
            ))}
          />
        )}
      </div>
    </div>
  )
}
