import { expect, type Page } from "@playwright/test"

/**
 * For assertions that wait on a server render. Client navigations, including
 * `router.replace` from filters, commit the URL only once the RSC payload
 * arrives, and on-demand pages fetch live Sanity data. A slow CI runner can
 * take well over the default 5s (#46).
 */
export const SERVER_RENDER = { timeout: 15_000 }

/** The URL a client navigation lands on, allowing for a slow server render. */
export async function expectUrl(page: Page, url: RegExp) {
  await expect(page).toHaveURL(url, SERVER_RENDER)
}

/**
 * Waits until a cruise or tour listing has rendered its results: a card, or the
 * empty state when nothing matches. Either one counts, so emptying a listing in
 * Sanity can't fail an unrelated deploy. Works at any viewport, unlike the
 * desktop-only filter toolbar.
 */
export async function waitForListing(page: Page) {
  await expect(
    page.locator("[data-slot='card']").or(page.getByTestId("empty-state")).first(),
  ).toBeVisible()
}

/** Picking a sort option on a listing page writes it to the URL. */
export async function expectSortUpdatesUrl(page: Page, path: string) {
  await page.goto(path)
  await waitForListing(page)

  await page.getByRole("combobox").filter({ hasText: "Top rated" }).click()
  await page.getByRole("option", { name: "Price: low to high" }).click()

  await expectUrl(page, /sort=price-asc/)
}
