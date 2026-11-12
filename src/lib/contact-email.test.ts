import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  send: vi.fn(),
}))

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: mocks.send }
  },
}))

import {
  buildEnquiryDetails,
  buildEnquiryText,
  type ContactSubmission,
  submitContactEnquiryByEmail,
} from "@/lib/contact-email"

const ENV = {
  RESEND_API_KEY: "re_test",
  RESEND_FROM_EMAIL: "hello@send.example.com",
  RESEND_FROM_NAME: "GetGo Travel",
  CONTACT_INBOX_EMAIL: "inbox@example.com",
}

const VALID: ContactSubmission = {
  name: "Taylor Guest",
  email: "traveler@example.com",
  message: "We are planning a three day cruise and need family cabin recommendations.",
}

describe("buildEnquiryDetails", () => {
  it("skips blank fields and humanizes answer keys", () => {
    const details = buildEnquiryDetails({
      ...VALID,
      product: "Heritage Line",
      occasion: "   ",
      answers: [{ key: "product_option", value: "Ocean suite" }],
    })

    expect(details).toEqual([
      { label: "Product", value: "Heritage Line" },
      { label: "Product option", value: "Ocean suite" },
    ])
    expect(details.some((d) => d.label === "Occasion")).toBe(false)
  })
})

describe("buildEnquiryText", () => {
  it("includes identity, message, and the detail rows", () => {
    const details = buildEnquiryDetails({ ...VALID, product: "Heritage Line" })
    const text = buildEnquiryText({ ...VALID, phone: "+84901234567" }, details)

    expect(text).toContain("New enquiry from Taylor Guest")
    expect(text).toContain("Email: traveler@example.com")
    expect(text).toContain("Phone: +84901234567")
    expect(text).toContain(VALID.message)
    expect(text).toContain("Product: Heritage Line")
  })
})

describe("submitContactEnquiryByEmail", () => {
  beforeEach(() => {
    mocks.send.mockReset()
  })

  it("returns missing_config when the API key is absent", async () => {
    const result = await submitContactEnquiryByEmail(VALID, { ...ENV, RESEND_API_KEY: "" })

    expect(result).toEqual({ ok: false, reason: "missing_config" })
    expect(mocks.send).not.toHaveBeenCalled()
  })

  it("sends to the team inbox with the traveler as replyTo", async () => {
    mocks.send.mockResolvedValue({ data: { id: "msg_1" }, error: null })

    const result = await submitContactEnquiryByEmail(
      { ...VALID, product: "Heritage Line", type: "cruise" },
      ENV,
    )

    expect(result).toEqual({ ok: true, messageId: "msg_1" })
    expect(mocks.send).toHaveBeenCalledTimes(1)
    const payload = mocks.send.mock.calls[0][0]
    expect(payload.to).toBe("inbox@example.com")
    expect(payload.from).toBe("GetGo Travel <hello@send.example.com>")
    expect(payload.replyTo).toBe("traveler@example.com")
    expect(payload.subject).toBe("New enquiry: Heritage Line — Taylor Guest")
    expect(payload.html).toContain("Taylor Guest")
    expect(payload.text).toContain("Product: Heritage Line")
  })

  it("sends without a replyTo when there is no email, and honours a subject override", async () => {
    mocks.send.mockResolvedValue({ data: { id: "msg_3" }, error: null })

    const result = await submitContactEnquiryByEmail(
      {
        name: "Walk-in Guest",
        phone: "+84528983439",
        message: "Asked about Heritage Line.",
        subject: "Walk-in: Walk-in Guest — cruise",
      },
      ENV,
    )

    expect(result).toEqual({ ok: true, messageId: "msg_3" })
    const payload = mocks.send.mock.calls[0][0]
    expect(payload.replyTo).toBeUndefined()
    expect(payload.subject).toBe("Walk-in: Walk-in Guest — cruise")
    expect(payload.text).not.toContain("Email:")
    expect(payload.text).toContain("Phone: +84528983439")
    expect(payload.html).not.toContain("mailto:")
  })

  it("falls back to the default inbox when CONTACT_INBOX_EMAIL is unset", async () => {
    mocks.send.mockResolvedValue({ data: { id: "msg_2" }, error: null })

    await submitContactEnquiryByEmail(VALID, { ...ENV, CONTACT_INBOX_EMAIL: undefined })

    expect(mocks.send.mock.calls[0][0].to).toBe("info.getgotravel@gmail.com")
  })

  it("retries transient failures and succeeds", async () => {
    mocks.send
      .mockResolvedValueOnce({ data: null, error: { statusCode: 503, message: "unavailable" } })
      .mockResolvedValueOnce({ data: { id: "msg_3" }, error: null })

    const result = await submitContactEnquiryByEmail(VALID, ENV)

    expect(result).toEqual({ ok: true, messageId: "msg_3" })
    expect(mocks.send).toHaveBeenCalledTimes(2)
  })

  it("does not retry a persistent failure", async () => {
    mocks.send.mockResolvedValue({ data: null, error: { statusCode: 422, message: "bad domain" } })

    const result = await submitContactEnquiryByEmail(VALID, ENV)

    expect(result).toEqual({ ok: false, reason: "delivery_failed" })
    expect(mocks.send).toHaveBeenCalledTimes(1)
  })
})
