"use client"

import useEmblaCarousel from "embla-carousel-react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"

export interface ExperienceCarouselProps {
  /** One entry per card — already server-rendered by the parent section. */
  slides: Array<{ key: string; node: ReactNode }>
  previousLabel: string
  nextLabel: string
  /**
   * Slides rendered on either side of the visible window. The rail shows at
   * most 4 cards at once, so 4 covers a full swipe in each direction before
   * the next window is computed.
   */
  overscan?: number
}

/** Widest the rail ever gets: 4 cards at the xl breakpoint. */
const MAX_VISIBLE = 4

/**
 * Single-row, drag-to-scroll rail of product cards. Client shell only: the
 * cards themselves are server-rendered and handed over as nodes, so there is
 * no fetch and no spinner when the rail moves.
 *
 * Windowed: a rail can hold a dozen cards but only ever paints four, so only
 * the slides near the current index are mounted. The rest render as empty flex
 * items of the same width, which keeps Embla's snap positions and the
 * scrollbar exactly where they would be with every card mounted.
 *
 * The window starts at the same slice on the server and on the first client
 * render — index 0 — so there is no hydration mismatch and the cards outside
 * it are never hydrated at all. That is the point: every card carries a client
 * SaveButton, so this is the difference between hydrating four dozen
 * components on the homepage and hydrating eight per rail.
 *
 * Cards outside the initial window are absent from the server HTML. Every one
 * of them is still reachable — and indexable — through /tours and /cruises,
 * which the sitemap lists; the rail is a shortcut, not the only path in.
 */
export function ExperienceCarousel({
  slides,
  previousLabel,
  nextLabel,
  overscan = MAX_VISIBLE,
}: ExperienceCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ align: "start", containScroll: "trimSnaps" })
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)
  const [index, setIndex] = useState(0)

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setCanPrev(emblaApi.canScrollPrev())
    setCanNext(emblaApi.canScrollNext())
    setIndex(emblaApi.selectedScrollSnap())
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

  const [start, end] = useMemo(
    () => [Math.max(0, index - overscan), Math.min(slides.length, index + MAX_VISIBLE + overscan)],
    [index, overscan, slides.length],
  )

  if (slides.length === 0) return null

  return (
    <div className="relative">
      {/* Bleeds to the screen edge on mobile so a partially visible next card
          hints the rail is draggable. */}
      <div className="-mx-4 overflow-hidden px-4 sm:mx-0 sm:px-0" ref={emblaRef}>
        <div className="flex gap-6">
          {slides.map((slide, i) => (
            <div
              key={slide.key}
              className="min-w-0 flex-[0_0_82%] sm:flex-[0_0_48%] lg:flex-[0_0_31.5%] xl:flex-[0_0_23.5%]"
            >
              {i >= start && i < end ? slide.node : null}
            </div>
          ))}
        </div>
      </div>

      {/* Phones swipe; the arrows are for pointers (lg and up). */}
      <div className="mt-5 hidden justify-end gap-2 lg:flex">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="rounded-full"
          aria-label={previousLabel}
          disabled={!canPrev}
          onClick={() => emblaApi?.scrollPrev()}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="rounded-full"
          aria-label={nextLabel}
          disabled={!canNext}
          onClick={() => emblaApi?.scrollNext()}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  )
}
