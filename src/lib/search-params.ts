import { SEARCH_KINDS, type SearchHit, type SearchKind } from "@/lib/search"
import type { RawSearchParams } from "@/lib/types"

export const SEARCH_SORTS = ["relevance", "priceAsc", "priceDesc"] as const
export type SearchSort = (typeof SEARCH_SORTS)[number]

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

export interface ParsedSearchParams {
  query: string
  type?: SearchKind
  sort: SearchSort
}

/** Reads /search?q=&type=&sort=, ignoring anything not on the known lists. */
export function parseSearchParams(params: RawSearchParams): ParsedSearchParams {
  const rawType = first(params.type)
  const rawSort = first(params.sort)

  return {
    query: (first(params.q) ?? "").trim(),
    type: SEARCH_KINDS.includes(rawType as SearchKind) ? (rawType as SearchKind) : undefined,
    sort: SEARCH_SORTS.includes(rawSort as SearchSort) ? (rawSort as SearchSort) : "relevance",
  }
}

/**
 * Price sorts keep priceless documents (guides, posts) at the end rather than
 * treating a missing price as $0 and floating them to the top of "low to high".
 */
export function sortHits(hits: readonly SearchHit[], sort: SearchSort): SearchHit[] {
  if (sort === "relevance") return [...hits]

  const direction = sort === "priceAsc" ? 1 : -1
  return [...hits].sort((a, b) => {
    const priceA = a.doc.price
    const priceB = b.doc.price
    const hasA = typeof priceA === "number" && priceA > 0
    const hasB = typeof priceB === "number" && priceB > 0
    if (!hasA && !hasB) return b.score - a.score
    if (!hasA) return 1
    if (!hasB) return -1
    return (priceA - priceB) * direction
  })
}

/** Builds a /search URL, dropping defaults so the common case stays clean. */
export function buildSearchUrl({ query, type, sort }: Partial<ParsedSearchParams>): string {
  const params = new URLSearchParams()
  if (query) params.set("q", query)
  if (type) params.set("type", type)
  if (sort && sort !== "relevance") params.set("sort", sort)
  const search = params.toString()
  return search ? `/search?${search}` : "/search"
}
