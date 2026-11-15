import Image from "next/image"
import { urlFor } from "@/sanity/lib/image"

type TripMapProps = {
  /** Sanity image with the projected `lqip` and `dimensions`. */
  map: {
    asset?: unknown
    alt?: string | null
    lqip?: string | null
    dimensions?: { width?: number | null; height?: number | null } | null
  }
  heading: string
  /** Alt text when the editor left the map's own alt empty. */
  fallbackAlt: string
}

/** Route map in the Overview — a tour's trip map or a cruise's route map. */
export function TripMap({ map, heading, fallbackAlt }: TripMapProps) {
  if (!map.asset) return null

  return (
    <>
      <h2 className="mt-8 font-serif text-2xl font-semibold tracking-tight text-foreground">
        {heading}
      </h2>
      <Image
        src={urlFor(map).width(1600).auto("format").quality(80).url()}
        alt={map.alt || fallbackAlt}
        width={map.dimensions?.width ?? 1600}
        height={map.dimensions?.height ?? 1100}
        placeholder={map.lqip ? "blur" : "empty"}
        blurDataURL={map.lqip as string | undefined}
        sizes="(max-width: 1024px) 100vw, 780px"
        className="mt-4 h-auto w-full rounded-xl border"
      />
    </>
  )
}
