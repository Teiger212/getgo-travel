"use client"

import { ChevronDown, Hotel, Info, Maximize2, Minimize2, Utensils } from "lucide-react"
import Image from "next/image"
import { useState } from "react"
import { ImageLightbox, type ImageLightboxLabels } from "@/components/shared/image-lightbox"
import type { ProductItineraryDay } from "@/components/shared/product-itinerary"
import type { GalleryImage } from "@/lib/sanity-mappers"
import { cn } from "@/lib/utils"

/** Thumbnail tile. `url` is the strip-sized render, `full` the lightbox one. */
export type DayThumb = {
  url: string
  full: string
  alt: string
  lqip?: string
}

export type DayByDayDay = ProductItineraryDay & {
  /** Photo strip for this day. Empty when the trip has no photos to spare. */
  thumbs?: DayThumb[]
}

export type DayByDayLabels = {
  heading: string
  /** One-line reassurance under the heading. */
  intro: string
  expandAll: string
  collapseAll: string
  dayLabel: string
  /** "+{count} photos" style overlay on the last thumbnail. */
  morePhotos: string
  /** Screen-reader prefix for the meals line. */
  mealsLabel: string
}

type DayByDayProps = {
  days: DayByDayDay[]
  labels: DayByDayLabels
  lightboxLabels: ImageLightboxLabels
}

/** Tiles shown before the "+N" overlay takes over the last slot. */
const THUMB_LIMIT = 4

