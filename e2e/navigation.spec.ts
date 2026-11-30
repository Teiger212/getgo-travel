import { expect, test } from "@playwright/test"

test.describe("Language Switching", () => {
  test("switches to Vietnamese via language switcher", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("main")).toBeVisible()

    // Open the language switcher popover (Globe button)
    const langButton = page.locator("button").filter({ has: page.locator("svg.lucide-globe") })
    await langButton.click()

    // Select Vietnamese
    const viOption = page.getByText("Tiếng Việt")
    await expect(viOption).toBeVisible()
    await viOption.click()

    // Assert URL changed to /vi
    await page.waitForURL(/\/vi/)
    await expect(page.locator("html")).toHaveAttribute("lang", "vi")
    await expect(page.locator("main")).toBeVisible()
  })

  test("locale prefix works for direct navigation", async ({ page }) => {
    await page.goto("/zh/cruises")
    await expect(page.locator("main")).toBeVisible()
    await expect(page.locator("html")).toHaveAttribute("lang", "zh")
  })
})

test.describe("Mobile Navigation", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
  })

  test("hamburger opens and closes mobile drawer", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("main")).toBeVisible()

    // Click hamburger button
    const hamburger = page.getByLabel("Open menu")
    await expect(hamburger).toBeVisible()
    await hamburger.click()

    // Assert mobile nav drawer is visible
    const mobileNav = page.locator("nav[aria-label='Mobile navigation']")
    await expect(mobileNav).toBeVisible()

    // Verify nav links are visible inside the drawer
    await expect(mobileNav.getByText(/cruises/i).first()).toBeVisible()
    await expect(mobileNav.getByText(/tours/i).first()).toBeVisible()

    // Close by clicking a nav link (SheetClose wraps links)
    await mobileNav
      .getByText(/cruises/i)
      .first()
      .click()
    await expect(mobileNav).not.toBeVisible()
  })

  test("mobile nav navigates to correct page", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("main")).toBeVisible()

    const hamburger = page.getByLabel("Open menu")
    await hamburger.click()

    const mobileNav = page.locator("nav[aria-label='Mobile navigation']")
    await expect(mobileNav).toBeVisible()

    await mobileNav
      .getByText(/cruises/i)
      .first()
      .click()
    await page.waitForURL(/\/cruises/)
    await expect(page.locator("h1")).toBeVisible()
  })
})
