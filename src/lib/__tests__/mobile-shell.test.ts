import { describe, expect, it } from "vitest"
import { activeTab, hidesTabBar, showsHeaderIcons } from "../mobile-shell"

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

describe("showsHeaderIcons", () => {
  it("keeps the search and saved icons in the header where there is no tab bar", () => {
    expect(showsHeaderIcons("/cruises/ha-long-day-cruise")).toBe(true)
    expect(showsHeaderIcons("/tours/ninh-binh-day-tour")).toBe(true)
    expect(showsHeaderIcons("/contact")).toBe(true)
  })

  it("leaves them to the search field and the Saved tab everywhere else", () => {
    expect(showsHeaderIcons("/")).toBe(false)
    expect(showsHeaderIcons("/tours")).toBe(false)
    expect(showsHeaderIcons("/cruises/area/ha-long-bay")).toBe(false)
    expect(showsHeaderIcons("/explore")).toBe(false)
  })
})
