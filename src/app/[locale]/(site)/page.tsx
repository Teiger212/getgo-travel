import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { DestinationsSection } from "@/components/home/destinations-section"
import { FavoriteExperiencesSection } from "@/components/home/favorite-experiences-section"
import { HeroSection } from "@/components/home/hero-section"
import { HomeCta } from "@/components/home/home-cta"
import { HowItWorksSection } from "@/components/home/how-it-works-section"
import { RecommendedByLocalsSection } from "@/components/home/recommended-by-locals-section"
import { TestimonialsSection } from "@/components/home/testimonials-section"
import { TravelGuidesSection } from "@/components/home/travel-guides-section"
import { TrustStripe } from "@/components/home/trust-stripe"
import { Skeleton } from "@/components/ui/skeleton"
import { BASE_URL, BRAND_EMAIL, BRAND_NAME, toBcp47 } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"
import {
  buildJsonLdGraph,
  generateOrganizationJsonLd,
  generateWebSiteJsonLd,
} from "@/lib/structured-data"
import { isSanityConfigured } from "@/sanity/lib/client"
import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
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
  const teamImageUrl =
    isSanityConfigured && siteSettings?.aboutImage
      ? urlFor(siteSettings.aboutImage).width(960).height(720).auto("format").quality(80).url()
      : null
  const reviewsBackgroundUrl =
    isSanityConfigured && siteSettings?.reviewsBackgroundImage
      ? urlFor(siteSettings.reviewsBackgroundImage)
          .width(2000)
          .height(900)
          .auto("format")
          .quality(75)
          .url()
      : null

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
      <div className="relative z-10 space-y-12 bg-background">
        <TrustStripe stats={stats} />
        <DestinationsSection />

        <Suspense
          fallback={
            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <Skeleton className="mx-auto h-9 w-96 max-w-full" />
              <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {["a", "b", "c", "d"].map((key) => (
                  <Skeleton key={key} className="h-80 w-full" />
                ))}
              </div>
            </section>
          }
        >
          <FavoriteExperiencesSection locale={locale} />
        </Suspense>

        <RecommendedByLocalsSection
          usps={usps}
          imageUrl={teamImageUrl}
          imageLqip={siteSettings?.aboutLqip as string | undefined}
          imageAlt={siteSettings?.aboutImage?.alt}
        />

        <HowItWorksSection />

        <TestimonialsSection
          reviews={reviews}
          backgroundImageUrl={reviewsBackgroundUrl}
          backgroundLqip={siteSettings?.reviewsBackgroundLqip as string | undefined}
          backgroundAlt={siteSettings?.reviewsBackgroundImage?.alt}
        />
        <Suspense
          fallback={
            <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <Skeleton className="mx-auto h-9 w-96 max-w-full" />
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {["a", "b", "c", "d", "e", "f", "g", "h", "i"].map((key) => (
                  <Skeleton key={key} className="h-64 w-full" />
                ))}
              </div>
            </section>
          }
        >
          <TravelGuidesSection locale={locale} />
        </Suspense>

        <HomeCta whatsappPhone={siteSettings?.contactPhone} />
      </div>
    </main>
  )
}
