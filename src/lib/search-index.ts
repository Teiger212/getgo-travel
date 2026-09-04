import { cache } from "react"
import type { SearchDoc } from "@/lib/search"
import { sanityFetch } from "@/sanity/lib/fetch"
import { SEARCH_INDEX_QUERY } from "@/sanity/lib/queries"

/** Shape SEARCH_INDEX_QUERY returns — four buckets of the same row type. */
interface RawSearchIndex {
  cruises: SearchDoc[] | null
  tours: SearchDoc[] | null
  guides: SearchDoc[] | null
  posts: SearchDoc[] | null
}

/** Revalidation window for the index, in seconds. */
export const SEARCH_INDEX_REVALIDATE = 3600

/**
 * The full search corpus for one locale, flattened.
 *
 * Both consumers share this: the /search page calls it directly (no HTTP hop),
 * and /api/search-index/[locale] wraps it for the palette. Cached per request
 * so a page rendering both does not fetch twice.
 */
export const getSearchIndex = cache(async (locale: string): Promise<SearchDoc[]> => {
  const raw = await sanityFetch<RawSearchIndex>({
    query: SEARCH_INDEX_QUERY,
    params: { language: locale },
    revalidate: SEARCH_INDEX_REVALIDATE,
    tags: ["cruise", "tour", "guide", "blogPost"],
    // Stega markers would end up inside the matched strings and break scoring.
    stega: false,
  })

  if (!raw) return []

  return [
    ...(raw.cruises ?? []),
    ...(raw.tours ?? []),
    ...(raw.guides ?? []),
    ...(raw.posts ?? []),
  ].filter((doc) => Boolean(doc?.slug && doc?.title))
})

/**
 * How much of each description travels to the browser. Descriptions average
 * ~320 characters and are half the raw payload; the opening sentence carries
 * the searchable nouns, and the palette never renders this text — it only
 * matches against it. The /search page runs on the untruncated index.
 */
export const PALETTE_SUMMARY_CHARS = 200

/**
 * Trims one row down to what the palette actually needs: no null fields, and a
 * capped description.
 *
 * Sizing note for whoever grows the catalogue: at ~500 documents the slimmed
 * corpus is roughly 45 KB gzipped, fetched once and reused for the session —
 * cheaper than one round trip per keystroke, and it is what makes diacritic
 * folding and typo tolerance possible at all. Past a few thousand documents
 * that trade flips, and matching should move behind a server endpoint that
 * keeps the same `searchIndex()` scoring.
 */
export function toPaletteDoc(doc: SearchDoc): SearchDoc {
  const slim: SearchDoc = {
    id: doc.id,
    kind: doc.kind,
    slug: doc.slug,
    title: doc.title,
  }

  if (doc.summary) slim.summary = doc.summary.slice(0, PALETTE_SUMMARY_CHARS)
  if (doc.area) slim.area = doc.area
  if (doc.regions?.length) slim.regions = doc.regions
  if (doc.searchKeywords?.length) slim.searchKeywords = doc.searchKeywords
  if (typeof doc.durationDays === "number") slim.durationDays = doc.durationDays
  if (typeof doc.durationNights === "number") slim.durationNights = doc.durationNights
  if (typeof doc.price === "number") slim.price = doc.price
  if (doc.isFeatured) slim.isFeatured = true

  return slim
}
