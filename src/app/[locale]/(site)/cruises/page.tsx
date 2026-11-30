import cruiseBanner from "@public/images/cruise-banner.webp"
import { ArrowRight } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { CruiseGrid } from "@/components/cruise/cruise-grid"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { Link } from "@/i18n/navigation"
import { CRUISE_FILTER_KEYS, filterAndSortCruises } from "@/lib/cruise-filter-helpers"
import { buildCanonicalUrl, buildPageMetadata } from "@/lib/i18n-metadata"
import { mapCruiseToCard } from "@/lib/sanity-mappers"
import { buildJsonLdGraph, generateCollectionPageJsonLd } from "@/lib/structured-data"
import { pickRandomFeaturedCard } from "@/lib/utils"
import { sanityFetch } from "@/sanity/lib/fetch"
import { CRUISES_QUERY, FEATURED_CRUISES_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise } from "@/sanity/types"

export const revalidate = 14400 // 4 hours

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({
    path: "/cruises",
    locale,
    titleKey: "cruisesMetaTitle",
    descriptionKey: "cruisesDescription",
  })
}

export default async function CruisesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ locale }, sp] = await Promise.all([params, searchParams])
  setRequestLocale(locale)

  const [t, nt, sanityCruises, featuredCruises] = await Promise.all([
    getTranslations("cruises"),
    getTranslations("nav"),
    sanityFetch<SanityCruise[]>({
      query: CRUISES_QUERY,
      params: { language: locale },
      tags: ["cruise"],
    }),
    sanityFetch<SanityCruise[]>({
      query: FEATURED_CRUISES_QUERY,
      params: { language: locale },
      tags: ["cruise"],
    }),
  ])

  const cruises = sanityCruises ?? []

  const cruiseCards = cruises.map((cruise) => {
    const c = cruise as SanityCruise
    return {
      ...mapCruiseToCard(c),
      groupSize: c.groupSize ?? undefined,
      cabinCount: c.cabinCount ?? undefined,
    }
  })

  const hasActiveFilters = CRUISE_FILTER_KEYS.some((key) => {
    const v = sp[key]
    return v !== undefined && v !== ""
  })

  const featuredPick = !hasActiveFilters ? pickRandomFeaturedCard(featuredCruises) : null
  const featuredHero = featuredPick ? mapCruiseToCard(featuredPick as SanityCruise) : null

  const cardsForGrid = featuredHero
    ? cruiseCards.filter((c) => c.slug !== featuredHero.slug)
    : cruiseCards
  const { filtered, totalCount, filteredCount } = filterAndSortCruises(cardsForGrid, sp)

  const pageUrl = buildCanonicalUrl("/cruises", locale)
  const collectionItems = cruises.map((c) => ({
    name: c.name,
    url: buildCanonicalUrl(`/cruises/${c.slug}`, locale),
  }))

  return (
    <ListingPageLayout
      title={t("pageTitle")}
      description={t("pageDescription")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("pageTitle") }]}
      locale={locale}
      banded
      eyebrow={t("headerEyebrow")}
      bannerImage={cruiseBanner}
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
      <CruiseGrid
        cruises={filtered}
        totalCount={totalCount}
        filteredCount={filteredCount}
        featuredItem={featuredHero}
        floatingFilters
      />
    </ListingPageLayout>
  )
}
