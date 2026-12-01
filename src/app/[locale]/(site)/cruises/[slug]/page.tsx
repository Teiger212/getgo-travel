import { BadgeCheck, Clock, MapPin, ShieldCheck, Signpost, Star, Users } from "lucide-react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { JsonLdScript } from "next-seo"
import { Suspense } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { BookingRail } from "@/components/product/v2/booking-rail"
import {
  DetailsAccordion,
  type DetailsCabin,
  type DetailsThumb,
} from "@/components/product/v2/details-accordion"
import { EnquiryProvider } from "@/components/product/v2/enquiry-dialog"
import { ENQUIRY_MIN_LEAD_DAYS, getEnquiryLabels } from "@/components/product/v2/enquiry-labels"
import { GalleryMosaic } from "@/components/product/v2/gallery-mosaic"
import { cleanHighlights, HighlightsList } from "@/components/product/v2/highlights-list"
import { type PlaceChip, PlaceChips } from "@/components/product/v2/place-chips"
import { ReviewCarousel } from "@/components/product/v2/review-carousel"
import { TripMap } from "@/components/product/v2/trip-map"
import { TrustBar } from "@/components/product/v2/trust-bar"
import { BestForBadge } from "@/components/shared/best-for-badge"
import { InclusionsExclusions } from "@/components/shared/inclusions-exclusions"
import { PortableText } from "@/components/shared/portable-text"
import {
  type ProductSectionTab,
  ProductSectionTabs,
} from "@/components/shared/product-section-tabs"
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
import { getCruiseAreaBySanityValue } from "@/lib/cruise-areas"
import { formatDuration } from "@/lib/format-duration"
import { buildCanonicalUrl, getAlternateLanguages } from "@/lib/i18n-metadata"
import { contentLines, knownCities, ownTextOr } from "@/lib/product-content"
import { buildGalleryImages } from "@/lib/sanity-mappers"
import { buildJsonLdGraph, generateTouristTripJsonLd } from "@/lib/structured-data"
import { getCachedCruise, getCachedCruiseMeta, sanityFetch } from "@/sanity/lib/fetch"
import { buildOgImageUrl, urlFor } from "@/sanity/lib/image"
import { CRUISE_SLUGS_QUERY, FEATURED_EXTERNAL_REVIEWS_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise, SanityExternalReview } from "@/sanity/types"

export const revalidate = 14400 // 4 hours

