// Maps the granular `regions` values (see `src/sanity/schemas/fields/regions.ts`)
// onto the three north/central/south bands the homepage groups experiences by.
// Translation keys: `home.experiencesNorthTitle` / `...CentralTitle` / `...SouthTitle`.
export interface MacroRegion {
  id: "north" | "central" | "south"
  /** Region ids from REGION_OPTIONS that belong to this band. */
  regionIds: string[]
  i18nKey: string
}

export const MACRO_REGIONS: MacroRegion[] = [
  {
    id: "north",
    regionIds: ["halong", "hanoi", "sapa", "ninhbinh", "northeast"],
    i18nKey: "experiencesNorthTitle",
  },
  {
    id: "central",
    regionIds: ["hue", "hoian", "centralHighlands"],
    i18nKey: "experiencesCentralTitle",
  },
  {
    id: "south",
    regionIds: ["southCoast", "hochiminh", "mekong"],
    i18nKey: "experiencesSouthTitle",
  },
]

export interface MacroRegionGroup<T> {
  region: MacroRegion
  tours: T[]
}

/**
 * Buckets tours into `MACRO_REGIONS` order, dropping empty buckets and capping
 * each at `maxPerRegion`. A tour lands in every band its `regions` touch —
 * multi-region itineraries are genuinely relevant to each. Input order is
 * preserved inside each bucket (the GROQ query already sorts by
 * `isFeatured desc, rating desc`).
 */
export function groupToursByMacroRegion<T extends { regions?: string[] | null }>(
  tours: T[],
  maxPerRegion = 12,
): Array<MacroRegionGroup<T>> {
  const groups: Array<MacroRegionGroup<T>> = []

  for (const region of MACRO_REGIONS) {
    const matching = tours
      .filter((tour) => tour.regions?.some((r) => region.regionIds.includes(r)))
      .slice(0, maxPerRegion)
    if (matching.length > 0) groups.push({ region, tours: matching })
  }

  return groups
}
