import { BadgeCheck, Check, Clock, Globe, MapPin, ShieldCheck, Star, Users } from "lucide-react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { BookingRail } from "@/components/product/v2/booking-rail"
import { DayByDay, type DayByDayDay } from "@/components/product/v2/day-by-day"
import { EnquiryProvider } from "@/components/product/v2/enquiry-dialog"
import { ENQUIRY_MIN_LEAD_DAYS, getEnquiryLabels } from "@/components/product/v2/enquiry-labels"
import { type FaqQuestion, FaqSection } from "@/components/product/v2/faq-section"
import { GalleryMosaic } from "@/components/product/v2/gallery-mosaic"
import { type PlaceChip, PlaceChips } from "@/components/product/v2/place-chips"
import { ReviewCarousel } from "@/components/product/v2/review-carousel"
import { TrustBar } from "@/components/product/v2/trust-bar"
import { BestForBadge } from "@/components/shared/best-for-badge"
import { InclusionsExclusions } from "@/components/shared/inclusions-exclusions"
import { PortableText } from "@/components/shared/portable-text"
import {
  type ProductSectionTab,
  ProductSectionTabs,
} from "@/components/shared/product-section-tabs"
import { RelatedGuidesSection } from "@/components/shared/related-guides-section"
import { RelatedProducts } from "@/components/shared/related-products"
import { ShareButton } from "@/components/shared/share-button"
import { StickyMobileCTA } from "@/components/shared/sticky-mobile-cta"
import { DetailSaveCta } from "@/components/shortlist/detail-save-cta"
import {
  BASE_URL,
  BRAND_NAME,
  TOUR_OPERATOR_LICENCE,
  TRIPADVISOR_URL,
  toBcp47,
} from "@/lib/constants"
import { formatDuration } from "@/lib/format-duration"
import { buildCanonicalUrl, getAlternateLanguages } from "@/lib/i18n-metadata"
import { buildGalleryImages } from "@/lib/sanity-mappers"
import {
  buildJsonLdGraph,
  generateFaqPageJsonLd,
  generateTouristTripJsonLd,
} from "@/lib/structured-data"
import { getCachedTour, getCachedTourMeta, sanityFetch } from "@/sanity/lib/fetch"
import { buildOgImageUrl } from "@/sanity/lib/image"
import {
  FAQ_ENTRIES_QUERY,
  FEATURED_EXTERNAL_REVIEWS_QUERY,
  TOUR_SLUGS_QUERY,
} from "@/sanity/lib/queries"
import type { SanityExternalReview, SanityTour } from "@/sanity/types"
import type { FAQ_ENTRIES_QUERY_RESULT } from "@/sanity/types.generated"

export const revalidate = 14400 // 4 hours

/** FAQ categories worth surfacing on a tour page, in display order. */
const TOUR_FAQ_CATEGORIES = ["tours-cruises", "inclusions", "booking-payment"] as const
const TOUR_FAQ_LIMIT = 6

/** Photos per day in the day-by-day strip (spec 2.7: 4-up on desktop). */
const DAY_PHOTO_COUNT = 4

