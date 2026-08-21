import { MapPin } from "lucide-react"
import { Link } from "@/i18n/navigation"

export type PlaceChip = {
  label: string
  /** Chips link to the area listing when we have one; otherwise they stay inert. */
  href?: string
}

export function PlaceChips({ places }: { places: PlaceChip[] }) {
  if (places.length === 0) return null

  const chipClass =
    "inline-flex items-center gap-1.5 rounded-full bg-warm-sand px-3 py-1.5 text-xs font-semibold text-ink"

  return (
    <div className="flex flex-wrap gap-2">
      {places.map((place) =>
        place.href ? (
          <Link
            key={place.label}
            href={place.href}
            className={`${chipClass} transition-colors hover:bg-warm-sand/70`}
          >
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            {place.label}
          </Link>
        ) : (
          <span key={place.label} className={chipClass}>
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            {place.label}
          </span>
        ),
      )}
    </div>
  )
}
