import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { GROUP_LABEL_KEY } from "@/components/search/group-labels"
import { SearchPageForm } from "@/components/search/search-page-form"
import { SearchResultSection } from "@/components/search/search-result-section"
import { SearchSortSelect } from "@/components/search/search-sort-select"
import { ContentPageLayout } from "@/components/shared/content-page-layout"
import type { ProductCardData } from "@/components/shared/product-card"
import { Link } from "@/i18n/navigation"
import { BRAND_NAME } from "@/lib/constants"
import { buildCanonicalUrl } from "@/lib/i18n-metadata"
import { mapCruiseToCard, mapTourToCard } from "@/lib/sanity-mappers"
import { groupHits, MIN_QUERY_LENGTH, SEARCH_KINDS, searchIndex } from "@/lib/search"
import { getSearchIndex } from "@/lib/search-index"
import { buildSearchUrl, parseSearchParams, sortHits } from "@/lib/search-params"
import type { RawSearchParams } from "@/lib/types"
import { cn } from "@/lib/utils"
import { sanityFetch } from "@/sanity/lib/fetch"
import { SEARCH_CARDS_QUERY } from "@/sanity/lib/queries"
import type { SanityCruise, SanityTour } from "@/sanity/types"

/** Product cards fetched for the hits actually rendered on this page. */
const MAX_CARDS = 36

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("search")

  return {
    title: { absolute: t("metaTitle", { brandName: BRAND_NAME }) },
    description: t("metaDescription", { brandName: BRAND_NAME }),
    alternates: { canonical: buildCanonicalUrl("/search", locale) },
    // Result pages are infinite and thin — useful to travelers, worthless to
    // an index, and a classic source of duplicate-content penalties.
    robots: { index: false, follow: true },
  }
}

type SearchCard = (SanityCruise | SanityTour) & { _type: string }

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<RawSearchParams>
}) {
  const [{ locale }, sp] = await Promise.all([params, searchParams])
  setRequestLocale(locale)

  const [t, nt, tc] = await Promise.all([
    getTranslations("search"),
    getTranslations("nav"),
    getTranslations("common"),
  ])

  const { query, type, sort } = parseSearchParams(sp)
  const hasQuery = query.length >= MIN_QUERY_LENGTH

  const docs = hasQuery ? await getSearchIndex(locale) : []
  const hits = hasQuery ? searchIndex(docs, query) : []
  const allGroups = groupHits(hits)
  const visibleGroups = type ? allGroups.filter((group) => group.kind === type) : allGroups
  const totalResults = hits.length

  // Only cruise and tour rows render as photo cards; hydrate exactly those.
  const cardIds = visibleGroups
    .filter((group) => group.kind === "cruise" || group.kind === "tour")
    .flatMap((group) => group.hits.map((hit) => hit.doc.id))
    .slice(0, MAX_CARDS)

  const cardDocs = cardIds.length
    ? ((await sanityFetch<SearchCard[]>({
        query: SEARCH_CARDS_QUERY,
        params: { ids: cardIds, language: locale },
        tags: ["cruise", "tour"],
      })) ?? [])
    : []

  const cardsById = new Map<string, ProductCardData>(
    cardDocs.map((card) => [
      card._id,
      card._type === "cruise"
        ? mapCruiseToCard(card as SanityCruise)
        : mapTourToCard(card as SanityTour),
    ]),
  )

  const filters = [
    { kind: undefined, label: t("filterAll"), count: totalResults },
    ...SEARCH_KINDS.map((kind) => ({
      kind,
      label: t(GROUP_LABEL_KEY[kind]),
      count: allGroups.find((group) => group.kind === kind)?.total ?? 0,
    })),
  ]

  return (
    <ContentPageLayout
      title={t("pageTitle")}
      breadcrumbs={[{ label: nt("home"), href: "/" }, { label: t("pageTitle") }]}
      locale={locale}
    >
      <SearchPageForm
        initialQuery={query}
        type={type}
        sort={sort === "relevance" ? undefined : sort}
      />

      {!hasQuery && (
        <div className="mt-10 max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.1em] text-muted-foreground">
            {t("popularHeading")}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {t.raw("popularQueries").map((suggestion: string) => (
              <Link
                key={suggestion}
                href={buildSearchUrl({ query: suggestion })}
                className="rounded-full border bg-secondary px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {suggestion}
              </Link>
            ))}
          </div>
        </div>
      )}

      {hasQuery && (
        <>
          <div className="mt-8 flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0 lg:pb-0">
              {filters.map((filter) => {
                const isActive = filter.kind === type
                const pill = (
                  <>
                    {filter.label}
                    <span className="tabular-nums opacity-70">{filter.count}</span>
                  </>
                )
                const shape =
                  "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors"

                // A pill with no matches still reports its count — that is the
                // answer to "is there anything else?" — but it leads nowhere,
                // so it is not a link.
                if (filter.count === 0 && !isActive) {
                  return (
                    <span
                      key={filter.kind ?? "all"}
                      className={cn(shape, "bg-background text-muted-foreground opacity-60")}
                    >
                      {pill}
                    </span>
                  )
                }

                return (
                  <Link
                    key={filter.kind ?? "all"}
                    href={buildSearchUrl({ query, type: filter.kind, sort })}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      shape,
                      isActive
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-background text-foreground hover:border-primary hover:text-primary",
                    )}
                  >
                    {pill}
                  </Link>
                )
              })}
            </div>

            {totalResults > 0 && <SearchSortSelect value={sort} query={query} type={type} />}
          </div>

          {totalResults === 0 ? (
            <div className="flex flex-col items-center gap-4 py-20 text-center">
              <h2 className="text-lg font-semibold text-foreground">
                {t("emptyTitle", { query })}
              </h2>
              <p className="max-w-md text-sm text-muted-foreground">{t("emptyBody")}</p>
              <Link
                href="/contact"
                className="inline-flex items-center rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                {t("emptyCta")}
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-12 py-10">
              {visibleGroups.map((group) => (
                <SearchResultSection
                  key={group.kind}
                  group={{ ...group, hits: sortHits(group.hits, sort) }}
                  query={query}
                  cardsById={cardsById}
                  fromLabel={tc("from")}
                  perGuestLabel={tc("perGuest")}
                  viewLabel={tc("viewDetails")}
                />
              ))}
            </div>
          )}
        </>
      )}
    </ContentPageLayout>
  )
}
