"use client"

import {
  BedDouble,
  Check,
  ChevronDown,
  Clock,
  DoorOpen,
  Eye,
  Hotel,
  type LucideIcon,
  MapPin,
  Ruler,
  Star,
  Users,
  Utensils,
} from "lucide-react"
import Image from "next/image"
import { useSearchParams } from "next/navigation"
import { useState } from "react"
import { ImageLightbox, type ImageLightboxLabels } from "@/components/shared/image-lightbox"
import type { ProductItineraryDay } from "@/components/shared/product-itinerary"
import { Button } from "@/components/ui/button"
import { usePathname, useRouter } from "@/i18n/navigation"
import type { GalleryImage } from "@/lib/sanity-mappers"
import { cn } from "@/lib/utils"

/** Icons cannot cross the server/client boundary as props, so the server sends
    a name and this map resolves the component here. */
const META_ICONS = {
  duration: Clock,
  groupSize: Users,
  area: MapPin,
  size: Ruler,
  guests: Users,
  bed: BedDouble,
  view: Eye,
  balcony: DoorOpen,
} satisfies Record<string, LucideIcon>

export type DetailsMeta = {
  icon: keyof typeof META_ICONS
  label: string
}

/** Thumbnail tile. `url` is the grid-sized render, `full` the lightbox one. */
export type DetailsThumb = {
  url: string
  full: string
  alt: string
  lqip?: string
}

export type DetailsItinerary = {
  title: string
  meta: DetailsMeta[]
  highlight?: string | null
  days: ProductItineraryDay[]
  thumbs: DetailsThumb[]
}

export type DetailsCabin = {
  name: string
  subtitle?: string | null
  description?: string | null
  meta: DetailsMeta[]
  amenities: string[]
  price?: number | null
  isPopular?: boolean
  thumbs: DetailsThumb[]
}

export type DetailsLabels = {
  heading: string
  collapseAll: string
  expandAll: string
  dayLabel: string
  whatYoullDo: string
  highlight: string
  /** Cabin-only labels — omitted on pages without priced variants (tours). */
  cabinDetails?: string
  from?: string
  perGuest?: string
  mostPopular?: string
  select?: string
  /** The Select button once this cabin is the chosen one. */
  selected?: string
  /** "+{count} photos" style overlay on the last thumbnail. */
  morePhotos: string
}

type DetailsAccordionProps = {
  itinerary?: DetailsItinerary | null
  cabins?: DetailsCabin[]
  labels: DetailsLabels
  lightboxLabels: ImageLightboxLabels
}

/** Tiles shown before the "+N" overlay takes over the last slot. */
const THUMB_LIMIT = 4

function MetaStrip({ meta }: { meta: DetailsMeta[] }) {
  if (meta.length === 0) return null
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 rounded-[10px] bg-primary/5 px-3.5 py-2.5 text-xs text-muted-foreground">
      {meta.map(({ icon, label }) => {
        const Icon = META_ICONS[icon]
        return (
          <span key={`${icon}-${label}`} className="flex items-center gap-1.5">
            <Icon className="size-3.5 shrink-0 text-primary-strong" aria-hidden="true" />
            <b className="font-semibold text-foreground">{label}</b>
          </span>
        )
      })}
    </div>
  )
}

