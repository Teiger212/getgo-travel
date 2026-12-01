import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { Suspense } from "react"
import { DestinationsSection } from "@/components/home/destinations-section"
import { FavoriteExperiencesSection } from "@/components/home/favorite-experiences-section"
import { HeroSection } from "@/components/home/hero-section"
import { HomeCtaBand } from "@/components/home/home-cta-band"
import { HomeJsonLd } from "@/components/home/home-json-ld"
import { HowItWorksSection } from "@/components/home/how-it-works-section"
import { RecommendedByLocalsBand } from "@/components/home/recommended-by-locals-band"
import { TestimonialsBand } from "@/components/home/testimonials-band"
import { TravelGuidesSection } from "@/components/home/travel-guides-section"
import { TrustStripeBand } from "@/components/home/trust-stripe-band"
import { Skeleton } from "@/components/ui/skeleton"
import { BASE_URL, BRAND_NAME, toBcp47 } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"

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
  const title = t("homeMetaTitle", { brandName })
  const description = t("homeDescription", { brandName })
  const canonical = locale === "en" ? BASE_URL : `${BASE_URL}/${locale}`
  return {
    title: { absolute: title },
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

/**
 * Every band that reads Sanity sits behind its own Suspense boundary and does
 * its own fetch, so nothing below the fold can hold back the shell. The page
 * itself awaits only `params` — the hero and the document head flush on the
 * first chunk, and each band appends as its query resolves.
 *
 * The reads are `react.cache`-deduped in src/sanity/lib/fetch.ts, so the four
 * bands that all want siteSettings still make one request between them (the
 * header and footer share it too).
 *
 * Everything below the destinations grid also carries `.defer-render`
 * (content-visibility: auto), so the browser skips laying out and painting
 * those bands until the traveler scrolls near them. The markup is still in the
 * HTML — this defers the rendering work, not the content.
 */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  return (
    <main>
      <Suspense fallback={null}>
        <HomeJsonLd locale={locale} />
      </Suspense>

      <Suspense
        fallback={
          <section className="relative lg:flex lg:h-[calc(62svh/var(--page-zoom))] lg:min-h-[420px] lg:max-h-[640px] lg:items-center lg:bg-muted">
            <div className="mx-auto w-full max-w-7xl px-4 pt-5 pb-8 sm:px-6 sm:pt-8 lg:px-8 lg:py-0">
              <Skeleton className="h-8 w-72 max-w-full lg:h-12 lg:w-80" />
              <Skeleton className="mt-4 hidden h-6 w-96 max-w-full lg:block" />
              {/* Phone top: search field and the three category tiles. */}
              <div className="mt-4 space-y-4 lg:hidden">
                <Skeleton className="h-12 w-full rounded-full" />
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {["a", "b", "c"].map((key) => (
                    <Skeleton key={key} className="h-[76px] rounded-xl" />
                  ))}
                </div>
              </div>
            </div>
          </section>
        }
      >
        <HeroSection />
      </Suspense>

      {/* Phones (below lg) reorder the bands with flex `order`: rails, reviews,
          about and support, then the rest in their desktop order. Each band
          renders once; at lg the column is a plain block in source order. A
          wrapper whose band renders nothing hides itself (`empty:hidden`). */}
      <div className="relative z-10 flex flex-col gap-12 bg-background lg:block lg:space-y-12">
        <div className="order-3 empty:hidden">
          <Suspense fallback={<Skeleton className="h-28 w-full" />}>
            <TrustStripeBand locale={locale} />
          </Suspense>
        </div>

        <div className="order-1 empty:hidden">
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
        </div>

        <div className="defer-render order-5">
          <DestinationsSection />
        </div>

        <div className="order-6 empty:hidden">
          <Suspense fallback={<Skeleton className="mx-auto h-96 w-full max-w-7xl" />}>
            <div className="defer-render">
              <RecommendedByLocalsBand locale={locale} />
            </div>
          </Suspense>
        </div>

        <div className="defer-render order-7">
          <HowItWorksSection />
        </div>

        <div className="order-2 empty:hidden">
          <Suspense fallback={<Skeleton className="mx-auto h-96 w-full max-w-7xl" />}>
            <div className="defer-render">
              <TestimonialsBand />
            </div>
          </Suspense>
        </div>

        <div className="order-8 empty:hidden">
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
            <div className="defer-render">
              <TravelGuidesSection locale={locale} />
            </div>
          </Suspense>
        </div>

        <div className="order-4 empty:hidden">
          <Suspense fallback={<Skeleton className="h-96 w-full" />}>
            <div className="defer-render">
              <HomeCtaBand locale={locale} />
            </div>
          </Suspense>
        </div>
      </div>
    </main>
  )
}
