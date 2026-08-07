import Image from "next/image"
import { getTranslations } from "next-intl/server"
import { SectionHeader } from "@/components/shared/section-header"
import { regionSquareImages } from "@/data/map-manifest"
import { tourismRegions } from "@/data/regions"
import { Link } from "@/i18n/navigation"

/**
 * Bento grid, two rows of three on desktop. Each row runs wide-narrow-narrow
 * with the wide card alternating sides (2-1-1, then 1-2-1), so the block reads
 * as an edited spread instead of a uniform tile grid. Same region data and
 * images as the explore-page carousel (src/components/explore/region-carousel.tsx).
 */
/** Column spans on a 4-column grid, cycling every 6 cards. */
const DESKTOP_SPANS = [
  "lg:col-span-2",
  "lg:col-span-1",
  "lg:col-span-1",
  "lg:col-span-1",
  "lg:col-span-2",
  "lg:col-span-1",
]

export async function DestinationsSection() {
  const t = await getTranslations("explore")
  const tHome = await getTranslations("home")

  const regions = tourismRegions.filter((region) => regionSquareImages[region.id]).slice(0, 6)

  if (regions.length === 0) return <></>

  return (
    <section>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title={tHome("destinationsTitle")}
          subtitle={tHome("destinationsDescription")}
          centered
        />

        <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:auto-rows-[22rem] lg:grid-cols-4">
          {regions.map((region, index) => {
            const thumb = regionSquareImages[region.id]
            const span = DESKTOP_SPANS[index % DESKTOP_SPANS.length]

            return (
              <Link
                key={region.id}
                href={region.href}
                className={`group relative aspect-square overflow-hidden rounded-xl lg:aspect-auto lg:h-full ${span}`}
              >
                <Image
                  src={thumb.src}
                  alt={t(`region_${region.id}`)}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  placeholder="blur"
                  blurDataURL={thumb.lqip}
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 50vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-black/15" />
                <div className="absolute inset-0 flex items-center justify-center p-4">
                  {/* Raised shadow stack, not a heavier scrim — photo stays readable. */}
                  <h3 className="text-raised-strong text-center text-xl font-extrabold uppercase tracking-tight text-white transition-transform duration-500 group-hover:scale-[1.03] sm:text-2xl lg:text-4xl">
                    {t(`region_${region.id}`)}
                  </h3>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
