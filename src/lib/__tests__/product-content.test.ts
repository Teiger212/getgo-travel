import { describe, expect, it } from "vitest"
import { contentLines, knownCities, ownTextOr } from "../product-content"

describe("knownCities", () => {
  it("resolves every city a trip can depart from, in the editor's order", () => {
    expect(knownCities(["sapa", "hanoi"]).map((city) => city.i18nKey)).toEqual(["sapa", "hanoi"])
  })

  it("skips a value that is not on the closed list and a repeated city", () => {
    expect(knownCities(["atlantis", "hanoi", "hanoi"]).map((city) => city.value)).toEqual(["hanoi"])
  })

  it("is empty for a product with no departure point", () => {
    expect(knownCities(null)).toEqual([])
    expect(knownCities([])).toEqual([])
  })
})

describe("ownTextOr", () => {
  it("shows the product's own policy in place of the generic wording", () => {
    expect(ownTextOr("Free until 14 days before.", "Generic terms")).toBe(
      "Free until 14 days before.",
    )
  })

  it("keeps the generic wording when the product has no text of its own", () => {
    expect(ownTextOr(null, "Generic terms")).toBe("Generic terms")
    expect(ownTextOr("  \n ", "Generic terms")).toBe("Generic terms")
  })
})

describe("contentLines", () => {
  it("drops blank lines an editor left in a list", () => {
    expect(contentLines(["Bring your passport", "  ", "", "Vegetarian meals on request"])).toEqual([
      "Bring your passport",
      "Vegetarian meals on request",
    ])
  })

  it("shows a line an editor entered twice only once", () => {
    expect(contentLines(["Bring your passport", "Bring your passport"])).toEqual([
      "Bring your passport",
    ])
  })

  it("is empty for a missing list", () => {
    expect(contentLines(null)).toEqual([])
  })
})
