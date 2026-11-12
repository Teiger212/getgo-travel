import { expect, test } from "@playwright/test"
import { SERVER_RENDER, waitForListing } from "./helpers"

test.describe("Mobile Components", () => {
  let pageErrors: Error[] = []

  test.beforeEach(async ({ page }) => {
    pageErrors = []
    page.on("pageerror", (error) => {
      pageErrors.push(error)
    })
    await page.setViewportSize({ width: 375, height: 812 })
  })

  test.afterEach(async () => {
    expect(pageErrors, "Expected no uncaught JS errors").toHaveLength(0)
  })

  test("StickyMobileCTA hidden before scroll, visible after scroll", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.getByRole("main")).toBeVisible()

    // Navigate to first cruise detail page
    const firstCruiseLink = page.locator("a[href*='/cruises/']").first()
    await expect(firstCruiseLink).toBeVisible()
    await firstCruiseLink.click()
    await page.waitForURL(/\/cruises\//)

    // #hero-sentinel is a zero-size marker div for IntersectionObserver — every
    // cruise detail page renders it (see src/app/[locale]/(site)/cruises/[slug]/page.tsx).
    // Check count instead of isVisible, since zero-size elements always report
    // !isVisible and the previous guard silently skipped this test on every run.
    // It also marks the end of the loading skeleton the detail page streams in behind.
    await expect(page.locator("#hero-sentinel")).toHaveCount(1, SERVER_RENDER)

    // StickyMobileCTA renders nothing until the hero scrolls out of view.
    const stickyCta = page.getByTestId("sticky-mobile-cta")
    await expect(stickyCta).not.toBeVisible()

    // Scroll past the hero sentinel; the assertion retries while the
    // IntersectionObserver fires and React re-renders.
    await page.evaluate(() => window.scrollTo(0, 800))
    await expect(stickyCta).toBeVisible()
    // The bar carries its call to action: a link, or a button that opens the picker sheet.
    await expect(
      stickyCta.getByRole("link").or(stickyCta.getByRole("button")).first(),
    ).toBeVisible()
  })

  test("homepage hero renders on mobile without horizontal overflow", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByRole("main")).toBeVisible()

    // h1 visible in the single responsive layout
    await expect(page.locator("h1")).toBeVisible()

    // No horizontal overflow
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    expect(overflows).toBe(false)
  })

  test("cruise filter sheet opens on mobile", async ({ page }) => {
    await page.goto("/cruises")
    await expect(page.getByRole("main")).toBeVisible()

    await waitForListing(page)

    // The SheetTrigger for mobile filter has data-slot="sheet-trigger" and aria-haspopup="dialog".
    // The mobile sticky bar uses `sticky top-16 lg:hidden` — at 375px it should be visible,
    // but the sticky element may not be in the normal flow until scroll. Use JS click.
    await page.evaluate(() => {
      const btn = document.querySelector(
        "[data-slot='sheet-trigger'][aria-haspopup='dialog']",
      ) as HTMLElement | null
      btn?.click()
    })

    // Assert sheet dialog is visible (accessible state) — SheetContent renders as role="dialog"
    const dialog = page.locator("[data-slot='sheet-content']")
    await expect(dialog).toBeVisible({ timeout: 5000 })

    // Assert filter content is inside dialog
    await expect(dialog.getByText(/price|duration|location/i).first()).toBeVisible()

    // Close the sheet by pressing Escape
    await page.keyboard.press("Escape")

    // Assert dialog is no longer visible
    await expect(dialog).not.toBeVisible()
  })

  test("mobile nav drawer shows accessible state", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByRole("main")).toBeVisible()

    // Assert hamburger is visible
    const hamburger = page.getByLabel("Open menu")
    await expect(hamburger).toBeVisible()

    // A click before hydration is lost (the button renders before its onClick
    // is attached), so retry until the drawer opens. Never click it open-then-shut.
    const drawer = page.getByRole("navigation", { name: "Mobile navigation" })
    await expect(async () => {
      if (!(await drawer.isVisible())) await hamburger.click()
      await expect(drawer).toBeVisible({ timeout: 2_000 })
    }).toPass({ timeout: 15_000 })
  })
})

test.describe("Desktop Viewport Checks", () => {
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

  test("StickyMobileCTA hidden at desktop viewport", async ({ page }) => {
    // Default viewport is 1280x720 (Desktop Chrome from playwright.config.ts)
    await page.goto("/cruises")
    await expect(page.getByRole("main")).toBeVisible()

    // Navigate to first cruise detail
    const firstCruiseLink = page.locator("a[href*='/cruises/']").first()
    await expect(firstCruiseLink).toBeVisible()
    await firstCruiseLink.click()
    await page.waitForURL(/\/cruises\//)

    // Wait for the page behind the loading skeleton: scrolling the skeleton
    // does nothing, and the page then renders at the top.
    await expect(page.locator("#hero-sentinel")).toHaveCount(1, SERVER_RENDER)

    // Scroll past the hero, so the bar mounts (it stays mounted at any width)
    await page.evaluate(() => window.scrollTo(0, 800))
    const stickyCta = page.getByTestId("sticky-mobile-cta")
    await expect(stickyCta).toHaveCount(1)

    // At desktop: StickyMobileCTA has lg:hidden — should not be visible
    await expect(stickyCta).not.toBeVisible()
  })
})
