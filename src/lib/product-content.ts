// Content rules shared by the cruise and tour detail pages.

/** A city a trip can begin in. See "Departure point" in GLOSSARY.md. */
export interface DeparturePoint {
  /** Exact value stored in the Sanity `departurePoints` field. */
  value: string
  /** Studio option title. */
  title: string
  /** Key suffix in the `common` namespace: `departurePoint_<i18nKey>`. */
  i18nKey: "hanoi" | "haLong" | "sapa" | "daNang" | "hoChiMinhCity"
}

// Closed list, like cruise area: editors pick, they do not invent values.
export const DEPARTURE_POINTS: DeparturePoint[] = [
  { value: "hanoi", title: "Hanoi", i18nKey: "hanoi" },
  { value: "ha-long", title: "Ha Long", i18nKey: "haLong" },
  { value: "sapa", title: "Sapa", i18nKey: "sapa" },
  { value: "da-nang", title: "Da Nang", i18nKey: "daNang" },
  { value: "ho-chi-minh-city", title: "Ho Chi Minh City", i18nKey: "hoChiMinhCity" },
]

/**
 * The cities a product departs from, in the editor's order. A trip can offer
 * more than one (a Ha Giang loop picked up in Hanoi or Sapa). Values off the
 * closed list and repeats are dropped.
 */
export function knownCities(values?: string[] | null): DeparturePoint[] {
  const cities: DeparturePoint[] = []
  for (const value of values ?? []) {
    const city = DEPARTURE_POINTS.find((candidate) => candidate.value === value)
    if (city && !cities.includes(city)) cities.push(city)
  }
  return cities
}

/**
 * Empty policy falls back: a product with no text of its own keeps the generic
 * site wording, so no product loses a policy panel.
 */
export function ownTextOr(own: string | null | undefined, fallback: string): string {
  return own?.trim() ? own : fallback
}

/**
 * Rows of a CMS string list worth rendering: blank rows show as empty bullets
 * and a repeated row collides as a React key, so both are dropped.
 */
export function contentLines(lines?: (string | null)[] | null): string[] {
  const kept = (lines ?? []).filter((line): line is string => Boolean(line?.trim()))
  return [...new Set(kept)]
}
