"use client"

import useEmblaCarousel from "embla-carousel-react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { type ReactNode, useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"

export interface ExperienceCarouselProps {
  /** One entry per card — already server-rendered by the parent section. */
  slides: Array<{ key: string; node: ReactNode }>
  previousLabel: string
  nextLabel: string
}

/**
 * Single-row, drag-to-scroll rail of product cards. Client shell only: the
 * cards themselves are server-rendered and handed over as nodes, so there is
 * no fetch and no spinner when the rail moves.
 */
export function ExperienceCarousel({ slides, previousLabel, nextLabel }: ExperienceCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ align: "start", containScroll: "trimSnaps" })
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)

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

  if (slides.length === 0) return null

  return (
    <div className="relative">
      {/* Bleeds to the screen edge on mobile so a partially visible next card
          hints the rail is draggable. */}
      <div className="-mx-4 overflow-hidden px-4 sm:mx-0 sm:px-0" ref={emblaRef}>
        <div className="flex gap-6">
          {slides.map((slide) => (
            <div
              key={slide.key}
              className="min-w-0 flex-[0_0_82%] sm:flex-[0_0_48%] lg:flex-[0_0_31.5%] xl:flex-[0_0_23.5%]"
            >
              {slide.node}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 flex justify-end gap-2">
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
