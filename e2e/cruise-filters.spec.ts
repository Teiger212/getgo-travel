import { expect, test } from "@playwright/test"

test.describe("Cruise Filters", () => {
  let pageErrors: Error[] = []

  test.beforeEach(async ({ page }) => {
    pageErrors = []
    page.on("pageerror", (error) => {
      pageErrors.push(error)
    })
  })

  test.afterEach(async () => {
    expect(pageErrors, "Expected no uncaught JS errors").toHaveLength(0)
  })

  // Desktop filters are a toolbar of popover triggers; each popover renders in a
  // portal, so options are queried page-wide by their accessible name.
  test("location filter updates URL via checkbox", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("[data-slot='card']").first()).toBeVisible()

    await page.getByRole("button", { name: /^Location/ }).click()
    await page.getByRole("checkbox", { name: "Ha Long Bay" }).click()

    await expect(page).toHaveURL(/location=halong/)
  })

  test("duration filter updates URL via checkbox", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("[data-slot='card']").first()).toBeVisible()

    await page.getByRole("button", { name: /^Duration/ }).click()
    await page.getByRole("checkbox", { name: "Overnight (2D/1N)" }).click()

    await expect(page).toHaveURL(/duration=overnight/)
  })

  test("sort filter updates URL", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.locator("[data-slot='card']").first()).toBeVisible()

    await page.getByRole("combobox").filter({ hasText: "Top rated" }).click()
    await page.getByRole("option", { name: "Price: low to high" }).click()

    await expect(page).toHaveURL(/sort=price-asc/)
  })

  test("featured hero card visible with no filters", async ({ page }) => {
    await page.goto("/cruises")
    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    // Editor's Pick badge only renders when a featured item is present.
    // data-guarded: runs green once a featured cruise is set in Sanity.
    const editorsPick = page.getByText("Editor's Pick")
    if ((await editorsPick.count()) === 0) {
      test.skip(true, "No featured cruise configured in Sanity")
      return
    }
    await expect(editorsPick.first()).toBeVisible()
  })

  test("featured hero card hidden when filter is active", async ({ page }) => {
    await page.goto("/cruises?location=halong")
    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    // Featured hero card must not render when any filter is active
    await expect(page.getByText("Editor's Pick")).toHaveCount(0)
  })

  test("clear filters resets URL", async ({ page }) => {
    await page.goto("/cruises?location=halong")
    await expect(page.locator("[data-slot='card']").first()).toBeVisible()

    await page.getByRole("button", { name: "Clear all" }).click()

    await expect(page).not.toHaveURL(/location=/)
  })
})
