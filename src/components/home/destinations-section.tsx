import Image from "next/image"
import { getTranslations } from "next-intl/server"
import { SectionHeader } from "@/components/shared/section-header"
import { regionSquareImages } from "@/data/map-manifest"
import { tourismRegions } from "@/data/regions"
import { Link } from "@/i18n/navigation"

/**
 * 8-item bento grid: 3-3-2 rows so the last row's two cards read as
 * "featured" without a separate layout variant. Same region data and
 * images as the explore-page carousel (src/components/explore/region-carousel.tsx).
 */
export async function DestinationsSection() {
  const t = await getTranslations("explore")
  const tHome = await getTranslations("home")

  const regions = tourismRegions.filter((region) => regionSquareImages[region.id]).slice(0, 8)

  if (regions.length === 0) return <></>

  return (
    <section>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title={tHome("destinationsTitle")}
          subtitle={tHome("destinationsDescription")}
          centered
        />

        <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
          {regions.map((region, index) => {
            const thumb = regionSquareImages[region.id]
            const isLastRow = index >= 6

            return (
              <Link
                key={region.id}
                href={region.href}
                className={`group relative aspect-square overflow-hidden rounded-xl ${
                  isLastRow ? "lg:col-span-3" : "lg:col-span-2"
                }`}
              >
                <Image
                  src={thumb.src}
                  alt={t(`region_${region.id}`)}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  placeholder="blur"
                  blurDataURL={thumb.lqip}
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center p-4">
                  <h3 className="text-center text-lg font-bold uppercase tracking-wide text-white drop-shadow-sm sm:text-xl">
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
