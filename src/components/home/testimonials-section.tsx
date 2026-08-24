"use client"

import useEmblaCarousel from "embla-carousel-react"
import { ChevronLeft, ChevronRight, Star } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useCallback, useEffect, useState } from "react"
import { AnimatedStars } from "@/components/animations/animated-stars"
import { FadeIn } from "@/components/animations/fade-in"
import { PlatformBadge } from "@/components/shared/platform-badge"
import { GOOGLE_MAPS_URL, TRIPADVISOR_URL } from "@/lib/constants"
import { cn } from "@/lib/utils"
import type { SanityExternalReview } from "@/sanity/types"

/**
 * Chip order above the carousel, independent of the order reviews arrive in.
 * Each entry carries the public profile the chip links out to.
 */
const PLATFORM_CHIPS = [
  { platform: "tripadvisor", label: "TripAdvisor", url: TRIPADVISOR_URL },
  { platform: "google", label: "Google", url: GOOGLE_MAPS_URL },
] as const

/** Stars rendered beside the headline average, regardless of the value. */
const HEADLINE_STARS = [1, 2, 3, 4, 5]

interface TestimonialsSectionProps {
  reviews: SanityExternalReview[]
}

export function TestimonialsSection({ reviews }: TestimonialsSectionProps) {
  const t = useTranslations("home")
  const locale = useLocale()

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "center",
    // `trimSnaps` drops the leading/trailing snaps that would otherwise park the
    // first card in the middle of the band with dead space beside it. First
    // snap sits flush left, last flush right, and a set too small to overflow
    // stays centred.
    containScroll: "trimSnaps",
    loop: false,
    slidesToScroll: 1,
  })
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([])
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setCanPrev(emblaApi.canScrollPrev())
    setCanNext(emblaApi.canScrollNext())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    setScrollSnaps(emblaApi.scrollSnapList())
    onSelect()
    emblaApi.on("select", onSelect)
    emblaApi.on("reInit", onSelect)
    return () => {
      emblaApi.off("select", onSelect)
      emblaApi.off("reInit", onSelect)
    }
  }, [emblaApi, onSelect])

  if (reviews.length === 0) return null

  const hasControls = scrollSnaps.length > 1
  /**
   * One snap means the cards fit without overflowing. Embla parks them at the
   * start in that case, so centre the track ourselves — 3, 4 or 5 cards then
   * sit as a balanced group instead of hugging the left edge.
   */
  const fitsWithoutScrolling = scrollSnaps.length === 1

  /** Averaged over the reviews we actually render, so the number never oversells. */
  const rated = reviews.filter((review) => typeof review.rating === "number")
  const averageRating =
    rated.length > 0
      ? (rated.reduce((sum, review) => sum + (review.rating ?? 0), 0) / rated.length).toFixed(1)
      : null
  const platformChips = PLATFORM_CHIPS.filter((chip) =>
    reviews.some((review) => review.platform === chip.platform),
  )

  return (
    <section data-testid="testimonials-section" className="bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <FadeIn className="text-center">
          <h2 className="font-extrabold text-4xl uppercase leading-none tracking-tight text-primary sm:text-5xl lg:text-6xl">
            {t("testimonialsTitle")}
          </h2>

          {averageRating && (
            <p className="mt-4 flex items-center justify-center gap-2 font-bold text-4xl text-foreground sm:text-5xl">
              <span className="sr-only">
                {t("testimonialsAverageRating", { rating: averageRating })}
              </span>
              <span aria-hidden="true">{averageRating}</span>
              <span className="flex items-center gap-1" aria-hidden="true">
                {HEADLINE_STARS.map((star) => (
                  <Star key={star} className="size-6 fill-golden-hour text-golden-hour sm:size-7" />
                ))}
              </span>
            </p>
          )}

          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            {t("testimonialsDescription")}
          </p>
        </FadeIn>

        {platformChips.length > 0 && (
          <ul className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {platformChips.map((chip) => (
              <li key={chip.platform}>
                <a
                  href={chip.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t("testimonialsViewOn", { platform: chip.label })}
                  className="flex min-h-11 items-center justify-center rounded-lg border border-border/60 bg-card px-6 py-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <PlatformBadge platform={chip.platform} size="lg" />
                </a>
              </li>
            ))}
          </ul>
        )}

        <div className="relative mt-10 sm:mt-12">
          <div
            ref={emblaRef}
            role="region"
            aria-roledescription="carousel"
            aria-label={t("testimonialsCarouselLabel")}
            className="cursor-grab overflow-hidden active:cursor-grabbing"
          >
            <div
              className={cn(
                "-mx-2 flex items-stretch py-2 sm:-mx-3",
                fitsWithoutScrolling && "justify-center",
              )}
            >
              {reviews.map((review, index) => (
                <div
                  key={review._id}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={t("testimonialsSlideLabel", {
                    number: index + 1,
                    total: reviews.length,
                  })}
                  className="min-w-0 flex-[0_0_85%] px-2 sm:flex-[0_0_50%] sm:px-3 lg:flex-[0_0_33.333%] xl:flex-[0_0_25%]"
                >
                  <figure className="flex h-full flex-col rounded-2xl bg-card p-6 shadow-[0_2px_16px_rgba(15,23,42,0.08)]">
                    <AnimatedStars count={review.rating ?? 0} delay={index * 0.08} />

                    <blockquote className="mt-4 line-clamp-6 flex-1 text-sm leading-relaxed text-foreground sm:text-base">
                      &ldquo;{review.text}&rdquo;
                    </blockquote>

                    <figcaption className="mt-5">
                      <p className="font-semibold text-foreground">{review.reviewerName}</p>
                      {review.reviewDate && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {new Intl.DateTimeFormat(locale, {
                            month: "short",
                            year: "numeric",
                          }).format(new Date(review.reviewDate))}
                        </p>
                      )}
                      <a
                        href={review.platformUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t("testimonialsReadOn", {
                          name: review.reviewerName ?? "",
                        })}
                        className="-ml-1 mt-3 inline-flex min-h-11 items-center rounded-md px-1 transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                      >
                        <PlatformBadge platform={review.platform} />
                      </a>
                    </figcaption>
                  </figure>
                </div>
              ))}
            </div>
          </div>

          {hasControls && (
            <>
              <button
                type="button"
                onClick={() => emblaApi?.scrollPrev()}
                disabled={!canPrev}
                aria-label={t("testimonialsPrevious")}
                className="absolute top-1/2 -left-1 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-card text-muted-foreground shadow-[0_2px_10px_rgba(15,23,42,0.12)] transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 sm:-left-3 lg:-left-6"
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => emblaApi?.scrollNext()}
                disabled={!canNext}
                aria-label={t("testimonialsNext")}
                className="absolute top-1/2 -right-1 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-card text-muted-foreground shadow-[0_2px_10px_rgba(15,23,42,0.12)] transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 sm:-right-3 lg:-right-6"
              >
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
