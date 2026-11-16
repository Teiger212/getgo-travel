import { describe, expect, it } from "vitest"
import { BRAND_EMAIL } from "../constants"
import { FALLBACK_PHONE, resolveSiteContact } from "../site-contact"

describe("resolveSiteContact", () => {
  it("builds WhatsApp, call and email links from the site settings", () => {
    const contact = resolveSiteContact({
      contactPhone: "+84 912 345 678",
      contactEmail: "team@example.com",
    })
    expect(contact.whatsappHref).toBe("https://wa.me/84912345678")
    expect(contact.telHref).toBe("tel:+84912345678")
    expect(contact.mailtoHref).toBe("mailto:team@example.com")
    expect(contact.phone).toBe("+84 912 345 678")
  })

  it("falls back to the brand defaults when settings are missing or blank", () => {
    const contact = resolveSiteContact({ contactPhone: " ", contactEmail: null })
    expect(contact.phone).toBe(FALLBACK_PHONE)
    expect(contact.email).toBe(BRAND_EMAIL)
    expect(resolveSiteContact(null).whatsappHref).toBe("https://wa.me/84862522029")
  })
})
