import tourBanner from "@public/images/tour-banner.webp"
import { ArrowRight } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { TourGrid } from "@/components/tour/tour-grid"
import { Link } from "@/i18n/navigation"
import { buildCanonicalUrl, buildPageMetadata } from "@/lib/i18n-metadata"
import { mapTourToCard } from "@/lib/sanity-mappers"
import { buildJsonLdGraph, generateCollectionPageJsonLd } from "@/lib/structured-data"
import { filterAndSortTours, TOUR_FILTER_KEYS } from "@/lib/tour-filter-helpers"
import { pickRandomFeaturedCard } from "@/lib/utils"
import { sanityFetch } from "@/sanity/lib/fetch"
import { FEATURED_TOURS_QUERY } from "@/sanity/lib/queries"
import type { SanityTour } from "@/sanity/types"
import { fetchAllTours } from "./actions"

export const revalidate = 14400 // 4 hours

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({
    path: "/tours",
    locale,
    titleKey: "toursMetaTitle",
    descriptionKey: "toursDescription",
  })
}

export default async function ToursPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ locale }, sp] = await Promise.all([params, searchParams])
  setRequestLocale(locale)

  const [t, nt, allTours, featuredTours] = await Promise.all([
    getTranslations("tours"),
    getTranslations("nav"),
    fetchAllTours(locale),
    sanityFetch<SanityTour[]>({
      query: FEATURED_TOURS_QUERY,
      params: { language: locale },
      tags: ["tour"],
    }),
  ])

  const hasActiveFilters = TOUR_FILTER_KEYS.some((key) => {
    const v = sp[key]
    return v !== undefined && v !== ""
  })

  const featuredPick = !hasActiveFilters ? pickRandomFeaturedCard(featuredTours) : null
  const featuredHero = featuredPick ? mapTourToCard(featuredPick as SanityTour) : null

  const cardsForGrid = featuredHero
    ? allTours.filter((c) => c.slug !== featuredHero.slug)
    : allTours
  const { filtered, totalCount, filteredCount } = filterAndSortTours(cardsForGrid, sp)

  const pageUrl = buildCanonicalUrl("/tours", locale)
  const collectionItems = allTours.map((tour) => ({
    name: tour.name,
    url: buildCanonicalUrl(`/tours/${tour.slug}`, locale),
  }))

  return (
    <ListingPageLayout
      title={t("pageTitle")}
      description={t("pageDescription")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("pageTitle") }]}
      locale={locale}
      banded
      eyebrow={t("headerEyebrow")}
      bannerImage={tourBanner}
      bannerImageAlt={t("bannerAlt")}
      bannerFooterSpace
      headerAction={
        <Link
          href="/guides"
          className="group inline-flex items-center gap-2 text-base font-medium text-primary underline-offset-4 hover:underline"
        >
          {t("learnMore")}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      }
    >
      <JsonLdScript
        data={buildJsonLdGraph(
          generateCollectionPageJsonLd({
            name: t("pageTitle"),
            description: t("pageDescription"),
            url: pageUrl,
            locale,
            items: collectionItems,
          }),
        )}
        scriptKey="graph"
      />
      <TourGrid
        tours={filtered}
        totalCount={totalCount}
        filteredCount={filteredCount}
        featuredItem={featuredHero}
        floatingFilters
      />
    </ListingPageLayout>
  )
}
