/**
 * Route rules for the phone shell (below `lg`). Pathnames are locale-free, as
 * `usePathname` from `@/i18n/navigation` returns them.
 */

export type MobileTab = "home" | "explore"

/**
 * A cruise or tour detail page is exactly one slug under its listing; the
 * filtered listings (`/tours/region/…`, `/cruises/area/…`) are two or more.
 */
const DETAIL_PAGE = /^\/(tours|cruises)\/[^/]+\/?$/

/**
 * Pages that already own the bottom of the screen: detail pages keep their
 * sticky price bar, `/contact` its sticky submit button.
 */
export function hidesTabBar(pathname: string): boolean {
  return DETAIL_PAGE.test(pathname) || pathname.replace(/\/$/, "") === "/contact"
}

/** The tab to highlight, or null on pages no tab stands for. */
export function activeTab(pathname: string): MobileTab | null {
  if (pathname === "/" || pathname === "") return "home"
  if (pathname.replace(/\/$/, "") === "/explore") return "explore"
  return null
}

/**
 * Whether the header carries the phone search field under its nav row. The
 * home page places the field in the page itself, under the H1.
 */
export function showsHeaderSearch(pathname: string): boolean {
  return activeTab(pathname) !== "home"
}
