import { ArrowRight, CalendarDays, MapPin, Star } from "lucide-react"
import Image from "next/image"
import type { ReactNode } from "react"
import { ProductCardBadgeLabel } from "@/components/shared/product-card-badge-label"
import { ProductCardCruiseAreaLabel } from "@/components/shared/product-card-cruise-area-label"
import { ProductCardDuration } from "@/components/shared/product-card-duration"
import { ProductCardLocationLabel } from "@/components/shared/product-card-location-label"
import { ProductCardPriceOnRequest } from "@/components/shared/product-card-price-on-request"
import { SaveButton } from "@/components/shortlist/save-button"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Link } from "@/i18n/navigation"

export interface ProductCardData {
  /** Sanity _id — required for shortlist save affordance. */
  id: string
  /** Discriminator for shortlist + analytics. */
  productType: "cruise" | "tour"
  name: string
  slug: string
  imageUrl: string
  lqip?: string
  durationDays: number
  durationNights?: number | null
  price: number
  rating?: number
  reviewCount?: number
  description: string
  /** Canonical badge enum ID (e.g. "bestSeller"); localized by ProductCardBadgeLabel. */
  badge?: string
  highlights?: string[]
  /** Raw region ID (e.g. "halong"), translated in the render subcomponent. Tours. */
  regionId?: string
  /** Raw embarkation area string (e.g. "Lan Ha Bay"). Takes precedence over regionId. Cruises. */
  cruiseArea?: string
  bestFor?: string[]
}

interface ProductCardProps {
  item: ProductCardData
  href: string
  meta?: ReactNode
  fromLabel: string
  perGuestLabel: string
  viewLabel?: string
  bestForLabels?: Record<string, string>
  /** Mark the image as LCP priority. Set on the first row (typically first 3) of a catalogue grid. */
  priority?: boolean
}

const chipClass =
  "inline-flex items-center gap-1.5 rounded-full border border-border/70 px-2.5 py-1 text-xs font-medium text-muted-foreground"

export function ProductCard({
  item,
  href,
  meta,
  fromLabel,
  perGuestLabel,
  viewLabel,
  bestForLabels,
  priority,
}: ProductCardProps) {
  // Always the detail page — pricing questions get answered by the booking
  // rail there, not by bouncing the traveler straight to /contact.
  const cardHref = `${href}/${item.slug}`

  const locationNode = item.cruiseArea ? (
    <ProductCardCruiseAreaLabel cruiseArea={item.cruiseArea} />
  ) : item.regionId ? (
    <ProductCardLocationLabel regionId={item.regionId} />
  ) : null

  return (
    <Link href={cardHref} data-testid="product-card" className="group block h-full">
      <Card className="flex h-full flex-col gap-0 overflow-hidden py-0 transition-all duration-300 hover:shadow-lg motion-safe:hover:-translate-y-1">
        <div className="relative aspect-[16/10] overflow-hidden">
          <Image
            src={item.imageUrl}
            alt={item.name || ""}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            priority={priority}
            {...(item.lqip ? { placeholder: "blur" as const, blurDataURL: item.lqip } : {})}
          />
          <SaveButton
            product={{
              id: item.id,
              slug: item.slug,
              productType: item.productType,
              name: item.name,
            }}
            surface="card"
          />
          {item.badge && (
            <Badge className="absolute left-3 top-3 bg-primary text-primary-foreground">
              <ProductCardBadgeLabel badge={item.badge} />
            </Badge>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2.5 p-4">
          <div className="flex flex-wrap gap-1.5">
            <span className={chipClass}>
              <CalendarDays className="size-3.5" />
              <ProductCardDuration days={item.durationDays} nights={item.durationNights} />
            </span>
            {locationNode && (
              <span className={chipClass}>
                <MapPin className="size-3.5" />
                {locationNode}
              </span>
            )}
            {item.rating != null && item.rating > 0 && (
              <span className={chipClass}>
                <Star className="size-3.5 fill-golden-hour text-golden-hour" />
                {item.rating}
                {item.reviewCount != null && ` (${item.reviewCount})`}
              </span>
            )}
            {meta}
          </div>

          {item.bestFor && item.bestFor.length > 0 && bestForLabels && (
            <div className="flex flex-wrap gap-1.5">
              {item.bestFor.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-full border border-primary/20 bg-primary/[0.07] px-2.5 py-1 text-xs font-medium text-primary-strong"
                >
                  {bestForLabels[tag] ?? tag}
                </span>
              ))}
            </div>
          )}

          <h3 className="line-clamp-2 text-base font-semibold leading-snug text-foreground">
            {item.name}
          </h3>

          <div className="mt-auto flex items-center justify-between gap-3 pt-3">
            {item.price > 0 ? (
              <div className="min-w-0 self-end">
                <span className="block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  {fromLabel}
                </span>
                <span className="text-lg font-bold text-primary-strong">${item.price}</span>
                <span className="text-xs text-muted-foreground"> {perGuestLabel}</span>
              </div>
            ) : (
              <ProductCardPriceOnRequest />
            )}
            {viewLabel && (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-primary/40 px-3.5 py-1.5 text-sm font-semibold text-primary-strong transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                {viewLabel}
                <ArrowRight className="size-3.5" />
              </span>
            )}
          </div>
        </div>
      </Card>
    </Link>
  )
}