export async function generateStaticParams() {
  const slugs = await sanityFetch<{ slug: string }[]>({
    query: CRUISE_SLUGS_QUERY,
    tags: ["cruise"],
  })

  const cruiseSlugs = slugs?.map((s) => s.slug) ?? []

  // Pre-render English only at build time; other locales build on-demand via ISR
  return cruiseSlugs.map((slug) => ({ locale: "en", slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  setRequestLocale(locale)

  const cruise = await getCachedCruiseMeta(slug, locale)

  const path = `/cruises/${slug}`
  const canonical = buildCanonicalUrl(path, locale)

  const ogImage = buildOgImageUrl(cruise?.mainImage, `${BASE_URL}/images/og-cruises.jpg`)

  if (!cruise) {
    return {
      title: "Ha Long Bay Cruise",
      robots: { index: false, follow: false },
    }
  }

  const tdurationFormat = await getTranslations({ locale, namespace: "durationFormat" })
  const durationLabel = formatDuration(cruise.durationDays, cruise.durationNights, tdurationFormat)
  const title =
    cruise.seo?.metaTitle ?? (durationLabel ? `${cruise.name} — ${durationLabel}` : cruise.name)
  const description = cruise.seo?.metaDescription || cruise.description || ""

  return {
    title,
    description,
    alternates: {
      languages: getAlternateLanguages(path),
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: BRAND_NAME,
      locale: toBcp47(locale),
      type: "website",
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }
}

export default async function CruiseDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  setRequestLocale(locale)

  const [t, tv, tc, tb, nt, tdurationFormat, te, enquiryLabels, sanityCruise, sanityReviews] =
    await Promise.all([
      getTranslations("cruiseDetail"),
      getTranslations("cruiseV2"),
      getTranslations("common"),
      getTranslations("booking"),
      getTranslations("nav"),
      getTranslations("durationFormat"),
      getTranslations("enquiry"),
      getEnquiryLabels(locale),
      getCachedCruise(slug, locale),
      sanityFetch<SanityExternalReview[]>({
        query: FEATURED_EXTERNAL_REVIEWS_QUERY,
        tags: ["externalReview"],
      }),
    ])

  if (!sanityCruise) {
    notFound()
  }

  const cruise = sanityCruise
  const area = getCruiseAreaBySanityValue(cruise.cruiseArea ?? "")
  const durationLabel = formatDuration(cruise.durationDays, cruise.durationNights, tdurationFormat)

  const rating = cruise.rating ?? 0
  const ratingQualifier =
    rating >= 4.8
      ? tc("ratingExcellent")
      : rating >= 4.5
        ? tc("ratingVeryGood")
        : rating >= 4
          ? tc("ratingGood")
          : null

  const galleryImages = buildGalleryImages(cruise)

  const itinerary = cruise.itinerary ?? []
  const highlights = cleanHighlights(cruise.highlights)
  const cabinTypes = cruise.cabinTypes ?? []
  const hasItinerary = itinerary.length > 0
  // The itinerary quotes the lead highlight; the Overview lists the rest, so
  // no line shows twice. Without an itinerary the Overview lists them all.
  const overviewHighlights = hasItinerary ? highlights.slice(1) : highlights
  // Named, priced options for the booking rail and the phone's sticky bar.
  const cabinOptions = cabinTypes
    .filter((cabin): cabin is typeof cabin & { name: string } => Boolean(cabin.name))
    .map((cabin) => ({ name: cabin.name, price: cabin.price }))
  const hasCabins = cabinTypes.length > 0
  const hasInclusions = Boolean(
    cruise.includes?.length || cruise.excludes?.length || contentLines(cruise.importantInfo).length,
  )
  // "Hanoi or Sapa" — a trip picked up in either city lists both.
  const departureCities = new Intl.ListFormat(toBcp47(locale), { type: "disjunction" }).format(
    knownCities(cruise.departurePoints).map((city) => tc(`departurePoint_${city.i18nKey}`)),
  )
  const hasDetails = hasItinerary || hasCabins

  const contactHref = `/contact?product=${encodeURIComponent(cruise.name)}&type=cruise`

  // Spec §5.6 thumbnail row. The itinerary carries no images of its own, so the
  // trip gallery stands in — same photos the mosaic opens, capped at the row.
  const itineraryThumbs: DetailsThumb[] = galleryImages.slice(0, 8).map((image) => ({
    url: image.url,
    full: image.url,
    alt: image.alt,
    ...(image.lqip ? { lqip: image.lqip } : {}),
  }))

  const detailCabins: DetailsCabin[] = cabinTypes
    .filter((cabin): cabin is typeof cabin & { name: string } => Boolean(cabin.name))
    .map((cabin) => {
      const image = "image" in cabin ? cabin.image : null
      const lqip =
        "imageLqip" in cabin && typeof cabin.imageLqip === "string" ? cabin.imageLqip : undefined

      return {
        name: cabin.name,
        subtitle: cabin.subtitle ?? null,
        description: cabin.description ?? null,
        meta: [
          ...(cabin.size ? [{ icon: "size" as const, label: cabin.size }] : []),
          ...(cabin.maxOccupancy
            ? [{ icon: "guests" as const, label: t("cabinGuests", { count: cabin.maxOccupancy }) }]
            : []),
          ...(cabin.bedType ? [{ icon: "bed" as const, label: cabin.bedType }] : []),
          ...(cabin.viewType ? [{ icon: "view" as const, label: cabin.viewType }] : []),
          ...(cabin.hasBalcony
            ? [{ icon: "balcony" as const, label: t("cabinPrivateBalcony") }]
            : []),
        ],
        amenities: cabin.amenities?.filter(Boolean) ?? [],
        price: cabin.price ?? null,
        isPopular: Boolean(cabin.isPopular),
        thumbs: image
          ? [
              {
                url: urlFor(image).width(480).height(360).auto("format").quality(80).url(),
                full: urlFor(image).width(1600).height(1200).auto("format").quality(85).url(),
                alt: cabin.image?.alt || cabin.name,
                ...(lqip ? { lqip } : {}),
              },
            ]
          : [],
      }
    })

  const reviews = sanityReviews ?? []
  const hasReviews = reviews.length > 0 || rating > 0

  const sectionTabs: ProductSectionTab[] = [
    { id: "overview", label: tv("tabOverview") },
    ...(hasDetails ? [{ id: "details", label: tv("tabDetails") }] : []),
    ...(hasInclusions ? [{ id: "included", label: tv("tabIncluded") }] : []),
    ...(hasReviews ? [{ id: "reviews", label: tv("tabReviews") }] : []),
  ]

  const places: PlaceChip[] = area
    ? [{ label: area.sanityValue, href: `/cruises/area/${area.slug}` }]
    : [{ label: t("haLongBay") }]

  // Hairline borders: v2 leans on whitespace, so the site-wide --border (L 0.8)
  // reads as a hard box here. Both vars are overridden — utilities inline
  // `var(--border)` while the base reset writes `var(--color-border)` — and the
  // override cascades into the shared components on this page only.
  return (
    <EnquiryProvider
      product={cruise.name}
      productSlug={cruise.slug}
      inquiryType="cruise"
      price={cruise.price ?? 0}
      options={cabinTypes
        .filter((cabin): cabin is typeof cabin & { name: string } => Boolean(cabin.name))
        .map((cabin) => ({ name: cabin.name, price: cabin.price }))}
      minLeadDays={ENQUIRY_MIN_LEAD_DAYS}
      labels={enquiryLabels}
    >
      <main className="pb-5 [--border:oklch(0.915_0.004_247)] [--color-border:oklch(0.915_0.004_247)]">
        <JsonLdScript
          data={buildJsonLdGraph(
            generateTouristTripJsonLd(cruise as SanityCruise, locale, "cruise"),
          )}
          scriptKey="graph"
        />

        <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
          <FadeIn eager>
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
              { label: nt("cruises"), href: "/cruises" },
              ...(area ? [{ label: area.sanityValue, href: `/cruises/area/${area.slug}` }] : []),
              { label: cruise.name },
            ]}
            locale={locale}
            className="mt-5 mb-3"
          />

          {/* Hero sentinel — StickyMobileCTA observes this to show/hide. */}
          <div id="hero-sentinel" />
        </div>

        {/* Full-bleed sticky bar (spec §5.3): it spans the viewport, re-centers
            its items on the container, and sits above the two-column body. */}
        <ProductSectionTabs
          className="mt-6 rounded-none border-y bg-card/95 shadow-none backdrop-blur-md"
          innerClassName="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
          tabs={sectionTabs}
          label={tv("sectionNav")}
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 pt-6 lg:grid-cols-[1fr_356px]">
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
                      {cruise.name}
                    </h1>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="size-4" />
                        {area?.sanityValue ?? t("haLongBay")}
                      </span>
                      {cruise.rating != null &&
                      cruise.reviewCount != null &&
                      cruise.reviewCount > 0 ? (
                        <>
                          <span aria-hidden="true" className="text-border">
                            &middot;
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Star className="size-4 fill-golden-hour text-golden-hour" />
                            <span className="font-medium text-foreground">{cruise.rating}</span>
                            {ratingQualifier && (
                              <span className="font-medium text-primary">{ratingQualifier}</span>
                            )}
                            <span>
                              ({cruise.reviewCount} {tc("reviews")})
                            </span>
                          </span>
                        </>
                      ) : null}
                    </div>

                    {(durationLabel || cruise.groupSize || departureCities) && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {durationLabel ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/8 px-3 py-1.5 text-xs font-semibold text-primary">
                            <Clock className="size-3.5 shrink-0" />
                            {durationLabel}
                          </span>
                        ) : null}
                        {cruise.groupSize ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/8 px-3 py-1.5 text-xs font-semibold text-primary">
                            <Users className="size-3.5 shrink-0" />
                            {cruise.groupSize}
                          </span>
                        ) : null}
                        {departureCities ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/8 px-3 py-1.5 text-xs font-semibold text-primary">
                            <Signpost className="size-3.5 shrink-0" />
                            {tc("departsFrom", { city: departureCities })}
                          </span>
                        ) : null}
                      </div>
                    )}

                    {/* Phones: the chips get the full row and wrap, with Save and
                        Share as two equal buttons under them. Beside each other the
                        chips were left ~120px and stacked one per line. */}
                    <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      {cruise.bestFor?.length ? (
                        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:flex-1">
                          {cruise.bestFor.map((tag) => (
                            <BestForBadge key={tag} label={tc(`bestFor_${tag}`)} />
                          ))}
                        </div>
                      ) : null}
                      <div className="flex items-center gap-2 sm:ml-auto sm:shrink-0 sm:gap-1">
                        <DetailSaveCta
                          id={cruise._id}
                          slug={cruise.slug}
                          productType="cruise"
                          name={cruise.name}
                          className="px-2.5 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground max-sm:min-h-11 max-sm:flex-1 max-sm:justify-center max-sm:border-border max-sm:aria-pressed:border-primary sm:border-transparent aria-pressed:text-white aria-pressed:hover:bg-primary/90 aria-pressed:hover:text-white md:px-2.5 md:py-2 md:text-sm"
                        />
                        <ShareButton
                          title={cruise.name}
                          text={cruise.description ?? undefined}
                          className="max-sm:min-h-11 max-sm:flex-1 max-sm:justify-center max-sm:border max-sm:border-border"
                        />
                      </div>
                    </div>

                    {/* On mobile the rail falls below every section, so the price gets
                        its own line under the hero instead of hiding at 80% scroll. */}
                    {cruise.price ? (
                      <p className="mt-5 flex items-baseline gap-1.5 lg:hidden">
                        <span className="text-sm text-muted-foreground">{tc("from")}</span>
                        <span className="text-2xl font-bold text-foreground">${cruise.price}</span>
                        <span className="text-sm text-muted-foreground">{tc("perGuest")}</span>
                      </p>
                    ) : null}

                    {cruise.description ? (
                      <div className="mt-6 mb-7 flex gap-3 rounded-2xl bg-warm-sand/70 p-5">
                        <ShieldCheck
                          className="mt-px size-5 shrink-0 text-golden-hour"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                        <p className="text-sm leading-relaxed text-muted-foreground italic">
                          {cruise.description}
                        </p>
                      </div>
                    ) : null}

                    <h2 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
                      {tv("placesVisited")}
                    </h2>
                    <div className="mt-4">
                      <PlaceChips places={places} />
                    </div>

                    {cruise.routeMap ? (
                      <TripMap
                        map={cruise.routeMap}
                        heading={tv("routeMap")}
                        fallbackAlt={`${tv("routeMap")} – ${cruise.name}`}
                      />
                    ) : null}

                    <h2 className="mt-8 font-serif text-2xl font-semibold tracking-tight text-foreground">
                      {tv("overview")}
                    </h2>
                    {cruise.fullDescription ? (
                      <div className="prose prose-sm mt-4 max-w-none [&_p]:text-[14.5px]! [&_p]:leading-relaxed!">
                        <PortableText value={cruise.fullDescription} />
                      </div>
                    ) : (
                      <p className="mt-3 leading-relaxed text-muted-foreground">
                        {cruise.description}
                      </p>
                    )}

                    <HighlightsList
                      heading={tv("highlightsHeading")}
                      highlights={overviewHighlights}
                    />
                  </section>

                  {hasDetails ? (
                    <section id="details" className="mt-7 scroll-mt-[126px]">
                      <Suspense fallback={null}>
                        <DetailsAccordion
                          itinerary={
                            hasItinerary
                              ? {
                                  title: tv("itineraryItem"),
                                  meta: [
                                    ...(durationLabel
                                      ? [{ icon: "duration" as const, label: durationLabel }]
                                      : []),
                                    ...(cruise.groupSize
                                      ? [{ icon: "groupSize" as const, label: cruise.groupSize }]
                                      : []),
                                    {
                                      icon: "area" as const,
                                      label: area?.sanityValue ?? t("haLongBay"),
                                    },
                                  ],
                                  highlight: highlights[0] ?? null,
                                  days: itinerary,
                                  thumbs: itineraryThumbs,
                                }
                              : null
                          }
                          cabins={detailCabins}
                          labels={{
                            heading: tv("detailsHeading"),
                            collapseAll: tv("collapseAll"),
                            expandAll: tv("expandAll"),
                            dayLabel: t("day"),
                            whatYoullDo: tv("whatYoullDo"),
                            highlight: tv("highlight"),
                            cabinDetails: tv("cabinDetails"),
                            from: tc("from"),
                            perGuest: tc("perGuest"),
                            mostPopular: t("cabinMostPopular"),
                            select: t("cabinSelect"),
                            selected: t("cabinSelected"),
                            morePhotos: tv("morePhotosOverlay"),
                          }}
                          lightboxLabels={{
                            viewFullGallery: tc("viewFullGallery"),
                            closeGallery: tc("closeGallery"),
                            previousImage: tc("previousImage"),
                            nextImage: tc("nextImage"),
                            goToImage: tc("goToImage", { number: "{number}" }),
                          }}
                        />
                      </Suspense>
                    </section>
                  ) : null}

                  {hasInclusions ? (
                    <section id="included" className="mt-7 scroll-mt-[126px]">
                      <FadeIn direction="up">
                        <InclusionsExclusions
                          includes={cruise.includes ?? undefined}
                          excludes={cruise.excludes ?? undefined}
                          importantInfo={cruise.importantInfo}
                          importantInfoLabel={tv("importantInfo")}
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
                        rating={cruise.rating}
                        reviewCount={cruise.reviewCount}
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
                </div>
              </div>
            </div>

            <Suspense fallback={null}>
              <BookingRail
                price={cruise.price ?? 0}
                cabins={cabinOptions}
                ctaHref={contactHref}
                product={cruise.name}
                wishlist={
                  <DetailSaveCta
                    id={cruise._id}
                    slug={cruise.slug}
                    productType="cruise"
                    name={cruise.name}
                    iconOnly
                  />
                }
                labels={{
                  from: tc("from"),
                  perGuest: tc("perGuest"),
                  priceNote: cruise.priceNote?.trim() || undefined,
                  cabinHeading: tv("railCabinHeading"),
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
                  ctaLabel: cruise.price ? tv("railCta") : tc("inquireNow"),
                  footnote: tv("railFootnote"),
                  noticeHeading: te("railNoticeHeading"),
                  noticeItems: [
                    te("railNotice1"),
                    te("railNotice2"),
                    te("railNotice3"),
                    ownTextOr(cruise.childPolicy, te("railNotice4")),
                  ],
                  trustNoCharge: te("railTrustNoCharge"),
                  trustLicence: TOUR_OPERATOR_LICENCE
                    ? te("railTrustLicence", { number: TOUR_OPERATOR_LICENCE })
                    : undefined,
                  policyHeading: tv("railPolicyHeading"),
                  policyBody: ownTextOr(cruise.cancellationTerms, tv("railPolicyBody")),
                }}
              />
            </Suspense>
          </div>

          <Suspense fallback={null}>
            <RelatedProducts
              type="cruise"
              currentSlug={slug}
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

        {/* Reads ?cabin=/?checkin= (useSearchParams): without its own boundary
            the whole page renders client-side, leaving crawlers an empty shell. */}
        <Suspense fallback={null}>
          <StickyMobileCTA
            price={cruise.price ?? 0}
            cabins={cabinOptions}
            pricePrefix={tc("from")}
            priceNote={tc("perGuest")}
            priceOnRequest={tc("priceOnRequest")}
            ctaLabel={cruise.price ? tv("railCta") : tc("inquireNow")}
            ctaHref={`/contact?product=${cruise.slug}&type=cruise`}
            inquiryType="cruise"
            product={cruise.slug}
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
        </Suspense>
      </main>
    </EnquiryProvider>
  )
}
