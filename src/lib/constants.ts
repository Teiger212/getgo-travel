export const BASE_URL = "https://www.getgotravel.com.vn"
export const TOURS_PAGE_SIZE = 24
export const BRAND_NAME = "GetGo Travel"
export const BRAND_EMAIL = "hello@getgotravel.com.vn"
export const BRAND_TAGLINE = "Go wherever you dream, we'll make it happen"
/** Header lockup variant — sized to sit flush under the wordmark. */
export const BRAND_TAGLINE_SHORT = "Go wherever you dream"

/**
 * International tour-operator licence number, printed under the enquiry CTA as
 * proof. Empty until the real number is on hand — the trust line is omitted
 * rather than filled with a placeholder, because a wrong licence number is
 * worse than none.
 */
export const TOUR_OPERATOR_LICENCE = ""

/** YouTube id of the destination film embedded on /about. */
export const ABOUT_VIDEO_ID = "7EUzRAzWkkw"

/** Public review profiles — used by JSON-LD `sameAs` and the review trust chips. */
export const TRIPADVISOR_URL =
  "https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html"
export const GOOGLE_MAPS_URL = "https://maps.app.goo.gl/ES6caTEvjisWK26WA"

export const LOCALE_TO_BCP47: Record<string, string> = {
  en: "en-US",
  vi: "vi-VN",
  zh: "zh-CN",
  ko: "ko-KR",
  ja: "ja-JP",
}

/**
 * Resolve a locale code to its BCP-47 tag, falling back to the locale itself
 * for unknown codes. Use this wherever `Intl.*` or metadata needs a BCP-47
 * identifier (e.g. `toLocaleDateString`, OpenGraph `locale`).
 */
export function toBcp47(locale: string): string {
  return LOCALE_TO_BCP47[locale] ?? locale
}

export const DEFAULT_BRAND = BRAND_NAME
