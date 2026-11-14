import { describe, expect, it } from "vitest"
import { contentLines, firstDeparturePoint, ownTextOr } from "../product-content"

describe("firstDeparturePoint", () => {
  it("resolves the first city of a product with several departure points", () => {
    expect(firstDeparturePoint(["ha-long", "hanoi"])).toEqual({
      value: "ha-long",
      title: "Ha Long",
      i18nKey: "haLong",
    })
  })

  it("skips a value that is not on the closed list", () => {
    expect(firstDeparturePoint(["atlantis", "hanoi"])?.value).toBe("hanoi")
  })

  it("is undefined for a product with no departure point", () => {
    expect(firstDeparturePoint(null)).toBeUndefined()
    expect(firstDeparturePoint([])).toBeUndefined()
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
