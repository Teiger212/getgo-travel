import type { SearchKind } from "@/lib/search"

/** Translation keys in the `search` namespace, one per content kind. */
export const GROUP_LABEL_KEY: Record<SearchKind, string> = {
  cruise: "groupCruise",
  tour: "groupTour",
  guide: "groupGuide",
  blog: "groupBlog",
}

/** Listing page each kind's "see all" row points at. */
export const GROUP_HREF: Record<SearchKind, string> = {
  cruise: "/cruises",
  tour: "/tours",
  guide: "/guides",
  blog: "/blog",
}
