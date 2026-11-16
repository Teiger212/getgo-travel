import { describe, expect, it } from "vitest"
import { activeTab, hidesTabBar, showsHeaderSearch } from "../mobile-shell"

describe("hidesTabBar", () => {
  it("hides the bar on cruise and tour detail pages, where the price bar sits", () => {
    expect(hidesTabBar("/tours/ninh-binh-day-tour-from-hanoi")).toBe(true)
    expect(hidesTabBar("/cruises/aphrodite-cruise")).toBe(true)
  })

  it("hides the bar on /contact, where the form's submit sits", () => {
    expect(hidesTabBar("/contact")).toBe(true)
  })

  it("keeps the bar on listings, filtered listings and the enquiry receipt", () => {
    for (const path of [
      "/",
      "/tours",
      "/cruises",
      "/tours/region/north",
      "/tours/region/north/2-days",
      "/cruises/area/ha-long-bay",
      "/cruises/area/ha-long-bay/2-days",
      "/guides",
      "/explore",
      "/contact/confirm",
    ]) {
      expect(hidesTabBar(path), path).toBe(false)
    }
  })
})

describe("activeTab", () => {
  it("highlights Home on the home page and Explore on /explore", () => {
    expect(activeTab("/")).toBe("home")
    expect(activeTab("/explore")).toBe("explore")
  })

  it("highlights nothing on pages no tab stands for", () => {
    expect(activeTab("/tours")).toBeNull()
    expect(activeTab("/guides/ha-long-bay")).toBeNull()
  })
})

describe("showsHeaderSearch", () => {
  it("puts the search field in the header everywhere but the home page", () => {
    expect(showsHeaderSearch("/")).toBe(false)
    expect(showsHeaderSearch("/tours")).toBe(true)
    expect(showsHeaderSearch("/contact")).toBe(true)
  })
})
