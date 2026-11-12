import { expect, type Locator, test } from "@playwright/test"
import { SERVER_RENDER } from "./helpers"

test.describe("Image Gallery Lightbox", () => {
  let pageErrors: Error[] = []
  let dialog: Locator

  // Every test opens the lightbox from the first cruise's main image. The
  // mosaic's other tiles and the itinerary share the "View full gallery" label;
  // only the main image carries the "N photos" counter.
  test.beforeEach(async ({ page }) => {
    pageErrors = []
    page.on("pageerror", (error) => {
      pageErrors.push(error)
    })

    await page.goto("/cruises")
    const cardLink = page.locator("a[href*='/cruises/']").first()
    await expect(cardLink).toBeVisible()
    await cardLink.click()
    await page.waitForURL(/\/cruises\//)

    const mainImage = page
      .getByRole("button", { name: "View full gallery" })
      .filter({ hasText: /\d+ photos/ })
    // The detail page streams in behind its loading skeleton.
    await expect(mainImage).toBeVisible(SERVER_RENDER)
    await mainImage.click()

    // Scoped to the dialog so error overlays can't match the counter.
    dialog = page.locator("[data-slot='dialog-content']")
    await expect(dialog.getByText(/1\s*\/\s*\d+/)).toBeVisible()
  })

  test.afterEach(async () => {
    expect(pageErrors, "Expected no uncaught JS errors").toHaveLength(0)
  })

  test("opens lightbox from main image", async () => {
    await expect(dialog).toBeVisible()
  })

  test("navigates to next image", async ({ page }) => {
    await page.getByLabel("Next image").click()

    await expect(dialog.getByText(/2\s*\/\s*\d+/)).toBeVisible()
  })

  test("navigates to previous image", async ({ page }) => {
    await page.getByLabel("Next image").click()
    await expect(dialog.getByText(/2\s*\/\s*\d+/)).toBeVisible()

    await page.getByLabel("Previous image").click()
    await expect(dialog.getByText(/1\s*\/\s*\d+/)).toBeVisible()
  })

  test("keyboard navigation works", async ({ page }) => {
    await page.keyboard.press("ArrowRight")
    await expect(dialog.getByText(/2\s*\/\s*\d+/)).toBeVisible()

    await page.keyboard.press("ArrowLeft")
    await expect(dialog.getByText(/1\s*\/\s*\d+/)).toBeVisible()
  })

  test("closes lightbox", async ({ page }) => {
    await page.getByLabel("Close gallery").click()

    await expect(dialog).not.toBeVisible()
  })
})
