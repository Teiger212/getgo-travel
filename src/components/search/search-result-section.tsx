import { ArrowRight } from "lucide-react"
import { getTranslations } from "next-intl/server"
import { GROUP_LABEL_KEY } from "@/components/search/group-labels"
import { HighlightedText } from "@/components/search/highlighted-text"
import { ProductCard, type ProductCardData } from "@/components/shared/product-card"
import { Link } from "@/i18n/navigation"
import { getBestForLabels } from "@/lib/best-for-labels"
import { type SearchGroup, searchHref } from "@/lib/search"

interface SearchResultSectionProps {
  group: SearchGroup
  query: string
  cardsById: Map<string, ProductCardData>
  fromLabel: string
  perGuestLabel: string
  viewLabel: string
}

const CARD_HREF = { cruise: "/cruises", tour: "/tours" } as const

const GRID_CLASS = "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7"

/**
 * One content kind's results. Cruises and tours get the same photo card the
 * listing pages use — a traveler should not have to re-learn what a result
 * looks like just because they arrived via search. Guides and posts are
 * editorial, so they read as a text list rather than pretending to be products.
 */
export async function SearchResultSection({
  group,
  query,
  cardsById,
  fromLabel,
  perGuestLabel,
  viewLabel,
}: SearchResultSectionProps) {
  const [t, tc] = await Promise.all([getTranslations("search"), getTranslations("common")])
  const heading = t(GROUP_LABEL_KEY[group.kind])
  const isProduct = group.kind === "cruise" || group.kind === "tour"

  return (
    <section aria-labelledby={`search-group-${group.kind}`}>
      <h2
        id={`search-group-${group.kind}`}
        className="mb-5 flex items-baseline gap-2 text-xl font-semibold text-foreground"
      >
        {heading}
        <span className="text-base font-normal tabular-nums text-muted-foreground">
          {group.total}
        </span>
      </h2>

      {isProduct ? (
        <div className={GRID_CLASS}>
          {group.hits.map((hit) => {
            const card = cardsById.get(hit.doc.id)
            if (!card) return null
            return (
              <ProductCard
                key={hit.doc.id}
                item={card}
                href={CARD_HREF[group.kind as "cruise" | "tour"]}
                fromLabel={fromLabel}
                perGuestLabel={perGuestLabel}
                viewLabel={viewLabel}
                bestForLabels={getBestForLabels(tc)}
              />
            )
          })}
        </div>
      ) : (
        <ul className="flex flex-col divide-y border-y">
          {group.hits.map((hit) => (
            <li key={hit.doc.id}>
              <Link
                href={searchHref(hit.doc)}
                className="group flex items-center gap-4 py-4 transition-colors hover:bg-secondary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-foreground">
                    <HighlightedText text={hit.doc.title} query={query} />
                  </span>
                  {hit.doc.summary && (
                    <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">
                      {hit.doc.summary}
                    </span>
                  )}
                </span>
                <ArrowRight
                  className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
