import { ArrowRight } from "lucide-react"
import { getTranslations } from "next-intl/server"
import type { ReactNode } from "react"
import {
  type ExperienceTab,
  FavoriteExperiencesTabs,
} from "@/components/home/favorite-experiences-tabs"
import { ProductCard } from "@/components/shared/product-card"
import { SectionHeader } from "@/components/shared/section-header"
import { StaggerGrid, StaggerGridItem } from "@/components/shared/stagger-grid"
import { Link } from "@/i18n/navigation"
import { mapCruiseToCard, mapTourToCard } from "@/lib/sanity-mappers"
import { groupToursByType } from "@/lib/tour-types"
import { sanityFetch } from "@/sanity/lib/fetch"
import { HOME_FEATURED_CRUISES_QUERY, HOME_FEATURED_TOURS_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise, SanityTour } from "@/sanity/types"

interface FavoriteExperiencesSectionProps {
  locale: string
}

export async function FavoriteExperiencesSection({ locale }: FavoriteExperiencesSectionProps) {
  const [tours, cruises, tHome, tNav, tTypes, tc] = await Promise.all([
    sanityFetch<SanityTour[]>({
      query: HOME_FEATURED_TOURS_QUERY,
      params: { language: locale },
      tags: ["tour"],
    }),
    sanityFetch<SanityCruise[]>({
      query: HOME_FEATURED_CRUISES_QUERY,
      params: { language: locale },
      tags: ["cruise"],
    }),
    getTranslations("home"),
    getTranslations("nav"),
    getTranslations("tourTypes"),
    getTranslations("common"),
  ])

  const groups = groupToursByType(tours ?? [])
  const cruiseList = cruises ?? []
  if (groups.length === 0 && cruiseList.length === 0) return null

  const grid = (cards: ReactNode) => (
    <StaggerGrid className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{cards}</StaggerGrid>
  )

  const tabs: ExperienceTab[] = []

  // Cruises lead — they're the flagship product and have no `tourType`, so they
  // sit outside the tour buckets as one fixed tab.
  if (cruiseList.length > 0) {
    tabs.push({
      value: "cruises",
      label: tNav("cruises"),
      content: grid(
        cruiseList.map((cruise) => (
          <StaggerGridItem key={cruise._id}>
            <ProductCard
              item={mapCruiseToCard(cruise, { imageWidth: 640, imageHeight: 400 })}
              href="/cruises"
              fromLabel={tc("from")}
              perGuestLabel={tc("perGuest")}
            />
          </StaggerGridItem>
        )),
      ),
    })
  }

  for (const { type, tours: groupTours } of groups) {
    tabs.push({
      value: type.value,
      label: tTypes(type.i18nKey),
      content: grid(
        groupTours.map((tour) => (
          <StaggerGridItem key={tour._id}>
            <ProductCard
              item={mapTourToCard(tour, { imageWidth: 640, imageHeight: 400 })}
              href="/tours"
              fromLabel={tc("from")}
              perGuestLabel={tc("perGuest")}
            />
          </StaggerGridItem>
        )),
      ),
    })
  }

  return (
    <section>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader title={tHome("favoriteExperiencesTitle")} centered />

        <FavoriteExperiencesTabs tabs={tabs} />

        <div className="mt-10 text-center">
          <Link
            href="/tours"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
          >
            {tHome("viewAllTours")}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  )
}
