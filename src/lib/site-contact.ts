import { BRAND_EMAIL } from "@/lib/constants"

/** Used whenever site settings carry no phone number. */
export const FALLBACK_PHONE = "+84 862 522 029"

export interface SiteContact {
  /** Phone as editors typed it, for display. */
  phone: string
  email: string
  telHref: string
  whatsappHref: string
  zaloHref: string
  mailtoHref: string
}

/**
 * Phone and email from site settings, falling back to the brand defaults, with
 * the links every contact surface needs. The top contact strip and the mobile
 * tab bar both read this, so they can never disagree.
 */
export function resolveSiteContact(
  settings?: { contactPhone?: string | null; contactEmail?: string | null } | null,
): SiteContact {
  const phone = settings?.contactPhone?.trim() || FALLBACK_PHONE
  const email = settings?.contactEmail?.trim() || BRAND_EMAIL
  const phoneDigits = phone.replace(/[^\d+]/g, "")
  const chatDigits = phoneDigits.replace(/\D/g, "")

  return {
    phone,
    email,
    telHref: `tel:${phoneDigits}`,
    whatsappHref: `https://wa.me/${chatDigits}`,
    zaloHref: `https://zalo.me/${chatDigits}`,
    mailtoHref: `mailto:${email}`,
  }
}
