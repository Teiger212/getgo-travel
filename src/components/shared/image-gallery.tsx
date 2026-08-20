"use client"

import { Expand, Images } from "lucide-react"
import dynamic from "next/dynamic"
import Image from "next/image"
import { useEffect, useMemo, useState } from "react"
import type { GalleryImage } from "@/lib/sanity-mappers"

// The lightbox pulls in framer-motion + Radix Dialog. Load that chunk only
// after first hydration, keeping the grid (which is what LCP sees) lean.
const ImageLightbox = dynamic(
  () => import("./image-lightbox").then((m) => ({ default: m.ImageLightbox })),
  { ssr: false },
)

interface ImageGalleryLabels {
  morePhotos: string
  viewAllPhotos: string
  viewFullGallery: string
  closeGallery: string
  previousImage: string
  nextImage: string
  goToImage: string
}

interface ImageGalleryProps {
  images: GalleryImage[]
  labels: ImageGalleryLabels
}

export function ImageGallery({ images, labels }: ImageGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  // Track whether the lightbox has ever been opened so we only mount the
  // dynamic component (and its chunk fetch) when the user actually needs it.
  const [hasOpened, setHasOpened] = useState(false)
  // Index (into `images`) currently shown in the large hero slot. Closing the
  // lightbox promotes whatever the traveler was looking at into that slot.
  const [mainIndex, setMainIndex] = useState(0)
  // Warm the full-size variants once the page is idle so opening the lightbox
  // — and stepping through it — never waits on a network round trip.
  const [preload, setPreload] = useState(false)

  useEffect(() => {
    if (images.length === 0) return
    const idle = window.requestIdleCallback
    if (idle) {
      const id = idle(() => setPreload(true), { timeout: 3000 })
      return () => window.cancelIdleCallback?.(id)
    }
    const id = window.setTimeout(() => setPreload(true), 1500)
    return () => window.clearTimeout(id)
  }, [images.length])

  // Display order = hero first, remaining images in their original order.
  const order = useMemo(
    () => [mainIndex, ...images.map((_, i) => i).filter((i) => i !== mainIndex)],
    [images, mainIndex],
  )

  const openAt = (index: number) => {
    setActiveIndex(index)
    setLightboxOpen(true)
    setHasOpened(true)
  }

  const handleOpenChange = (open: boolean) => {
    setLightboxOpen(open)
    if (!open) setMainIndex(activeIndex)
  }

  if (images.length === 0) return null

  const mainImage = images[order[0]]
  const thumbOrder = order.slice(1, 5)
  const remainingCount = images.length - 5

  return (
    <>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-4 md:grid-rows-2">
        <button
          type="button"
          className="group relative aspect-[4/3] cursor-pointer overflow-hidden rounded-xl md:col-span-2 md:row-span-2 md:aspect-auto"
          onClick={() => openAt(order[0])}
          aria-label={labels.viewFullGallery}
        >
          <Image
            key={mainImage.url}
            src={mainImage.url}
            alt={mainImage.alt}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, 50vw"
            priority
            {...(mainImage.lqip ? { placeholder: "blur", blurDataURL: mainImage.lqip } : {})}
          />
          <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/10" />
          <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
            <Images className="size-3.5" aria-hidden="true" />
            {order[0] + 1} / {images.length}
          </div>
        </button>

        {thumbOrder.map((imageIndex, i) => {
          const img = images[imageIndex]
          const isLastThumb = i === thumbOrder.length - 1
          const showOverlay = isLastThumb && remainingCount > 0
          return (
            <button
              type="button"
              key={img.url}
              className="group relative hidden aspect-[4/3] cursor-pointer overflow-hidden rounded-xl md:block"
              onClick={() => openAt(imageIndex)}
              aria-label={
                showOverlay
                  ? labels.viewAllPhotos.replace("{count}", String(images.length))
                  : labels.goToImage.replace("{number}", String(imageIndex + 1))
              }
            >
              <Image
                src={img.url}
                alt={img.alt}
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-105"
                sizes="25vw"
                {...(img.lqip ? { placeholder: "blur", blurDataURL: img.lqip } : {})}
              />
              <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/10" />
              {showOverlay && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-black/45 text-white transition-colors group-hover:bg-black/55">
                  <span className="text-2xl font-semibold leading-none">+{remainingCount}</span>
                  <span className="text-[11px] font-medium uppercase tracking-wide">
                    {labels.viewAllPhotos.replace("{count}", String(images.length))}
                  </span>
                </div>
              )}
            </button>
          )
        })}

        <button
          type="button"
          className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-muted py-3 text-sm font-medium text-muted-foreground md:hidden"
          onClick={() => openAt(order[0])}
        >
          <Expand className="size-4" />
          {labels.viewAllPhotos.replace("{count}", String(images.length))}
        </button>
      </div>

      {/* Off-screen warm-up: same `sizes` as the lightbox slides, so the browser
          picks — and caches — the exact srcset candidate the lightbox will use. */}
      {preload && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 -z-10 size-px overflow-hidden opacity-0"
        >
          {images.map((img) => (
            <div key={img.url} className="relative size-px">
              <Image src={img.url} alt="" fill sizes="100vw" loading="eager" />
            </div>
          ))}
        </div>
      )}

      {/* Mount the lightbox only after first open — keeps Radix Dialog's close
          animation intact across subsequent toggles. */}
      {hasOpened && (
        <ImageLightbox
          open={lightboxOpen}
          onOpenChange={handleOpenChange}
          images={images}
          activeIndex={activeIndex}
          setActiveIndex={setActiveIndex}
          labels={labels}
        />
      )}
    </>
  )
}
