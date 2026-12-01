/**
 * RETIRED 2026-11-30 — kept for a possible return, not served.
 *
 * The `_` prefix makes this a private folder, so Next.js does not route it and
 * /explore returns 404. To bring the page back:
 * 1. Rename `_explore/` to `explore/`.
 * 2. Re-add its links: footer (`footer.tsx`), the phone tab bar
 *    (`mobile-tab-bar-client.tsx`, `mobile-shell.ts`), the phone home tile
 *    (`home-categories.tsx`), the sitemap (`sitemap.ts`), the analytics page
 *    type (`events.ts`) and the post-deploy smoke check.
 * 3. Re-add the `nav.explore` and `footer.destinations` translation keys.
 * The page's own translation keys (`explore.*`, `metadata.explore*`) were kept.
 */
import { Compass, Ship } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { RegionCarousel } from "@/components/explore/region-carousel-lazy"
import { VietnamMap } from "@/components/explore/vietnam-map"
import { HeroGuidedSelector } from "@/components/hero/hero-guided-selector"
import { CtaSection } from "@/components/shared/cta-section"
import { ListingPageLayout } from "@/components/shared/listing-page-layout"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { SectionHeader } from "@/components/shared/section-header"
import { Skeleton } from "@/components/ui/skeleton"
import { Link } from "@/i18n/navigation"
import { CRUISE_AREAS } from "@/lib/cruise-areas"
import { buildCanonicalUrl, buildPageMetadata } from "@/lib/i18n-metadata"
import { mapCruiseToCard, mapTourToCard } from "@/lib/sanity-mappers"
import { buildJsonLdGraph, generateCollectionPageJsonLd } from "@/lib/structured-data"
import { sanityFetch } from "@/sanity/lib/fetch"
import { FEATURED_CRUISES_QUERY, FEATURED_TOURS_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise, SanityTour } from "@/sanity/types"

export const revalidate = 14400 // 4 hours

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  return buildPageMetadata({
    path: "/explore",
    locale,
    titleKey: "exploreMetaTitle",
    descriptionKey: "exploreDescription",
  })
}

export default async function ExplorePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, nt, tc, ta, cruises, tours] = await Promise.all([
    getTranslations("explore"),
    getTranslations("nav"),
    getTranslations("common"),
    getTranslations("cruiseAreas"),
    sanityFetch<SanityCruise[]>({
      query: FEATURED_CRUISES_QUERY,
      params: { language: locale },
      tags: ["cruise"],
    }),
    sanityFetch<SanityTour[]>({
      query: FEATURED_TOURS_QUERY,
      params: { language: locale },
      tags: ["tour"],
    }),
  ])

  const handpickedCruises: ProductCardData[] = (cruises ?? []).map((c) =>
    mapCruiseToCard(c, { imageHeight: 450 }),
  )

  const handpickedTours: ProductCardData[] = (tours ?? []).map((tour) =>
    mapTourToCard(tour, { imageHeight: 450 }),
  )

  const pageUrl = buildCanonicalUrl("/explore", locale)

  return (
    <ListingPageLayout
      title={t("pageTitle")}
      description={t("pageDescription")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("pageTitle") }]}
      locale={locale}
    >
      <JsonLdScript
        data={buildJsonLdGraph(
          generateCollectionPageJsonLd({
            name: t("pageTitle"),
            description: t("pageDescription"),
            url: pageUrl,
            locale,
          }),
        )}
        scriptKey="graph"
      />
      <section className="mt-12">
        <div className="mt-8 hidden lg:block">
          <Suspense fallback={<Skeleton className="h-[600px] rounded-2xl" />}>
            <VietnamMap />
          </Suspense>
        </div>

        <div className="mt-8">
          <RegionCarousel />
        </div>
      </section>

      {(handpickedCruises.length > 0 || handpickedTours.length > 0) && (
        <section
          aria-label="Featured products"
          className="mt-16 rounded-2xl bg-warm-sand/20 px-6 py-12 sm:mt-20 sm:px-8 sm:py-16"
        >
          {handpickedCruises.length > 0 && (
            <section>
              <div className="flex items-end justify-between">
                <SectionHeader
                  title={t("handpickedCruises")}
                  label={t("cruisesLabel")}
                  icon={<Ship className="size-5" />}
                />
                <Link
                  href="/cruises"
                  className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:text-primary/80"
                >
                  {t("viewAll")}
                </Link>
              </div>
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                {handpickedCruises.map((cruise) => (
                  <ProductCard
                    key={cruise.slug}
                    item={cruise}
                    href="/cruises"
                    fromLabel={tc("from")}
                    perGuestLabel={tc("perGuest")}
                    viewLabel={tc("view")}
                  />
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                {CRUISE_AREAS.map((area) => (
                  <Link
                    key={area.slug}
                    href={`/cruises/area/${area.slug}`}
                    className="inline-flex items-center rounded-full border border-primary/20 bg-white px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/5"
                  >
                    {ta(`${area.i18nKey}.heading` as Parameters<typeof ta>[0])}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* 2-col at lg differentiates tours from cruises above. */}
          {handpickedTours.length > 0 && (
            <section className={handpickedCruises.length > 0 ? "mt-16 sm:mt-20" : ""}>
              <div className="flex items-end justify-between">
                <SectionHeader
                  title={t("handpickedTours")}
                  label={t("toursLabel")}
                  icon={<Compass className="size-5" />}
                />
                <Link
                  href="/tours"
                  className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:text-primary/80"
                >
                  {t("viewAll")}
                </Link>
              </div>
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:gap-8">
                {handpickedTours.map((tour) => (
                  <ProductCard
                    key={tour.slug}
                    item={tour}
                    href="/tours"
                    fromLabel={tc("from")}
                    perGuestLabel={tc("perGuest")}
                    viewLabel={tc("view")}
                  />
                ))}
              </div>
            </section>
          )}
        </section>
      )}

      <CtaSection
        title={t("ctaTitle")}
        subtitle={t("ctaDescription")}
        primaryLabel={t("ctaCruises")}
        primaryHref="/cruises"
        secondaryLabel={t("ctaTours")}
        secondaryHref="/tours"
        className="mt-24 rounded-2xl bg-primary/5 p-8 sm:p-12"
      />
    </ListingPageLayout>
  )
}
