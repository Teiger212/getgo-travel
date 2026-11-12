import { expect, test } from "@playwright/test"

test.describe("Tour Grid Filters", () => {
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

  test("tour page loads with cards", async ({ page }) => {
    await page.goto("/tours")
    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()
    const count = await cards.count()
    expect(count).toBeGreaterThan(0)
  })

  test("region filter updates URL via checkbox", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.locator("[data-slot='card']").first()).toBeVisible()

    await page.getByRole("button", { name: /^Region/ }).click()
    await page.getByRole("checkbox", { name: "Hanoi" }).click()

    await expect(page).toHaveURL(/region=hanoi/)
  })

  test("duration filter updates URL via checkbox", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.locator("[data-slot='card']").first()).toBeVisible()

    await page.getByRole("button", { name: /^Duration/ }).click()
    await page.getByRole("checkbox", { name: "Short (2–7 days)" }).click()

    await expect(page).toHaveURL(/duration=short/)
  })

  test("featured hero card visible with no filters", async ({ page }) => {
    await page.goto("/tours")
    const cards = page.locator("[data-slot='card']")
    await expect(cards.first()).toBeVisible()

    const editorsPick = page.getByText("Editor's Pick")
    if ((await editorsPick.count()) === 0) {
      // data-guarded: runs green once a featured tour is set in Sanity.
      test.skip(true, "No featured tour configured in Sanity")
      return
    }
    await expect(editorsPick.first()).toBeVisible()
  })

  test("featured hero card hidden when filter is active", async ({ page }) => {
    await page.goto("/tours?duration=day")
    await expect(page.getByRole("main")).toBeVisible()

    await expect(page.getByText("Editor's Pick")).toHaveCount(0)
  })

  test("sort filter updates URL", async ({ page }) => {
    await page.goto("/tours")
    await expect(page.locator("[data-slot='card']").first()).toBeVisible()

    await page.getByRole("combobox").filter({ hasText: "Top rated" }).click()
    await page.getByRole("option", { name: "Price: low to high" }).click()

    await expect(page).toHaveURL(/sort=price-asc/)
  })
})
