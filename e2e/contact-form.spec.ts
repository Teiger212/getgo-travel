import { expect, test } from "@playwright/test"

// The trip-enquiry form on /contact. Labels carry a required "*", so names that
// are prefixes of other labels are matched with an anchored pattern. Desktop viewport: the mobile sticky submit
// is display:none (lg:hidden), so the role locator resolves to the in-form one.

test.describe("Contact Form", () => {
  let pageErrors: Error[] = []

  test.beforeEach(async ({ page }) => {
    pageErrors = []
    page.on("pageerror", (error) => {
      pageErrors.push(error)
    })
    await page.goto("/contact")
    await expect(page.getByRole("main")).toBeVisible()
  })

  test.afterEach(async () => {
    expect(pageErrors, "Expected no uncaught JS errors").toHaveLength(0)
  })

  test("shows validation errors on empty submission", async ({ page }) => {
    await page.getByRole("button", { name: "Send to our team" }).click()

    await expect(page.getByText("Please tell us your name")).toBeVisible()
    await expect(page.getByText("Please add an email address")).toBeVisible()
    await expect(page.getByText("Please pick an arrival date")).toBeVisible()
  })

  test("shows invalid email error", async ({ page }) => {
    await page.getByLabel("Your name").fill("Test User")
    await page.getByRole("textbox", { name: /^Email/ }).fill("not-an-email")
    await page.getByRole("button", { name: "Send to our team" }).click()

    await expect(page.getByText("That email address doesn't look right")).toBeVisible()
    await expect(page.getByText("Please tell us your name")).not.toBeVisible()
  })

  test("required fields are labelled", async ({ page }) => {
    await expect(page.getByLabel("Your name")).toBeVisible()
    await expect(page.getByLabel("WhatsApp number")).toBeVisible()
    await expect(page.getByRole("textbox", { name: /^Email/ })).toBeVisible()
    await expect(page.getByLabel("When will you arrive?")).toBeVisible()
    await expect(page.getByLabel("How long will you stay?")).toBeVisible()
  })

  test("submit button is present and enabled", async ({ page }) => {
    const submit = page.getByRole("button", { name: "Send to our team" })
    await expect(submit).toBeVisible()
    await expect(submit).toBeEnabled()
  })
})