function PhotoStrip({
  thumbs,
  moreLabel,
  onOpen,
}: {
  thumbs: DayThumb[]
  moreLabel: string
  onOpen: (images: GalleryImage[], index: number) => void
}) {
  if (thumbs.length === 0) return null

  const visible = thumbs.slice(0, THUMB_LIMIT)
  const overflow = thumbs.length - THUMB_LIMIT
  const images: GalleryImage[] = thumbs.map((thumb) => ({
    url: thumb.full,
    alt: thumb.alt,
    ...(thumb.lqip ? { lqip: thumb.lqip } : {}),
  }))

  return (
    <div
      className={cn(
        "grid gap-2",
        visible.length === 1
          ? "grid-cols-1 sm:max-w-[280px]"
          : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4",
      )}
    >
      {visible.map((thumb, index) => {
        const isLast = index === visible.length - 1 && overflow > 0
        return (
          <button
            key={thumb.url}
            type="button"
            onClick={() => onOpen(images, index)}
            className="group relative aspect-[4/3] w-full overflow-hidden rounded-[9px] bg-muted"
          >
            <Image
              src={thumb.url}
              alt={thumb.alt}
              fill
              sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 190px"
              className="object-cover transition-transform duration-200 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              {...(thumb.lqip ? { placeholder: "blur" as const, blurDataURL: thumb.lqip } : {})}
            />
            {isLast && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-sm font-semibold text-white">
                +{overflow}
                <span className="sr-only"> {moreLabel}</span>
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/**
 * Narrative first, then the run of the day as a bulleted list with the time as
 * a bold lead-in. `whitespace-pre-line` preserves CMS line breaks.
 */
function DayPanel({
  day,
  labels,
  onOpen,
}: {
  day: DayByDayDay
  labels: DayByDayLabels
  onOpen: (images: GalleryImage[], index: number) => void
}) {
  const activities = day.activities ?? []

  return (
    <div className="flex flex-col gap-4 pt-1 pb-6">
      {day.description && (
        <p className="text-[14.5px] leading-[1.75] whitespace-pre-line text-muted-foreground">
          {day.description}
        </p>
      )}

      {activities.length > 0 && (
        <ul className="flex flex-col gap-2.5">
          {activities.map((activity, i) => (
            <li
              key={`${activity.time ?? i}-${activity.activity ?? i}`}
              className="flex items-start gap-2.5 text-[14.5px] leading-[1.75] whitespace-pre-line text-muted-foreground"
            >
              <span
                className="mt-[9px] size-1.5 shrink-0 rounded-full bg-primary/50"
                aria-hidden="true"
              />
              <span>
                {activity.time && (
                  <b className="font-semibold text-foreground tabular-nums">{activity.time} </b>
                )}
                {activity.activity}
              </span>
            </li>
          ))}
        </ul>
      )}

      {(day.meals || day.accommodation) && (
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
          {day.meals && (
            <span className="flex items-center gap-1.5">
              <Utensils className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="sr-only">{labels.mealsLabel}: </span>
              {day.meals}
            </span>
          )}
          {day.accommodation && (
            <span className="flex items-center gap-1.5">
              <Hotel className="size-3.5 shrink-0" aria-hidden="true" />
              {day.accommodation}
            </span>
          )}
        </div>
      )}

      <PhotoStrip thumbs={day.thumbs ?? []} moreLabel={labels.morePhotos} onOpen={onOpen} />
    </div>
  )
}

/**
 * Spec 2.7 "Day by day" — bordered section, one collapsed row per day behind a
 * "DAY N" pill, opening to the narrative, the run of the day, and a photo strip.
 */
export function DayByDay({ days, labels, lightboxLabels }: DayByDayProps) {
  // Day 1 open, the rest collapsed — a 12-day itinerary otherwise buries every
  // section below it under a wall of hour-by-hour rows.
  const [openDays, setOpenDays] = useState<number[]>(days.length > 0 ? [0] : [])
  const [lightboxImages, setLightboxImages] = useState<GalleryImage[]>([])
  const [lightboxIndex, setLightboxIndex] = useState(0)

  if (days.length === 0) return null

  const allOpen = openDays.length === days.length
  const toggleAll = () => setOpenDays(allOpen ? [] : days.map((_, i) => i))
  const toggleDay = (index: number) =>
    setOpenDays((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index],
    )
  const openLightbox = (images: GalleryImage[], index: number) => {
    setLightboxIndex(index)
    setLightboxImages(images)
  }
  const ToggleIcon = allOpen ? Minimize2 : Maximize2

  return (
    <div className="rounded-[14px] border px-4 py-1.5 sm:px-[22px]">
      <div className="flex items-center justify-between gap-4 py-3.5">
        <h2 className="font-serif text-xl font-semibold tracking-tight text-foreground">
          {labels.heading}
        </h2>
        <button
          type="button"
          onClick={toggleAll}
          className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-primary-strong"
        >
          <ToggleIcon className="size-3.5" aria-hidden="true" />
          {allOpen ? labels.collapseAll : labels.expandAll}
        </button>
      </div>

      <p className="flex items-start gap-2 pb-3.5 text-xs leading-[1.6] text-muted-foreground">
        <Info className="mt-px size-4 shrink-0 text-primary-strong" aria-hidden="true" />
        {labels.intro}
      </p>

      {days.map((day, index) => {
        const number = day.dayNumber ?? index + 1
        const isOpen = openDays.includes(index)
        const panelId = `v2-day-by-day-panel-${index}`

        return (
          <div
            key={day.dayNumber ?? index}
            className={cn("border-t border-dashed", index === 0 && "border-t-0")}
          >
            <button
              type="button"
              onClick={() => toggleDay(index)}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="flex w-full items-center gap-3 py-3.5 text-left"
            >
              <span className="shrink-0 rounded-md bg-primary/10 px-2.5 py-1 text-[10.5px] font-extrabold tracking-[0.11em] text-primary-strong uppercase tabular-nums">
                {labels.dayLabel} {number}
              </span>
              <span className="min-w-0 flex-1 text-[15px] font-bold text-foreground">
                {day.title}
              </span>
              <ChevronDown
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
                  isOpen && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>

            {isOpen && (
              <div id={panelId}>
                <DayPanel day={day} labels={labels} onOpen={openLightbox} />
              </div>
            )}
          </div>
        )
      })}

      <ImageLightbox
        open={lightboxImages.length > 0}
        onOpenChange={(open) => {
          if (!open) setLightboxImages([])
        }}
        images={lightboxImages}
        activeIndex={lightboxIndex}
        setActiveIndex={setLightboxIndex}
        labels={lightboxLabels}
      />
    </div>
  )
}
