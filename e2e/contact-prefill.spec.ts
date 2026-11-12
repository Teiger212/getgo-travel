import { expect, test } from "@playwright/test"

// The URL-param entry point (/contact?product=…&type=…&checkin=…&guests=…) that
// inquiry CTAs link to. `checkin` and `guests` pre-fill the trip-enquiry form;
// `product` and `type` ride along in the payload and aren't shown.

test.describe("Contact Form Pre-Fill from Booking", () => {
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

  test("pre-fills arrival date and adults from booking params", async ({ page }) => {
    await page.goto(
      "/contact?product=Lan+Ha+Bay+%26+Cat+Ba&type=cruise&guests=3&checkin=2030-05-15",
    )

    await expect(page.getByLabel("When will you arrive?")).toHaveValue("2030-05-15")
    await expect(page.locator("#adults [aria-live]")).toHaveText("3")
  })

  test("without booking params the form starts at its defaults", async ({ page }) => {
    await page.goto("/contact?product=Some+Tour&type=tour")

    await expect(page.getByLabel("When will you arrive?")).toHaveValue("")
    await expect(page.locator("#adults [aria-live]")).toHaveText("1")
  })
})
