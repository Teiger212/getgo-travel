"use client"

import { Camera, Images } from "lucide-react"
import dynamic from "next/dynamic"
import Image from "next/image"
import { useState } from "react"
import type { ImageLightboxLabels } from "@/components/shared/image-lightbox"
import type { GalleryImage } from "@/lib/sanity-mappers"
import { cn } from "@/lib/utils"

// Same trade-off as the v1 gallery: the mosaic is what LCP measures, so the
// lightbox chunk (framer-motion + Radix Dialog) only loads once it is needed.
const ImageLightbox = dynamic(
  () => import("@/components/shared/image-lightbox").then((m) => ({ default: m.ImageLightbox })),
  { ssr: false },
)

interface GalleryMosaicProps {
  images: GalleryImage[]
  labels: ImageLightboxLabels & {
    /** "+{count} more" — used on the last visible tile. */
    morePhotos: string
    viewAllPhotos: string
    photoCounter: string
  }
}

/**
 * 5-tile mosaic: one hero spanning both rows plus four secondary tiles.
 * Below `lg` only the hero renders, as a 2:1 band — the small tiles are
 * unreadable at phone width and the lightbox covers the rest.
 */
export function GalleryMosaic({ images, labels }: GalleryMosaicProps) {
  const [open, setOpen] = useState(false)
  const [hasOpened, setHasOpened] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  if (images.length === 0) return null

  const openAt = (index: number) => {
    setActiveIndex(index)
    setHasOpened(true)
    setOpen(true)
  }

  const tiles = images.slice(0, 5)
  const hidden = images.length - tiles.length

  return (
    <>
      <div className="grid h-[260px] grid-cols-1 gap-2 sm:h-[320px] lg:h-[390px] lg:grid-cols-[2fr_1fr_1fr] lg:grid-rows-2">
        {tiles.map((image, index) => {
          const isHero = index === 0
          // The last rendered tile carries the "+N" overlay when the album is
          // longer than the mosaic.
          const isOverflowTile = hidden > 0 && index === tiles.length - 1

          return (
            <button
              key={image.url}
              type="button"
              onClick={() => openAt(index)}
              className={cn(
                "group relative overflow-hidden rounded-xl bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none",
                isHero ? "lg:row-span-2" : "hidden lg:block",
              )}
              aria-label={isOverflowTile ? labels.viewAllPhotos : labels.viewFullGallery}
            >
              <Image
                src={image.url}
                alt={image.alt}
                fill
                sizes={isHero ? "(min-width: 1024px) 50vw, 100vw" : "25vw"}
                placeholder={image.lqip ? "blur" : undefined}
                blurDataURL={image.lqip ?? undefined}
                priority={isHero}
                className={cn(
                  "object-cover transition-transform duration-300 motion-reduce:transition-none",
                  isHero ? "group-hover:scale-[1.02]" : "group-hover:scale-[1.04]",
                )}
              />

              {isHero && (
                <span className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-lg bg-card/95 px-2.5 py-1.5 text-xs font-semibold text-foreground shadow-sm">
                  <Camera className="size-3.5" aria-hidden="true" />
                  {labels.photoCounter}
                </span>
              )}

              {isOverflowTile && (
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-ink/55 text-primary-foreground transition-colors group-hover:bg-ink/65">
                  <Images className="size-5" aria-hidden="true" />
                  <span className="text-xl font-extrabold">+{hidden}</span>
                  <span className="text-[11px] font-semibold tracking-wider uppercase">
                    {labels.viewAllPhotos}
                  </span>
                </span>
              )}
            </button>
          )
        })}
      </div>

      {hasOpened && (
        <ImageLightbox
          open={open}
          onOpenChange={setOpen}
          images={images}
          activeIndex={activeIndex}
          setActiveIndex={setActiveIndex}
          labels={labels}
        />
      )}
    </>
  )
}
