import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { DestinationsSection } from "@/components/home/destinations-section"
import { HeroSection } from "@/components/home/hero-section"
import { HomeCta } from "@/components/home/home-cta"
import { TestimonialsSection } from "@/components/home/testimonials-section"
import { TrustStripe } from "@/components/home/trust-stripe"
import { WhyChooseSection } from "@/components/home/why-choose-section"
import { Skeleton } from "@/components/ui/skeleton"
import { BASE_URL, BRAND_EMAIL, BRAND_NAME, toBcp47 } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import {
  buildJsonLdGraph,
  generateOrganizationJsonLd,
  generateWebSiteJsonLd,
} from "@/lib/structured-data"
import { sanityFetch } from "@/sanity/lib/fetch"
import { FEATURED_EXTERNAL_REVIEWS_QUERY, SITE_SETTINGS_QUERY } from "@/sanity/lib/queries"
import type { SanityExternalReview, SanitySiteSettings } from "@/sanity/types"

export const revalidate = 14400 // 4 hours

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  const brandName = BRAND_NAME
  const title = t("homeTitle")
  const description = t("homeDescription", { brandName })
  const canonical = locale === "en" ? BASE_URL : `${BASE_URL}/${locale}`
  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages("/"),
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: brandName,
      locale: toBcp47(locale),
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [externalReviews, siteSettings] = await Promise.all([
    sanityFetch<SanityExternalReview[]>({
      query: FEATURED_EXTERNAL_REVIEWS_QUERY,
      tags: ["externalReview"],
    }),
    sanityFetch<SanitySiteSettings | null>({
      query: SITE_SETTINGS_QUERY,
      params: { language: locale },
      tags: ["siteSettings"],
    }),
  ])

  const reviews = externalReviews ?? []
  const usps = siteSettings?.usps ?? []
  const stats = siteSettings?.stats ?? []
  const brandName = BRAND_NAME

  return (
    <main>
      <JsonLdScript
        data={buildJsonLdGraph(
          generateOrganizationJsonLd({
            socialLinks:
              siteSettings?.socialLinks?.filter((l): l is typeof l & { url: string } => !!l.url) ??
              undefined,
            locale,
            ratingValue: siteSettings?.ratingValue,
            ratingCount: siteSettings?.ratingCount,
            bestRating: siteSettings?.bestRating,
            brandName,
            email: BRAND_EMAIL,
          }),
          generateWebSiteJsonLd(locale, brandName),
        )}
        scriptKey="graph"
      />

      <Suspense
        fallback={
          <section className="relative flex h-[62svh] min-h-[420px] max-h-[640px] items-center bg-muted">
            <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
              <Skeleton className="h-12 w-80 max-w-full" />
              <Skeleton className="mt-4 h-6 w-96 max-w-full" />
            </div>
          </section>
        }
      >
        <HeroSection heroImage={siteSettings?.heroImage} lqip={siteSettings?.heroLqip} />
      </Suspense>
      <div className="relative z-10 space-y-12 bg-background py-12 sm:space-y-16 sm:py-16">
        <TrustStripe stats={stats} />
        <DestinationsSection />


        <WhyChooseSection usps={usps} stats={stats} brandName={brandName} />

        <TestimonialsSection reviews={reviews} />
        <HomeCta />
      </div>
    </main>
  )
}