export async function generateStaticParams() {
  const slugs = await sanityFetch<{ slug: string }[]>({
    query: TOUR_SLUGS_QUERY,
    params: { language: "en" },
    tags: ["tour"],
  })

  const uniqueSlugs = [...new Set((slugs ?? []).map((s) => s.slug))]
  // Pre-render English only at build time; other locales build on-demand via ISR
  return uniqueSlugs.map((slug) => ({ locale: "en", slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const tour = await getCachedTourMeta(slug, locale)
  if (!tour) return { title: "Tour Not Found", robots: { index: false, follow: false } }

  const rawTitle = tour.seo?.metaTitle ?? tour.name
  const brandSuffix = ` | ${BRAND_NAME}`
  const title = rawTitle.endsWith(brandSuffix) ? rawTitle.slice(0, -brandSuffix.length) : rawTitle
  const description = tour.seo?.metaDescription || tour.description
  const canonical = buildCanonicalUrl(`/tours/${slug}`, locale)

  const ogImage = buildOgImageUrl(tour.mainImage, `${BASE_URL}/images/og-tours.jpg`)

  return {
    title,
    description: description ?? undefined,
    alternates: {
      languages: getAlternateLanguages(`/tours/${slug}`),
      canonical,
    },
    openGraph: {
      title,
      description: description ?? undefined,
      url: canonical,
      siteName: BRAND_NAME,
      locale: toBcp47(locale),
      type: "article",
      images: [{ url: ogImage, width: 1200, height: 630, alt: tour.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: description ?? undefined,
    },
  }
}

export default async function TourDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale)

  const [t, tv, tc, tb, nt, tdurationFormat, te, enquiryLabels, tour, sanityReviews, sanityFaqs] =
    await Promise.all([
      getTranslations("tours"),
      getTranslations("tourV2"),
      getTranslations("common"),
      getTranslations("booking"),
      getTranslations("nav"),
      getTranslations("durationFormat"),
      getTranslations("enquiry"),
      getEnquiryLabels(locale),
      getCachedTour(slug, locale),
      sanityFetch<SanityExternalReview[]>({
        query: FEATURED_EXTERNAL_REVIEWS_QUERY,
        tags: ["externalReview"],
      }),
      sanityFetch<FAQ_ENTRIES_QUERY_RESULT>({
        query: FAQ_ENTRIES_QUERY,
        params: { language: locale },
        tags: ["faqEntry"],
      }),
    ])

  if (!tour) notFound()

  const primaryRegion = tour.regions?.[0] ?? null
  const durationLabel = formatDuration(tour.durationDays, tour.durationNights, tdurationFormat)

  const rating = tour.rating ?? 0
  const ratingQualifier =
    rating >= 4.8
      ? tc("ratingExcellent")
      : rating >= 4.5
        ? tc("ratingVeryGood")
        : rating >= 4
          ? tc("ratingGood")
          : null

  const galleryImages = buildGalleryImages(tour)

  const itinerary = tour.itinerary ?? []
  const hasItinerary = itinerary.length > 0
  const hasInclusions = Boolean(tour.includes?.length || tour.excludes?.length)

  const contactHref = `/contact?product=${encodeURIComponent(tour.name)}&type=tour`

  // Days carry no images of their own, so the trip gallery stands in — each day
  // gets its own window into it, wrapping around when the gallery runs short so
  // no two days open on the identical strip.
  const itineraryDays: DayByDayDay[] = itinerary.map((day, index) => ({
    ...day,
    thumbs:
      galleryImages.length === 0
        ? []
        : Array.from(
            { length: Math.min(DAY_PHOTO_COUNT, galleryImages.length) },
            (_, i) => galleryImages[(index * DAY_PHOTO_COUNT + i) % galleryImages.length],
          ).map((image) => ({
            url: image.url,
            full: image.url,
            alt: image.alt,
            ...(image.lqip ? { lqip: image.lqip } : {}),
          })),
  }))

  const reviews = sanityReviews ?? []
  const hasReviews = reviews.length > 0 || rating > 0

  // Questions travelers ask before booking, capped so the accordion stays a
  // section rather than a second page.
  const faqQuestions: FaqQuestion[] = (sanityFaqs ?? [])
    .filter(
      (entry) =>
        typeof entry.answer === "string" &&
        entry.answer.length > 0 &&
        TOUR_FAQ_CATEGORIES.includes(entry.category as (typeof TOUR_FAQ_CATEGORIES)[number]),
    )
    .sort(
      (a, b) =>
        TOUR_FAQ_CATEGORIES.indexOf(a.category as (typeof TOUR_FAQ_CATEGORIES)[number]) -
        TOUR_FAQ_CATEGORIES.indexOf(b.category as (typeof TOUR_FAQ_CATEGORIES)[number]),
    )
    .slice(0, TOUR_FAQ_LIMIT)
    .map((entry) => ({ question: entry.question, answer: entry.answer as string }))

  const sectionTabs: ProductSectionTab[] = [
    { id: "overview", label: tv("tabOverview") },
    ...(hasItinerary ? [{ id: "details", label: tv("tabDetails") }] : []),
    ...(hasInclusions ? [{ id: "included", label: tv("tabIncluded") }] : []),
    ...(hasReviews ? [{ id: "reviews", label: tv("tabReviews") }] : []),
    ...(faqQuestions.length > 0 ? [{ id: "faq", label: tv("tabFaq") }] : []),
  ]

  // A tour's route is its region list — each chip links back to the region hub.
  const places: PlaceChip[] = (tour.regions ?? []).map((region) => ({
    label: t(`region_${region}` as Parameters<typeof t>[0]),
    href: `/tours/region/${region}`,
  }))

  // Region when we have one; the country row beside it covers the rest, so
  // never fall back to the country here or the same word prints twice.
  const regionLabel = primaryRegion ? t(`region_${primaryRegion}` as Parameters<typeof t>[0]) : null

  // The lead highlight doubles as the editorial callout; the rest stay a list.
  const calloutHighlight = tour.highlights?.[0] ?? null
  const restHighlights = tour.highlights?.slice(1) ?? []

  // Hairline borders: v2 leans on whitespace, so the site-wide --border (L 0.8)
  // reads as a hard box here. Both vars are overridden — utilities inline
  // `var(--border)` while the base reset writes `var(--color-border)` — and the
  // override cascades into the shared components on this page only.
  return (
    <EnquiryProvider
      product={tour.name}
      productSlug={tour.slug}
      inquiryType="tour"
      price={tour.price ?? 0}
      minLeadDays={ENQUIRY_MIN_LEAD_DAYS}
      labels={enquiryLabels}
    >
      <main className="pb-5 [--border:oklch(0.915_0.004_247)] [--color-border:oklch(0.915_0.004_247)]">
        <JsonLdScript
          data={buildJsonLdGraph(
            generateTouristTripJsonLd(tour as SanityTour, locale, "tour"),
            ...(faqQuestions.length > 0
              ? [generateFaqPageJsonLd({ questions: faqQuestions })]
              : []),
          )}
          scriptKey="graph"
        />

        <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
          <FadeIn>
            <GalleryMosaic
              images={galleryImages}
              labels={{
                morePhotos: tc("morePhotos", { count: galleryImages.length }),
                viewAllPhotos: tc("viewAllPhotos", { count: galleryImages.length }),
                viewFullGallery: tc("viewFullGallery"),
                closeGallery: tc("closeGallery"),
                previousImage: tc("previousImage"),
                nextImage: tc("nextImage"),
                goToImage: tc("goToImage", { number: "{number}" }),
                photoCounter: tv("galleryPhotoCount", { count: galleryImages.length }),
              }}
            />
          </FadeIn>

          <Breadcrumbs
            items={[
              { label: nt("home"), href: "/" },
              { label: nt("tours"), href: "/tours" },
              ...(primaryRegion
                ? [
                    {
                      label: t(`region_${primaryRegion}` as Parameters<typeof t>[0]),
                      href: `/tours/region/${primaryRegion}`,
                    },
                  ]
                : []),
              { label: tour.name },
            ]}
            locale={locale}
            className="mt-5 mb-3"
          />

          {/* Hero sentinel — StickyMobileCTA observes this to show/hide. */}
          <div id="hero-sentinel" />
        </div>

        {/* Full-bleed sticky bar: it spans the viewport, re-centers its items on
          the container, and sits above the two-column body. */}
        <ProductSectionTabs
          className="mt-6 rounded-none border-y bg-card/95 shadow-none backdrop-blur-md"
          innerClassName="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
          tabs={sectionTabs}
          label={tv("sectionNav")}
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 pt-6 lg:grid-cols-[1fr_356px]">
            <div className="min-w-0">
              {/* One card holds every editorial section — sections inside are
                separated by whitespace and h2, not by nested cards. */}
              <div className="rounded-2xl border bg-card shadow-sm">
                <div className="p-6 sm:p-7">
                  <section id="overview" className="scroll-mt-[126px]">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <BadgeCheck
                        className="size-[18px] shrink-0 fill-primary text-white"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      {tc("personallyVetted", { brand: BRAND_NAME })}
                    </span>

                    <h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                      {tour.name}
                    </h1>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                      {regionLabel ? (
                        <span className="flex items-center gap-1">
                          <MapPin className="size-4" />
                          {regionLabel}
                        </span>
                      ) : null}
                      {tour.countries?.length ? (
                        <span className="flex items-center gap-1">
                          <Globe className="size-4" />
                          {tour.countries.join(", ")}
                        </span>
                      ) : null}
                      {tour.rating != null && tour.reviewCount != null && tour.reviewCount > 0 ? (
                        <>
                          <span aria-hidden="true" className="text-border">
                            &middot;
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Star className="size-4 fill-golden-hour text-golden-hour" />
                            <span className="font-medium text-foreground">{tour.rating}</span>
                            {ratingQualifier && (
                              <span className="font-medium text-primary">{ratingQualifier}</span>
                            )}
                            <span>
                              ({tour.reviewCount} {tc("reviews")})
                            </span>
                          </span>
                        </>
                      ) : null}
                    </div>

                    {(durationLabel || tour.groupSize) && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {durationLabel ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/8 px-3 py-1.5 text-xs font-semibold text-primary">
                            <Clock className="size-3.5 shrink-0" />
                            {durationLabel}
                          </span>
                        ) : null}
                        {tour.groupSize ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/8 px-3 py-1.5 text-xs font-semibold text-primary">
                            <Users className="size-3.5 shrink-0" />
                            {tour.groupSize}
                          </span>
                        ) : null}
                      </div>
                    )}

                    <div className="mt-5 flex items-center justify-between gap-4">
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                        {tour.bestFor?.map((tag) => (
                          <BestForBadge key={tag} label={tc(`bestFor_${tag}`)} />
                        ))}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <DetailSaveCta
                          id={tour._id}
                          slug={tour.slug}
                          productType="tour"
                          name={tour.name}
                          className="border-transparent px-2.5 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground md:px-2.5 md:py-2 md:text-sm"
                        />
                        <ShareButton title={tour.name} text={tour.description ?? undefined} />
                      </div>
                    </div>

                    {/* On mobile the rail falls below every section, so the price gets
                      its own line under the hero instead of hiding at 80% scroll. */}
                    {tour.price ? (
                      <p className="mt-5 flex items-baseline gap-1.5 lg:hidden">
                        <span className="text-sm text-muted-foreground">{tc("from")}</span>
                        <span className="text-2xl font-bold text-foreground">${tour.price}</span>
                        <span className="text-sm text-muted-foreground">
                          {tour.priceNote || t("perPerson")}
                        </span>
                      </p>
                    ) : null}

                    {calloutHighlight && tour.description ? (
                      <div className="mt-6 mb-7 flex gap-3 rounded-2xl bg-warm-sand/70 p-5">
                        <ShieldCheck
                          className="size-5 shrink-0 text-golden-hour"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                        <div>
                          <p className="font-semibold text-foreground">{calloutHighlight}</p>
                          <p className="mt-2 text-sm leading-relaxed text-muted-foreground italic">
                            {tour.description}
                          </p>
                        </div>
                      </div>
                    ) : null}

                    {places.length > 0 ? (
                      <>
                        <h2 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
                          {tv("placesVisited")}
                        </h2>
                        <div className="mt-4">
                          <PlaceChips places={places} />
                        </div>
                      </>
                    ) : null}

                    <h2 className="mt-8 font-serif text-2xl font-semibold tracking-tight text-foreground">
                      {tv("overview")}
                    </h2>
                    {tour.fullDescription ? (
                      <div className="prose prose-sm mt-4 max-w-none [&_p]:text-[14.5px]! [&_p]:leading-relaxed!">
                        <PortableText value={tour.fullDescription} />
                      </div>
                    ) : (
                      <p className="mt-3 leading-relaxed text-muted-foreground">
                        {tour.description}
                      </p>
                    )}

                    {restHighlights.length > 0 ? (
                      <>
                        <h2 className="mt-8 font-serif text-2xl font-semibold tracking-tight text-foreground">
                          {tv("highlightsHeading")}
                        </h2>
                        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                          {restHighlights.map((highlight) => (
                            <li
                              key={highlight}
                              className="flex items-start gap-2.5 text-[14.5px] leading-relaxed text-muted-foreground"
                            >
                              <Check
                                className="mt-1 size-4 shrink-0 text-primary"
                                aria-hidden="true"
                              />
                              <span>{highlight}</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : null}
                  </section>

                  {hasItinerary ? (
                    <section id="details" className="mt-7 scroll-mt-[126px]">
                      <DayByDay
                        days={itineraryDays}
                        labels={{
                          heading: tv("detailsHeading"),
                          intro: tv("dayByDayIntro"),
                          collapseAll: tv("collapseAll"),
                          expandAll: tv("expandAll"),
                          dayLabel: t("day"),
                          morePhotos: tv("morePhotosOverlay"),
                          mealsLabel: tv("mealsLabel"),
                        }}
                        lightboxLabels={{
                          viewFullGallery: tc("viewFullGallery"),
                          closeGallery: tc("closeGallery"),
                          previousImage: tc("previousImage"),
                          nextImage: tc("nextImage"),
                          goToImage: tc("goToImage", { number: "{number}" }),
                        }}
                      />
                    </section>
                  ) : null}

                  {hasInclusions ? (
                    <section id="included" className="mt-7 scroll-mt-[126px]">
                      <FadeIn direction="up">
                        <InclusionsExclusions
                          includes={tour.includes ?? undefined}
                          excludes={tour.excludes ?? undefined}
                          heading={tv("whatsIncluded")}
                          description={tv("inclusionsIntro")}
                          includesLabel={tv("included")}
                          excludesLabel={tv("notIncluded")}
                        />
                      </FadeIn>
                    </section>
                  ) : null}

                  {hasReviews ? (
                    <section id="reviews" className="mt-7 scroll-mt-[126px]">
                      <ReviewCarousel
                        reviews={reviews}
                        rating={tour.rating}
                        reviewCount={tour.reviewCount}
                        reviewsLabel={tc("reviews")}
                        labels={{
                          heading: tv("reviewsHeading"),
                          sourceNote: tv("reviewsSourceNote"),
                          qualifier: ratingQualifier,
                          readAll: tv("readAllReviews"),
                          readAllHref: TRIPADVISOR_URL,
                          readMore: tc("readMore"),
                          previous: tv("previousReview"),
                          next: tv("nextReview"),
                        }}
                      />
                    </section>
                  ) : null}

                  {faqQuestions.length > 0 ? (
                    <section id="faq" className="mt-7 scroll-mt-[126px]">
                      <FaqSection heading={tv("faqHeading")} questions={faqQuestions} />
                    </section>
                  ) : null}
                </div>
              </div>
            </div>

            <Suspense fallback={null}>
              <BookingRail
                price={tour.price ?? 0}
                ctaHref={contactHref}
                product={tour.name}
                inquiryType="tour"
                surface="tour_v2_rail"
                unitLabel={tv("railUnitLabel")}
                wishlist={
                  <DetailSaveCta
                    id={tour._id}
                    slug={tour.slug}
                    productType="tour"
                    name={tour.name}
                    iconOnly
                  />
                }
                labels={{
                  from: tc("from"),
                  perGuest: tour.priceNote || t("perPerson"),
                  datesHeading: tv("railDatesHeading"),
                  selectDate: tb("selectDate"),
                  guestsHeading: tv("railGuestsHeading"),
                  decreaseGuests: tb("decreaseGuests"),
                  increaseGuests: tb("increaseGuests"),
                  subtotalLabel: tv("railSubtotal"),
                  totalLabel: tv("railTotal"),
                  estimateNote: tv("railEstimateNote"),
                  priceOnRequest: tc("priceOnRequest"),
                  priceOnRequestNote: tc("priceOnRequestNote"),
                  ctaLabel: tour.price ? tv("railCta") : tc("inquireNow"),
                  footnote: tv("railFootnote"),
                  noticeHeading: te("railNoticeHeading"),
                  noticeItems: [
                    te("railNotice1"),
                    te("railNotice2"),
                    te("railNotice3"),
                    te("railNotice4"),
                  ],
                  trustNoCharge: te("railTrustNoCharge"),
                  trustLicence: TOUR_OPERATOR_LICENCE
                    ? te("railTrustLicence", { number: TOUR_OPERATOR_LICENCE })
                    : undefined,
                  policyHeading: tv("railPolicyHeading"),
                  policyBody: tv("railPolicyBody"),
                }}
              />
            </Suspense>
          </div>

          <Suspense fallback={null}>
            <RelatedProducts
              type="tour"
              currentSlug={slug}
              regions={tour.regions ?? undefined}
              locale={locale}
              heading={tc("youMightAlsoLike")}
              fromLabel={tc("from")}
              perGuestLabel={tc("perGuest")}
              viewLabel={tc("view")}
            />
          </Suspense>

          <TrustBar
            vettedLabel={tv("trustVetted")}
            noPrepaymentLabel={tv("trustNoPrepayment")}
            responseLabel={tv("trustResponse")}
          />
        </div>

        <RelatedGuidesSection relatedGuides={tour.relatedGuides} />

        <StickyMobileCTA
          price={tour.price ?? 0}
          pricePrefix={tc("from")}
          priceNote={tour.priceNote || t("perPerson")}
          priceOnRequest={tc("priceOnRequest")}
          ctaLabel={tour.price ? tv("railCta") : tc("inquireNow")}
          ctaHref={`/contact?product=${tour.slug}&type=tour`}
          inquiryType="tour"
          product={tour.slug}
          showPickers
          pickerLabels={{
            checkInDate: tb("checkInDate"),
            selectDate: tb("selectDate"),
            guests: tb("guests"),
            decrease: tb("decreaseGuests"),
            increase: tb("increaseGuests"),
            continueLabel: tb("continueToInquiry"),
          }}
        />
      </main>
    </EnquiryProvider>
  )
}
