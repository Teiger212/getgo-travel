import { ArrowRight } from "lucide-react"
import Image from "next/image"
import { getTranslations } from "next-intl/server"
import { SectionHeader } from "@/components/shared/section-header"
import { StaggerGrid, StaggerGridItem } from "@/components/shared/stagger-grid"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { BRAND_NAME } from "@/lib/constants"
import { sanityFetch } from "@/sanity/lib/fetch"
import { urlFor } from "@/sanity/lib/image"
import { HOME_GUIDES_QUERY } from "@/sanity/lib/queries"

interface SanityHomeGuide {
  _id: string
  slug: string | null
  title: string | null
  excerpt: string | null
  mainImage: { alt?: string | null; asset?: unknown } | null
  mainImageLqip: string | null
}

interface TravelGuidesSectionProps {
  locale: string
}

/**
 * Editorial band between the reviews and the closing CTA: nine guide cards in a
 * 3 × 3 grid, then a single link into /guides. Cards stay flat — image, title,
 * excerpt — so the photography carries the section instead of card chrome.
 */
export async function TravelGuidesSection({ locale }: TravelGuidesSectionProps) {
  const [guides, tHome] = await Promise.all([
    sanityFetch<SanityHomeGuide[]>({
      query: HOME_GUIDES_QUERY,
      params: { language: locale },
      tags: ["guide"],
    }),
    getTranslations("home"),
  ])

  const cards = (guides ?? [])
    .filter((guide): guide is SanityHomeGuide & { slug: string } => Boolean(guide.slug))
    .map((guide) => ({
      _id: guide._id,
      slug: guide.slug,
      title: guide.title,
      excerpt: guide.excerpt,
      imageUrl: guide.mainImage?.asset
        ? urlFor(guide.mainImage as Parameters<typeof urlFor>[0])
            .width(640)
            .height(360)
            .auto("format")
            .quality(80)
            .url()
        : null,
      imageLqip: guide.mainImageLqip,
      imageAlt: guide.mainImage?.alt ?? null,
    }))

  if (cards.length === 0) return null

  return (
    <section>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title={tHome("travelGuidesTitle", { brandName: BRAND_NAME })}
          subtitle={tHome("travelGuidesDescription")}
          centered
        />

        <StaggerGrid className="-mx-4 mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-2 scrollbar-hide sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
          {cards.map((card) => (
            <StaggerGridItem
              key={card._id}
              className="h-full w-[82%] shrink-0 snap-start sm:w-auto sm:shrink"
            >
              <Link
                href={`/guides/${card.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {card.imageUrl && (
                  <div className="relative aspect-[16/9] overflow-hidden">
                    <Image
                      src={card.imageUrl}
                      alt={card.imageAlt || card.title || ""}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 640px) 82vw, (max-width: 1024px) 50vw, 380px"
                      {...(card.imageLqip
                        ? { placeholder: "blur" as const, blurDataURL: card.imageLqip }
                        : {})}
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col px-5 py-4">
                  {/* Fixed clamps keep every card the same height, so the grid
                      reads as an even spread whatever the excerpt length. */}
                  <h3 className="line-clamp-2 text-base font-semibold leading-snug tracking-tight text-foreground text-balance">
                    {card.title}
                  </h3>
                  {card.excerpt && (
                    <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">
                      {card.excerpt}
                    </p>
                  )}
                </div>
              </Link>
            </StaggerGridItem>
          ))}
        </StaggerGrid>

        <div className="mt-10 text-center">
          <Button asChild>
            <Link href="/guides">
              {tHome("viewAllGuides")}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
