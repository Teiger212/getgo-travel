// Content rules shared by the cruise and tour detail pages.

/** A city a trip can begin in. See "Departure point" in GLOSSARY.md. */
export interface DeparturePoint {
  /** Exact value stored in the Sanity `departurePoints` field. */
  value: string
  /** Studio option title. */
  title: string
  /** Key suffix in the `common` namespace: `departurePoint_<i18nKey>`. */
  i18nKey: "hanoi" | "haLong" | "daNang" | "hoChiMinhCity"
}

// Closed list, like cruise area: editors pick, they do not invent values.
export const DEPARTURE_POINTS: DeparturePoint[] = [
  { value: "hanoi", title: "Hanoi", i18nKey: "hanoi" },
  { value: "ha-long", title: "Ha Long", i18nKey: "haLong" },
  { value: "da-nang", title: "Da Nang", i18nKey: "daNang" },
  { value: "ho-chi-minh-city", title: "Ho Chi Minh City", i18nKey: "hoChiMinhCity" },
]

/** The detail page shows the first city only. */
export function firstDeparturePoint(values?: string[] | null): DeparturePoint | undefined {
  for (const value of values ?? []) {
    const point = DEPARTURE_POINTS.find((candidate) => candidate.value === value)
    if (point) return point
  }
  return undefined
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
