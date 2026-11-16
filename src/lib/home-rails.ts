/**
 * Phone home rails (below `lg`). Each rule is one small function over the home
 * page's query results, which already arrive ranked (editorial picks, then
 * rating), so a rail only filters and caps. Proposed rules, owner to confirm
 * (#59) — each is meant to change in one line.
 */
import { groupToursByMacroRegion } from "@/lib/macro-regions"

/** Rail sizes: today's caps for the home rails. */
export const TOUR_RAIL_SIZE = 12
export const CRUISE_RAIL_SIZE = 8

/** Departure point value that puts a tour in "Popular Tours from Hanoi". */
export const HANOI_DEPARTURE = "hanoi"

/** Cruise areas the "Ha Long & Lan Ha Cruises" title is true for. */
export const HA_LONG_LAN_HA_AREAS = ["Ha Long Bay", "Lan Ha Bay"]

/** Shortest trip, in days, for "Featured Multi-day Tours". */
export const MULTI_DAY_MIN_DAYS = 2

interface RailTour {
  _id: string
  regions?: string[] | null
  departurePoints?: string[] | null
  durationDays?: number | null
  isFeatured?: boolean | null
}

/**
 * Tours that depart from Hanoi lead. While fewer than a full rail qualify, the
 * rail is topped up from the north band, skipping tours already in it — so it
 * fills itself as editors tick Hanoi.
 */
export function hanoiRail<T extends RailTour>(tours: T[], size = TOUR_RAIL_SIZE): T[] {
  const rail = tours.filter((tour) => tour.departurePoints?.includes(HANOI_DEPARTURE))
  const north = groupToursByMacroRegion(tours).find((group) => group.region.id === "north")
  const inRail = new Set(rail.map((tour) => tour._id))

  for (const tour of north?.tours ?? []) {
    if (rail.length >= size) break
    if (!inRail.has(tour._id)) rail.push(tour)
  }

  return rail.slice(0, size)
}

/** Only cruises that sail Ha Long or Lan Ha Bay, in query order. */
export function haLongLanHaCruises<T extends { cruiseArea?: string | null }>(
  cruises: T[],
  size = CRUISE_RAIL_SIZE,
): T[] {
  return cruises
    .filter((cruise) => HA_LONG_LAN_HA_AREAS.includes(cruise.cruiseArea ?? ""))
    .slice(0, size)
}

/** Tours of two days or more, featured first; query order (rating) otherwise. */
export function multiDayRail<T extends RailTour>(tours: T[], size = TOUR_RAIL_SIZE): T[] {
  const multiDay = tours.filter((tour) => (tour.durationDays ?? 0) >= MULTI_DAY_MIN_DAYS)
  const featured = multiDay.filter((tour) => tour.isFeatured === true)
  const rest = multiDay.filter((tour) => tour.isFeatured !== true)
  return [...featured, ...rest].slice(0, size)
}