function ThumbRow({
  thumbs,
  moreLabel,
  onOpen,
}: {
  thumbs: DetailsThumb[]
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
        "mt-4 grid gap-2",
        visible.length === 1 ? "grid-cols-1 sm:max-w-[280px]" : "grid-cols-2 lg:grid-cols-4",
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
              sizes="(max-width: 1024px) 45vw, 180px"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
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

function ItineraryBody({
  itinerary,
  labels,
  onOpen,
}: {
  itinerary: DetailsItinerary
  labels: DetailsLabels
  onOpen: (images: GalleryImage[], index: number) => void
}) {
  // Day 1 open, the rest collapsed — a 3-day itinerary otherwise buries the
  // cabin items below it under a wall of hour-by-hour activity rows.
  const [openDays, setOpenDays] = useState<number[]>([0])
  const toggleDay = (index: number) =>
    setOpenDays((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index],
    )

  return (
    <>
      <MetaStrip meta={itinerary.meta} />

      {itinerary.highlight && (
        <div className="mt-3 rounded-[11px] bg-warm-sand px-4 py-3.5">
          <p className="text-[10.5px] font-extrabold tracking-[0.11em] text-golden-hour uppercase">
            {labels.highlight}
          </p>
          <p className="mt-1.5 text-[13.5px] leading-[1.7] text-ink italic">
            {itinerary.highlight}
          </p>
        </div>
      )}

      <p className="mt-4 text-[10.5px] font-extrabold tracking-[0.11em] text-muted-foreground uppercase">
        {labels.whatYoullDo}
      </p>

      <div className="mt-2.5 divide-y divide-dashed border-y border-dashed">
        {itinerary.days.map((day, index) => {
          const number = day.dayNumber ?? index + 1
          const isOpen = openDays.includes(index)
          const panelId = `v2-itinerary-day-${index}`
          return (
            <div key={day.dayNumber ?? index} className="py-3">
              <button
                type="button"
                onClick={() => toggleDay(index)}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="flex w-full items-center justify-between gap-3 text-left"
              >
                <span className="text-[13.5px] font-semibold text-foreground">
                  {labels.dayLabel} {number}
                  {day.title ? `: ${day.title}` : ""}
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
                  {day.description && (
                    <p className="mt-1.5 text-[13.5px] leading-[1.6] text-muted-foreground">
                      {day.description}
                    </p>
                  )}

                  {day.activities && day.activities.length > 0 && (
                    <ul className="mt-2 space-y-2">
                      {day.activities.map((activity, i) => (
                        <li
                          key={`${activity.time ?? i}-${activity.activity ?? i}`}
                          className="flex items-start gap-3 text-[13.5px] leading-[1.6] text-muted-foreground"
                        >
                          <span className="mt-px w-12 shrink-0 text-xs font-semibold text-foreground tabular-nums">
                            {activity.time}
                          </span>
                          <span>{activity.activity}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {(day.meals || day.accommodation) && (
                    <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
                      {day.meals && (
                        <span className="flex items-center gap-1.5">
                          <Utensils className="size-3.5" aria-hidden="true" />
                          {day.meals}
                        </span>
                      )}
                      {day.accommodation && (
                        <span className="flex items-center gap-1.5">
                          <Hotel className="size-3.5" aria-hidden="true" />
                          {day.accommodation}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <ThumbRow thumbs={itinerary.thumbs} moreLabel={labels.morePhotos} onOpen={onOpen} />
    </>
  )
}

function CabinBody({
  cabin,
  labels,
  onOpen,
  isSelected,
  onSelect,
}: {
  cabin: DetailsCabin
  labels: DetailsLabels
  onOpen: (images: GalleryImage[], index: number) => void
  isSelected: boolean
  onSelect: () => void
}) {
  return (
    <>
      {/* Cabin facts replace the itinerary's trip meta — the reference page
          repeats "2 days / hotel pick-up" on every cabin, which says nothing
          about the cabin. */}
      <MetaStrip meta={cabin.meta} />

      {cabin.description && (
        <p className="mt-3 text-[13.5px] leading-[1.6] text-muted-foreground">
          {cabin.description}
        </p>
      )}

      {cabin.amenities.length > 0 && (
        <>
          <p className="mt-4 text-[10.5px] font-extrabold tracking-[0.11em] text-muted-foreground uppercase">
            {labels.cabinDetails}
          </p>
          <ul className="mt-2.5 grid gap-x-8 gap-y-2 sm:grid-cols-2">
            {cabin.amenities.map((amenity) => (
              <li
                key={amenity}
                className="flex items-start gap-2 text-[13.5px] leading-[1.6] text-muted-foreground"
              >
                <span
                  className="mt-[7px] size-1.5 shrink-0 rounded-full bg-primary/60"
                  aria-hidden="true"
                />
                <span>{amenity}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <ThumbRow thumbs={cabin.thumbs} moreLabel={labels.morePhotos} onOpen={onOpen} />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {(cabin.price ?? 0) > 0 && (
          <p className="flex items-baseline gap-1.5">
            <span className="text-xs text-muted-foreground">{labels.from}</span>
            <span className="text-xl font-bold text-primary">${cabin.price}</span>
            <span className="text-xs text-muted-foreground">{labels.perGuest}</span>
          </p>
        )}
        <Button
          size="sm"
          variant={isSelected ? "outline" : "default"}
          aria-pressed={isSelected}
          onClick={onSelect}
          className={cn(
            isSelected &&
              "border-primary bg-primary/5 text-primary-strong hover:bg-primary/10 hover:text-primary-strong",
          )}
        >
          {isSelected && <Check aria-hidden="true" />}
          {isSelected ? labels.selected : labels.select}
        </Button>
      </div>
    </>
  )
}

/**
 * Spec §5.6 "Details" group: one bordered accordion holding the itinerary as
 * item 01 and every cabin type after it, each behind an index badge.
 */
export function DetailsAccordion({
  itinerary,
  cabins = [],
  labels,
  lightboxLabels,
}: DetailsAccordionProps) {
  const items = [
    ...(itinerary && itinerary.days.length > 0
      ? [{ kind: "itinerary" as const, title: itinerary.title, itinerary }]
      : []),
    ...cabins.map((cabin) => ({ kind: "cabin" as const, title: cabin.name, cabin })),
  ]

  // Item 01 open by default; the rest closed, so the group stays scannable.
  const [openItems, setOpenItems] = useState<number[]>(items.length > 0 ? [0] : [])
  const [lightboxImages, setLightboxImages] = useState<GalleryImage[]>([])
  const [lightboxIndex, setLightboxIndex] = useState(0)

  // The chosen cabin lives in `?cabin=`, shared with the booking rail and the
  // phone's sticky bar, which price it and carry it into the enquiry. Choosing
  // stays in place: the guest has just read the cabin, so the page never
  // scrolls to it or away from it.
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const cabinParam = searchParams.get("cabin")
  const selectCabin = (name: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("cabin", name)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  if (items.length === 0) return null

  const allOpen = openItems.length === items.length
  const toggleAll = () => setOpenItems(allOpen ? [] : items.map((_, i) => i))
  const toggleItem = (index: number) =>
    setOpenItems((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index],
    )
  const openLightbox = (images: GalleryImage[], index: number) => {
    setLightboxIndex(index)
    setLightboxImages(images)
  }

  return (
    <div className="rounded-[14px] border px-4 pt-1.5 pb-5 sm:px-5">
      <div className="flex items-center justify-between gap-4 py-4">
        <h2 className="font-serif text-xl font-semibold tracking-tight text-foreground">
          {labels.heading}
        </h2>
        <button
          type="button"
          onClick={toggleAll}
          className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary-strong"
        >
          {allOpen ? labels.collapseAll : labels.expandAll}
          <ChevronDown
            className={cn("size-3.5 transition-transform duration-200", allOpen && "rotate-180")}
            aria-hidden="true"
          />
        </button>
      </div>

      {items.map((item, index) => {
        const isOpen = openItems.includes(index)
        const panelId = `v2-details-panel-${index}`

        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: open state is tracked by index, and titles can repeat
            key={`${item.kind}-${item.title}-${index}`}
            className={cn(
              "scroll-mt-[126px] border-t border-dashed pt-4",
              index === 0 ? "border-t-0 pt-0" : "mt-4",
            )}
          >
            <button
              type="button"
              onClick={() => toggleItem(index)}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="flex w-full items-center justify-between gap-3 text-left"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className="shrink-0 rounded-md bg-primary/10 px-2.5 py-1 text-[10.5px] font-bold tracking-wider text-primary-strong uppercase tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 text-base font-semibold text-foreground">
                    {item.title}
                  </span>
                  {item.kind === "cabin" && item.cabin.subtitle && (
                    <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground">
                      {item.cabin.subtitle}
                    </span>
                  )}
                </span>
                {item.kind === "cabin" && item.cabin.isPopular && (
                  <span className="hidden shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[10.5px] font-semibold text-primary-strong sm:flex">
                    <Star className="size-3 fill-current" aria-hidden="true" />
                    {labels.mostPopular}
                  </span>
                )}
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
              <div id={panelId} className="pt-3.5">
                {item.kind === "itinerary" ? (
                  <ItineraryBody itinerary={item.itinerary} labels={labels} onOpen={openLightbox} />
                ) : (
                  <CabinBody
                    cabin={item.cabin}
                    labels={labels}
                    onOpen={openLightbox}
                    isSelected={item.cabin.name === cabinParam}
                    onSelect={() => selectCabin(item.cabin.name)}
                  />
                )}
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
