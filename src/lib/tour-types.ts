// Must stay in sync with the `tourType` options list in
// `src/sanity/schemas/tour.ts` and the `tourTypes.*` keys in
// `messages/{locale}.json`. The order here is the tab order on the homepage.
export interface TourType {
  value: string
  i18nKey: string
}

export const TOUR_TYPES: TourType[] = [
  { value: "private", i18nKey: "private" },
  { value: "group", i18nKey: "group" },
  { value: "family", i18nKey: "family" },
  { value: "luxury", i18nKey: "luxury" },
  { value: "adventure", i18nKey: "adventure" },
  { value: "cultural", i18nKey: "cultural" },
]

export interface TourTypeGroup<T> {
  type: TourType
  tours: T[]
}

/**
 * Buckets tours into `TOUR_TYPES` order, dropping empty buckets and capping
 * each at `maxPerType`. Input order is preserved inside each bucket — the
 * caller is expected to hand over an already-sorted list (the GROQ query
 * orders by `isFeatured desc, rating desc`).
 */
export function groupToursByType<T extends { tourType?: string | null }>(
  tours: T[],
  maxPerType = 4,
): Array<TourTypeGroup<T>> {
  const groups: Array<TourTypeGroup<T>> = []

  for (const type of TOUR_TYPES) {
    const matching = tours.filter((tour) => tour.tourType === type.value).slice(0, maxPerType)
    if (matching.length > 0) groups.push({ type, tours: matching })
  }

  return groups
}
