"use client"

import useEmblaCarousel from "embla-carousel-react"
import { ChevronLeft, ChevronRight, Star } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { PlatformBadge } from "@/components/shared/platform-badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { SanityExternalReview } from "@/sanity/types"

export type ReviewCarouselLabels = {
  heading: string
  /** Honest scope line — these are agency reviews, not per-cruise reviews. */
  sourceNote: string
  qualifier?: string | null
  readAll: string
  readAllHref: string
  readMore: string
  previous: string
  next: string
}

/** Roughly the point an 8-line clamp at card width starts truncating. */
const READ_MORE_THRESHOLD = 360

type ReviewCarouselProps = {
  reviews: SanityExternalReview[]
  rating?: number | null
  reviewCount?: number | null
  reviewsLabel: string
  labels: ReviewCarouselLabels
}

export function ReviewCarousel({
  reviews,
  rating,
  reviewCount,
  reviewsLabel,
  labels,
}: ReviewCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ align: "start", containScroll: "trimSnaps" })
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())

  const toggleExpanded = (id: string) =>
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setCanPrev(emblaApi.canScrollPrev())
    setCanNext(emblaApi.canScrollNext())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    onSelect()
    emblaApi.on("select", onSelect)
    emblaApi.on("reInit", onSelect)
    return () => {
      emblaApi.off("select", onSelect)
      emblaApi.off("reInit", onSelect)
    }
  }, [emblaApi, onSelect])

  const hasRating = typeof rating === "number" && rating > 0

  return (
    <div>
      <h2 className="font-serif text-2xl font-semibold tracking-tight text-foreground">
        {labels.heading}
      </h2>

      {hasRating && (
        <div className="mt-4 flex flex-wrap items-center gap-3.5 rounded-xl bg-warm-sand px-4 py-3.5">
          <span className="text-2xl font-extrabold tracking-tight text-ink">{rating}</span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-ink">
              {labels.qualifier ?? reviewsLabel}
              {reviewCount ? ` · ${reviewCount} ${reviewsLabel}` : ""}
            </span>
            <span className="block text-xs text-ink/70">{labels.sourceNote}</span>
          </span>
          <a
            href={labels.readAllHref}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto text-xs font-semibold text-primary-strong hover:underline"
          >
            {labels.readAll} →
          </a>
        </div>
      )}

      {reviews.length > 0 && (
        <div className="relative mt-5">
          <div ref={emblaRef} className="overflow-hidden">
            <div className="flex">
              {reviews.map((review) => {
                const isExpanded = expandedIds.has(review._id)
                const isLong = (review.text?.length ?? 0) > READ_MORE_THRESHOLD

                return (
                  <div
                    key={review._id}
                    className="min-w-0 shrink-0 grow-0 basis-full pl-3 first:pl-0 sm:basis-[55%] lg:basis-[38%]"
                  >
                    <figure className="flex h-full flex-col rounded-2xl border bg-card p-5">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            // biome-ignore lint/suspicious/noArrayIndexKey: fixed 5-star row
                            key={i}
                            className={cn(
                              "size-3.5",
                              i < (review.rating ?? 0)
                                ? "fill-golden-hour text-golden-hour"
                                : "text-border",
                            )}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <blockquote
                        className={cn(
                          "mt-3 text-sm leading-relaxed text-muted-foreground",
                          !isExpanded && "line-clamp-8",
                        )}
                      >
                        {review.text}
                      </blockquote>
                      {isLong && !isExpanded && (
                        <button
                          type="button"
                          onClick={() => toggleExpanded(review._id)}
                          className="mt-1.5 self-start text-xs font-semibold text-primary-strong hover:underline"
                        >
                          {labels.readMore}
                        </button>
                      )}
                      <figcaption className="mt-auto flex items-center justify-between gap-3 pt-4">
                        <span className="text-sm font-semibold text-foreground">
                          {review.reviewerName}
                        </span>
                        {review.platform && <PlatformBadge platform={review.platform} />}
                      </figcaption>
                    </figure>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <Button
              variant="outline"
              size="icon"
              className="size-9 rounded-full"
              onClick={() => emblaApi?.scrollPrev()}
              disabled={!canPrev}
              aria-label={labels.previous}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-9 rounded-full"
              onClick={() => emblaApi?.scrollNext()}
              disabled={!canNext}
              aria-label={labels.next}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
