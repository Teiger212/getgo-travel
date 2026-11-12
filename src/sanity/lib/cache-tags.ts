/**
 * Next.js cache tags for Sanity content, and which tags /api/revalidate
 * expires when a Document of a given `_type` is published.
 *
 * Rule: a fetch's `tags` list every Document type its query reads, including
 * types it dereferences (`author->`, `relatedGuides[]->`, …). The map below
 * stays one-to-one; dependencies live at the fetch site so a guide edit
 * doesn't expire every tour and cruise listing.
 */
export const CACHE_TAGS = [
  "cruise",
  "tour",
  "blogPost",
  "blogAuthor",
  "guide",
  "faqEntry",
  "teamMember",
  "siteSettings",
  "externalReview",
] as const

export type CacheTag = (typeof CACHE_TAGS)[number]

export const TAGS_BY_TYPE: Record<string, readonly CacheTag[]> = {
  cruise: ["cruise"],
  cruiseTranslation: ["cruise"],
  tour: ["tour"],
  tourTranslation: ["tour"],
  blogPost: ["blogPost"],
  blogPostTranslation: ["blogPost"],
  blogAuthor: ["blogAuthor"],
  guide: ["guide"],
  guideTranslation: ["guide"],
  faqEntry: ["faqEntry"],
  faqEntryTranslation: ["faqEntry"],
  teamMember: ["teamMember"],
  teamMemberTranslation: ["teamMember"],
  siteSettings: ["siteSettings"],
  externalReview: ["externalReview"],
  // No page reads testimonials (the homepage band renders externalReview).
  testimonial: [],
  testimonialTranslation: [],
}

export function tagsForType(type: string): readonly CacheTag[] {
  return Object.hasOwn(TAGS_BY_TYPE, type) ? TAGS_BY_TYPE[type] : []
}

// Detail queries that dereference other Document types. Shared by each
// page's metadata and body fetch so the pair can't drift apart.
export const CRUISE_DETAIL_TAGS: readonly CacheTag[] = ["cruise", "guide"]
export const TOUR_DETAIL_TAGS: readonly CacheTag[] = ["tour", "guide"]
export const BLOG_POST_DETAIL_TAGS: readonly CacheTag[] = [
  "blogPost",
  "blogAuthor",
  "cruise",
  "tour",
]
export const BLOG_POST_LIST_TAGS: readonly CacheTag[] = ["blogPost", "blogAuthor"]
export const GUIDE_DETAIL_TAGS: readonly CacheTag[] = ["guide", "cruise", "tour"]
