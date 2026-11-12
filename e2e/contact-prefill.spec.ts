import { expect, type Request, test } from "@playwright/test"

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
    await expect(
      page.getByRole("group", { name: "Adults", exact: true }).getByText("3", { exact: true }),
    ).toBeVisible()
  })

  test("without booking params the form starts at its defaults", async ({ page }) => {
    await page.goto("/contact?product=Some+Tour&type=tour")

    await expect(page.getByLabel("When will you arrive?")).toHaveValue("")
    await expect(
      page.getByRole("group", { name: "Adults", exact: true }).getByText("1", { exact: true }),
    ).toBeVisible()
  })
})

test.describe("Contact Form forwards the booked product", () => {
  // The submit is a server action: a POST to the page URL with a `Next-Action`
  // header. It is held here and never reaches the server, so no enquiry email
  // goes out (CI has no RESEND_API_KEY; a local dev server may have a real one).
  test("product and type params reach the enquiry payload", async ({ page }) => {
    let resolveAction: (request: Request) => void = () => {}
    const actionRequest = new Promise<Request>((resolve) => {
      resolveAction = resolve
    })
    // Holds every POST to the page, not only ones that look like the action, so
    // a change in how actions are sent fails the assertion below instead of
    // letting a real enquiry through.
    await page.route(
      (url) => url.pathname.endsWith("/contact"),
      (route) => {
        const request = route.request()
        if (request.method() !== "POST") return route.fallback()
        resolveAction(request)
        // Left pending: the page closes with the test.
      },
    )

    await page.goto(
      "/contact?product=Lan+Ha+Bay+%26+Cat+Ba&type=cruise&guests=2&checkin=2030-05-15",
    )

    await page.getByLabel("Your name").fill("Test Traveler")
    await page.getByLabel("WhatsApp number").fill("912345678")
    await page.getByRole("textbox", { name: /^Email/ }).fill("traveler@example.com")
    await page.getByLabel("How long will you stay?").click()
    await page.getByRole("option", { name: "4–7 days" }).click()
    await page.getByRole("radio", { name: /4-star/ }).click()
    await page.getByLabel("When are you planning to book?").click()
    await page.getByRole("option", { name: "Just exploring options" }).click()
    await page.getByRole("button", { name: "Send to our team" }).click()

    const request = await actionRequest
    expect(request.headers()["next-action"], "Expected a server action request").toBeTruthy()
    // A plain-object argument is encoded as a JSON array of the action's arguments.
    const [payload] = JSON.parse(request.postData() ?? "[]")
    expect(payload).toMatchObject({ product: "Lan Ha Bay & Cat Ba", type: "cruise" })
  })
})
