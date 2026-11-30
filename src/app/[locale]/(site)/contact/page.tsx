import { ArrowRight, Compass, Sparkles } from "lucide-react"
import type { Metadata } from "next"
import dynamic from "next/dynamic"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import { QuickContactStrip } from "@/components/contact/quick-contact-strip"
import { TrustRail } from "@/components/contact/trust-rail"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { Skeleton } from "@/components/ui/skeleton"
import { Link } from "@/i18n/navigation"
import { BASE_URL, BRAND_EMAIL, BRAND_NAME, toBcp47 } from "@/lib/constants"
import { buildCanonicalUrl, getAlternateLanguages } from "@/lib/i18n-metadata"
import {
  buildJsonLdGraph,
  generateContactPageJsonLd,
  generateOrganizationJsonLd,
} from "@/lib/structured-data"
import { sanityFetch } from "@/sanity/lib/fetch"
import { SITE_SETTINGS_QUERY } from "@/sanity/lib/queries"
import type { SanitySiteSettings } from "@/sanity/types"

// Code-split the form's zod + react-hook-form + resolver bundle into its own
// chunk so it does not get rolled into the route's main client chunk.
const TripEnquiryForm = dynamic(() =>
  import("@/components/contact/trip-enquiry-form").then((m) => ({ default: m.TripEnquiryForm })),
)

const DEFAULT_OFFICE_ADDRESS = "17D P. Hàng Da, Hàng Bông, Hoàn Kiếm, Hà Nội"
const DEFAULT_PHONE = "+84 862 522 029"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("metadata")
  const title = t("contactMetaTitle", { brandName: BRAND_NAME })
  const description = t("contactDescription", { brandName: BRAND_NAME })
  const canonical = buildCanonicalUrl("/contact", locale)
  return {
    title: { absolute: title },
    description,
    alternates: {
      languages: getAlternateLanguages("/contact"),
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: BRAND_NAME,
      locale: toBcp47(locale),
      type: "website",
      images: [
        {
          url: `${BASE_URL}/images/og-contact.jpg`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

function FormSkeleton() {
  return (
    <div className="space-y-5 px-5 py-6 sm:px-8">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-12 w-full" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
      <Skeleton className="h-12 w-full" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-[72px] w-full" />
        <Skeleton className="h-[72px] w-full" />
      </div>
      <Skeleton className="h-13 w-full" />
    </div>
  )
}

export const revalidate = 86400 // 24 hours — contact details come from Sanity, no request-time deps

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)

  const [t, nt, mt, settings] = await Promise.all([
    getTranslations("contact"),
    getTranslations("nav"),
    getTranslations("metadata"),
    sanityFetch<SanitySiteSettings | null>({
      query: SITE_SETTINGS_QUERY,
      params: { language: locale },
      tags: ["siteSettings"],
    }),
  ])

  const email = settings?.contactEmail || BRAND_EMAIL
  const phone = settings?.contactPhone || DEFAULT_PHONE
  const officeAddress = settings?.officeAddress || DEFAULT_OFFICE_ADDRESS
  const operatingHours = settings?.operatingHours || t("quick.hoursValue")
  const canonical = buildCanonicalUrl("/contact", locale)

  return (
    <main className="bg-secondary/60 pb-14">
      <JsonLdScript
        data={buildJsonLdGraph(
          generateOrganizationJsonLd({
            socialLinks:
              settings?.socialLinks?.filter((l): l is typeof l & { url: string } => !!l.url) ??
              undefined,
            locale,
            ratingValue: settings?.ratingValue,
            ratingCount: settings?.ratingCount,
            bestRating: settings?.bestRating,
            brandName: BRAND_NAME,
            email,
          }),
          generateContactPageJsonLd({
            url: canonical,
            name: mt("contactTitle"),
            description: mt("contactDescription", { brandName: BRAND_NAME }),
            locale,
          }),
        )}
        scriptKey="contact-graph"
      />

      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8 lg:pt-6">
        <Breadcrumbs
          items={[{ label: nt("home"), href: "/" }, { label: nt("contact") }]}
          locale={locale}
        />

        <FadeIn eager direction="up" className="mx-auto max-w-2xl pt-6 text-center lg:pt-8">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-primary-strong">
            <Sparkles className="size-3.5" aria-hidden />
            {t("eyebrow")}
          </p>
          <h1 className="mt-4 font-serif text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl">
            {t("pageTitle")}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
            {t("pageDescription")}
          </p>
        </FadeIn>

        {/* Deflection sits above the form on purpose: travelers still dreaming
            get sent to the catalogue instead of into the enquiry queue. */}
        <div className="mt-7 flex flex-col gap-4 rounded-2xl border border-border/60 bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-[11px] bg-warm-sand text-golden-hour"
            >
              <Compass className="size-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">{t("deflectionTitle")}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{t("deflectionBody")}</p>
            </div>
          </div>
          <Link
            href="/tours"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition-shadow hover:shadow-md motion-reduce:transition-none"
          >
            {t("deflectionCta")}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>

        <div className="mt-4">
          <QuickContactStrip
            timezoneLabel={t("quick.timezoneLabel")}
            timezoneValue={t("quick.timezoneValue")}
            hoursLabel={t("quick.hoursLabel")}
            hoursValue={operatingHours}
            hotlineLabel={t("quick.hotlineLabel")}
            phone={phone}
            emailLabel={t("quick.emailLabel")}
            email={email}
          />
        </div>

        <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1fr_360px]">
          {/* One card level. Sections inside are hairline-separated bands, never
              nested cards — and this is the heaviest shadow on the page, so the
              form reads as the object the page exists for. */}
          <div
            id="contact-form-card"
            className="scroll-mt-24 overflow-hidden rounded-[18px] border border-border/60 bg-card shadow-[0_24px_60px_-24px_rgb(0_0_0/0.18),0_4px_12px_-4px_rgb(0_0_0/0.06)]"
          >
            <Suspense fallback={<FormSkeleton />}>
              <TripEnquiryForm />
            </Suspense>
          </div>

          <TrustRail
            teamEyebrow={t("rail.teamEyebrow")}
            teamTitle={t("rail.teamTitle")}
            teamBody={t("rail.teamBody")}
            teamImageAlt={t("rail.teamImageAlt")}
            handledTitle={t("rail.handledTitle")}
            handledItems={[
              t("rail.handledItinerary"),
              t("rail.handledBookings"),
              t("rail.handledSupport"),
            ]}
            whyEyebrow={t("rail.whyEyebrow")}
            whyTitle={t("rail.whyTitle", { brandName: BRAND_NAME })}
            whyBody={t("rail.whyBody")}
            whyCta={t("rail.whyCta")}
            officeTitle={t("rail.officeTitle")}
            officeCityLabel={t("rail.officeCityLabel")}
            officeAddress={officeAddress}
            hoursLabel={t("quick.hoursLabel")}
            hoursValue={operatingHours}
          />
        </div>
      </div>
    </main>
  )
}
