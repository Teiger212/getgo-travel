import { draftMode } from "next/headers"
import { cache } from "react"
import type {
  SanityBlogPost,
  SanityCruise,
  SanityExternalReview,
  SanityHomeGuide,
  SanitySiteSettings,
  SanityTour,
} from "../types"
import {
  BLOG_POST_DETAIL_TAGS,
  type CacheTag,
  CRUISE_DETAIL_TAGS,
  TOUR_DETAIL_TAGS,
} from "./cache-tags"
import { client, isSanityConfigured } from "./client"
import {
  BLOG_POST_BY_SLUG_QUERY,
  CRUISE_BY_SLUG_QUERY,
  FEATURED_EXTERNAL_REVIEWS_QUERY,
  HOME_FEATURED_CRUISES_QUERY,
  HOME_FEATURED_TOURS_QUERY,
  HOME_GUIDES_QUERY,
  SITE_SETTINGS_QUERY,
  TOUR_BY_SLUG_QUERY,
} from "./queries"

/**
 * Static-safe fetch — no draftMode() call.
 * Use for SSG pages and generateStaticParams where calling draftMode() would
 * trigger a "Page changed from static to dynamic at runtime" error.
 */
export async function sanityFetchStatic<T>({
  query,
  params = {},
  revalidate = 3600,
  tags = [],
}: {
  query: string
  params?: Record<string, unknown>
  revalidate?: number | false
  tags?: readonly CacheTag[]
}): Promise<T | null> {
  if (!isSanityConfigured || !client) {
    return null
  }

  return client.fetch<T>(query, params, {
    next: {
      revalidate,
      tags: [...tags],
    },
  })
}

export async function sanityFetch<T>({
  query,
  params = {},
  revalidate = 3600,
  tags = [],
  stega = true,
}: {
  query: string
  params?: Record<string, unknown>
  revalidate?: number | false
  tags?: readonly CacheTag[]
  /** Set to false for metadata fetches to prevent invisible stega chars in title/description */
  stega?: boolean
}): Promise<T | null> {
  if (!isSanityConfigured || !client) {
    return null
  }

  const fetchClient = stega ? client : client.withConfig({ stega: { enabled: false } })

  let isDraftMode = false
  try {
    isDraftMode = (await draftMode()).isEnabled
  } catch {
    // draftMode() throws outside request scope (e.g. generateStaticParams)
  }

  if (isDraftMode) {
    return fetchClient
      .withConfig({
        token: process.env.SANITY_API_TOKEN,
        useCdn: false,
        perspective: "previewDrafts",
      })
      .fetch<T>(query, params, {
        cache: "no-store",
      })
  }

  return fetchClient.fetch<T>(query, params, {
    next: {
      revalidate,
      tags: [...tags],
    },
  })
}

/**
 * Site settings feed the header, top bar and footer — i.e. every route's shell.
 * `sanityFetchStatic` is deliberate: `sanityFetch` reads `draftMode()`, and a
 * cookie read anywhere in a route's tree opts that whole route out of static
 * rendering, so using it here would make every page on the site render per
 * request. Settings are edited in the Studio and published, never previewed as
 * drafts, so nothing is lost; freshness comes from the `siteSettings` tag,
 * revalidated by /api/revalidate on publish.
 */
export const getCachedSiteSettings = cache(async (locale: string) => {
  return sanityFetchStatic<SanitySiteSettings>({
    query: SITE_SETTINGS_QUERY,
    params: { language: locale },
    tags: ["siteSettings"],
  })
})

export const getCachedCruise = cache(async (slug: string, locale: string) => {
  return sanityFetch<SanityCruise>({
    query: CRUISE_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: CRUISE_DETAIL_TAGS,
  })
})

export const getCachedTour = cache(async (slug: string, locale: string) => {
  return sanityFetch<SanityTour>({
    query: TOUR_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: TOUR_DETAIL_TAGS,
  })
})

export const getCachedCruiseMeta = cache(async (slug: string, locale: string) => {
  return sanityFetch<SanityCruise>({
    query: CRUISE_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: CRUISE_DETAIL_TAGS,
    stega: false,
  })
})

export const getCachedTourMeta = cache(async (slug: string, locale: string) => {
  return sanityFetch<SanityTour>({
    query: TOUR_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: TOUR_DETAIL_TAGS,
    stega: false,
  })
})

export const getCachedBlogPostStatic = cache(async (slug: string, locale: string) => {
  return sanityFetchStatic<SanityBlogPost>({
    query: BLOG_POST_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: BLOG_POST_DETAIL_TAGS,
  })
})

export const getCachedBlogPostMetaStatic = cache(async (slug: string, locale: string) => {
  return sanityFetchStatic<SanityBlogPost>({
    query: BLOG_POST_BY_SLUG_QUERY,
    params: { slug, language: locale },
    tags: BLOG_POST_DETAIL_TAGS,
  })
})

/**
 * Homepage reads. All go through `sanityFetchStatic` for the reason spelled out
 * on `getCachedSiteSettings`: the homepage is the site's highest-traffic route
 * and is worth serving as prerendered ISR HTML rather than rendering per
 * request. Wrapped in `react.cache` so the several Suspense boundaries
 * that stream the homepage in parallel share one round-trip each instead of
 * refetching per boundary.
 */
export const getCachedFeaturedReviews = cache(async () => {
  return sanityFetchStatic<SanityExternalReview[]>({
    query: FEATURED_EXTERNAL_REVIEWS_QUERY,
    tags: ["externalReview"],
  })
})

export const getCachedHomeFeaturedTours = cache(async (locale: string) => {
  return sanityFetchStatic<SanityTour[]>({
    query: HOME_FEATURED_TOURS_QUERY,
    params: { language: locale },
    tags: ["tour"],
  })
})

export const getCachedHomeFeaturedCruises = cache(async (locale: string) => {
  return sanityFetchStatic<SanityCruise[]>({
    query: HOME_FEATURED_CRUISES_QUERY,
    params: { language: locale },
    tags: ["cruise"],
  })
})

export const getCachedHomeGuides = cache(async (locale: string) => {
  return sanityFetchStatic<SanityHomeGuide[]>({
    query: HOME_GUIDES_QUERY,
    params: { language: locale },
    tags: ["guide"],
  })
})
