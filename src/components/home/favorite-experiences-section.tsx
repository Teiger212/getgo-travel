import { ArrowRight } from "lucide-react"
import { getTranslations } from "next-intl/server"
import type { ReactNode } from "react"
import { ExperienceCarousel } from "@/components/home/experience-carousel"
import { ProductCard } from "@/components/shared/product-card"
import { SectionHeader } from "@/components/shared/section-header"
import { Link } from "@/i18n/navigation"
import { groupToursByMacroRegion } from "@/lib/macro-regions"
import { mapCruiseToCard, mapTourToCard } from "@/lib/sanity-mappers"
import { sanityFetch } from "@/sanity/lib/fetch"
import { HOME_FEATURED_CRUISES_QUERY, HOME_FEATURED_TOURS_QUERY } from "@/sanity/lib/queries"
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

export async function FavoriteExperiencesSection({ locale }: FavoriteExperiencesSectionProps) {
  const [tours, cruises, tHome, tNav, tc] = await Promise.all([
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
    getTranslations("common"),
  ])

  const cruiseList = cruises ?? []
  const regionGroups = groupToursByMacroRegion(tours ?? []);
  console.log("regionGroups", regionGroups)
  if (cruiseList.length === 0 && regionGroups.length === 0) return null

  const cardLabels = {
    fromLabel: tc("from"),
    perGuestLabel: tc("perGuest"),
    viewLabel: tc("view"),
  }

  const rows: ExperienceRow[] = []

  // Cruises lead — flagship product, and they carry no `tourType`/region band,
  // so they get their own rail above the geography ones.
  if (cruiseList.length > 0) {
    rows.push({
      key: "cruises",
      title: tNav("cruises"),
      href: "/cruises",
      viewAllLabel: tHome("viewAllCruises"),
      slides: cruiseList.map((cruise) => ({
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
  }

  for (const { region, tours: groupTours } of regionGroups) {
    rows.push({
      key: region.id,
      title: tHome(region.i18nKey),
      href: "/tours",
      viewAllLabel: tHome("viewAllTours"),
      slides: groupTours.map((tour) => ({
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
  }

  return (
    <section>
      <div className="mx-auto max-w-7xl space-y-14 px-4 sm:px-6 lg:px-8">
        <SectionHeader title={tHome("favoriteExperiencesTitle")} centered />

        {rows.map((row) => (
          <div key={row.key}>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <h3 className="font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {row.title}
              </h3>
              <Link
                href={row.href}
                className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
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
        ))}
      </div>
    </section>
  )
}
