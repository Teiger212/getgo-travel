import { describe, expect, it } from "vitest"
import { haLongLanHaCruises, hanoiRail, multiDayRail } from "../home-rails"

const tour = (id: string, extra: Record<string, unknown> = {}) => ({ _id: id, ...extra })
const ids = (items: Array<{ _id: string }>) => items.map((item) => item._id)

describe("hanoiRail", () => {
  it("shows north-band tours while no tour has Hanoi ticked", () => {
    const tours = [
      tour("hue", { regions: ["hue"] }),
      tour("sapa", { regions: ["sapa"] }),
      tour("halong", { regions: ["halong"] }),
    ]
    expect(ids(hanoiRail(tours))).toEqual(["sapa", "halong"])
  })

  it("leads with Hanoi departures and tops up from the north band without repeats", () => {
    const tours = [
      tour("sapa", { regions: ["sapa"] }),
      tour("ninh-binh", { regions: ["ninhbinh"], departurePoints: ["hanoi"] }),
      tour("da-nang", { regions: ["hoian"], departurePoints: ["da-nang", "hanoi"] }),
    ]
    expect(ids(hanoiRail(tours))).toEqual(["ninh-binh", "da-nang", "sapa"])
  })

  it("stops at the rail size", () => {
    const tours = Array.from({ length: 20 }, (_, i) => tour(`t${i}`, { regions: ["hanoi"] }))
    expect(hanoiRail(tours)).toHaveLength(12)
  })
})

describe("haLongLanHaCruises", () => {
  it("keeps only Ha Long Bay and Lan Ha Bay cruises, up to 8", () => {
    const cruises = [
      { _id: "a", cruiseArea: "Ha Long Bay" },
      { _id: "b", cruiseArea: "Mekong Delta" },
      { _id: "c", cruiseArea: "Lan Ha Bay" },
      { _id: "d", cruiseArea: "Bai Tu Long Bay" },
      { _id: "e", cruiseArea: null },
      ...Array.from({ length: 10 }, (_, i) => ({ _id: `x${i}`, cruiseArea: "Ha Long Bay" })),
    ]
    const rail = haLongLanHaCruises(cruises)
    expect(rail).toHaveLength(8)
    expect(ids(rail).slice(0, 2)).toEqual(["a", "c"])
  })
})

describe("multiDayRail", () => {
  it("keeps tours of 2 days or more, featured first, otherwise in query order", () => {
    const tours = [
      tour("day-trip", { durationDays: 1, isFeatured: true }),
      tour("three-day", { durationDays: 3 }),
      tour("featured-two-day", { durationDays: 2, isFeatured: true }),
      tour("no-duration"),
      tour("ten-day", { durationDays: 10, isFeatured: false }),
    ]
    expect(ids(multiDayRail(tours))).toEqual(["featured-two-day", "three-day", "ten-day"])
  })
})
