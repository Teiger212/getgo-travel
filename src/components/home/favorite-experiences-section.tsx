import { ArrowRight } from "lucide-react"
import { getTranslations } from "next-intl/server"
import type { ReactNode } from "react"
import { ExperienceCarousel } from "@/components/home/experience-carousel"
import { ProductCard } from "@/components/shared/product-card"
import { SectionHeader } from "@/components/shared/section-header"
import { Link } from "@/i18n/navigation"
import { CRUISE_RAIL_SIZE, haLongLanHaCruises, hanoiRail, multiDayRail } from "@/lib/home-rails"
import { groupToursByMacroRegion } from "@/lib/macro-regions"
import { mapCruiseToCard, mapTourToCard } from "@/lib/sanity-mappers"
import { cn } from "@/lib/utils"
import { getCachedHomeFeaturedCruises, getCachedHomeFeaturedTours } from "@/sanity/lib/fetch"
import type { SanityCruise, SanityTour } from "@/sanity/types"

interface FavoriteExperiencesSectionProps {
  locale: string
}

interface ExperienceRow {
  key: string
  title: string
  href: "/tours" | "/cruises"
  viewAllLabel: string
  slides: Array<{ key: string; node: ReactNode }>
}

/**
 * Home product rails. The two layouts share what they can and render each rail
 * once — never both rail sets hidden by CSS, which would double the cards and
 * the hydration the carousel's windowing exists to avoid:
 *
 *   - phones (below `lg`): Hanoi, Ha Long & Lan Ha cruises, multi-day
 *   - `lg` and up: every cruise, then the north band, under the section title
 *   - both: the central and south bands
 *
 * Phone rail rules live in src/lib/home-rails.ts. A rail with no products is
 * not rendered, heading included.
 */
export async function FavoriteExperiencesSection({ locale }: FavoriteExperiencesSectionProps) {
  const [tours, cruises, tHome, tNav, tc] = await Promise.all([
    getCachedHomeFeaturedTours(locale),
    getCachedHomeFeaturedCruises(locale),
    getTranslations("home"),
    getTranslations("nav"),
    getTranslations("common"),
  ])

  const tourList = tours ?? []
  const cruiseList = cruises ?? []

  const cardLabels = {
    fromLabel: tc("from"),
    perGuestLabel: tc("perGuest"),
    viewLabel: tc("view"),
  }

  const tourRow = (key: string, title: string, items: SanityTour[]): ExperienceRow => ({
    key,
    title,
    href: "/tours",
    viewAllLabel: tHome("viewAllTours"),
    slides: items.map((tour) => ({
      key: tour._id,
      node: (
        <ProductCard
          item={mapTourToCard(tour, { imageWidth: 640, imageHeight: 400 })}
          href="/tours"
          {...cardLabels}
        />
      ),
    })),
  })

  const cruiseRow = (key: string, title: string, items: SanityCruise[]): ExperienceRow => ({
    key,
    title,
    href: "/cruises",
    viewAllLabel: tHome("viewAllCruises"),
    slides: items.map((cruise) => ({
      key: cruise._id,
      node: (
        <ProductCard
          item={mapCruiseToCard(cruise, { imageWidth: 640, imageHeight: 400 })}
          href="/cruises"
          {...cardLabels}
        />
      ),
    })),
  })

  const bands = groupToursByMacroRegion(tourList)
  const band = (id: "north" | "central" | "south") => bands.find((group) => group.region.id === id)
  const bandRow = (id: "north" | "central" | "south") => {
    const group = band(id)
    return group ? tourRow(group.region.id, tHome(group.region.i18nKey), group.tours) : null
  }

  const keep = (rows: Array<ExperienceRow | null>) =>
    rows.filter((row): row is ExperienceRow => row !== null && row.slides.length > 0)

  const phoneRows = keep([
    tourRow("hanoi", tHome("railHanoiTitle"), hanoiRail(tourList)),
    cruiseRow("ha-long-lan-ha", tHome("railHaLongLanHaTitle"), haLongLanHaCruises(cruiseList)),
    tourRow("multi-day", tHome("railMultiDayTitle"), multiDayRail(tourList)),
  ])
  // Cruises lead on desktop — flagship product, and they carry no
  // `tourType`/region band, so they get their own rail above the geography ones.
  const desktopRows = keep([
    cruiseRow("cruises", tNav("cruises"), cruiseList.slice(0, CRUISE_RAIL_SIZE)),
    bandRow("north"),
  ])
  const sharedRows = keep([bandRow("central"), bandRow("south")])

  const hasDesktop = desktopRows.length + sharedRows.length > 0
  const hasPhone = phoneRows.length + sharedRows.length > 0
  if (!hasDesktop && !hasPhone) return null

  const renderRow = (row: ExperienceRow, className?: string) => (
    <div key={row.key} className={className}>
      <div className="mb-4 flex items-end justify-between gap-4 lg:mb-6 lg:flex-wrap lg:gap-3">
        <h3 className="min-w-0 font-serif text-[22px] leading-tight font-semibold tracking-tight text-foreground sm:text-3xl lg:leading-[1.2]">
          {row.title}
        </h3>
        <Link
          href={row.href}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-primary hover:underline lg:min-h-0 lg:gap-2"
        >
          {row.viewAllLabel}
          <ArrowRight className="size-4" />
        </Link>
      </div>

      <ExperienceCarousel
        slides={row.slides}
        previousLabel={tHome("experiencesPrevious", { section: row.title })}
        nextLabel={tHome("experiencesNext", { section: row.title })}
      />
    </div>
  )

  return (
    <section className={cn(!hasPhone && "hidden lg:block", !hasDesktop && "lg:hidden")}>
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 sm:px-6 lg:block lg:space-y-14 lg:px-8">
        <SectionHeader
          title={tHome("favoriteExperiencesTitle")}
          centered
          className="hidden lg:block"
        />

        {phoneRows.map((row) => renderRow(row, "lg:hidden"))}
        {desktopRows.map((row) => renderRow(row, "hidden lg:block"))}
        {sharedRows.map((row) => renderRow(row))}
      </div>
    </section>
  )
}
