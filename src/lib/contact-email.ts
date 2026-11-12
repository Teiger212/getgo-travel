import { render } from "@react-email/render"
import { Resend } from "resend"
import { type ContactEnquiryDetail, ContactEnquiryEmail } from "@/emails/contact-enquiry"

const TRANSIENT_RETRY_STATUSES = new Set([408, 409, 425, 429, 500, 502, 503, 504])
const MAX_ATTEMPTS = 3

/** Where enquiries land when `CONTACT_INBOX_EMAIL` is unset. */
const DEFAULT_INBOX = "info.getgotravel@gmail.com"

/** Extensible key/value answer carried through to the inbox verbatim. */
export interface ContactAnswerField {
  key: string
  value: string
}

export interface ContactSubmission {
  name: string
  /** Optional: a walk-in may leave only a phone number. Becomes the replyTo. */
  email?: string
  message: string
  /** Overrides the default "New enquiry…" subject line. */
  subject?: string
  phone?: string
  travelDates?: string
  groupSize?: string
  tripDuration?: string
  travelStyle?: string
  bookingIntent?: string
  occasion?: string
  destinations?: string
  product?: string
  type?: string
  cabin?: string
  guests?: string
  checkin?: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  utmTerm?: string
  utmContent?: string
  gclid?: string
  fbclid?: string
  landingPath?: string
  referrer?: string
  /**
   * Form answers that have no dedicated field. Rendered as their own rows so a
   * new question needs no change here.
   */
  answers?: ContactAnswerField[]
}

export type ContactEmailResult =
  | { ok: true; messageId: string }
  | { ok: false; reason: "missing_config" | "delivery_failed" }

interface ContactEmailConfig {
  apiKey: string
  from: string
  to: string
}

type EnvLike = Record<string, string | undefined>

function readConfig(env: EnvLike): ContactEmailConfig | null {
  const apiKey = env.RESEND_API_KEY?.trim()
  const fromEmail = env.RESEND_FROM_EMAIL?.trim()
  const fromName = env.RESEND_FROM_NAME?.trim() || "GetGo Travel"
  const to = env.CONTACT_INBOX_EMAIL?.trim() || DEFAULT_INBOX
  if (!apiKey || !fromEmail) {
    console.error("[contact-email] missing config", {
      hasApiKey: !!apiKey,
      hasFromEmail: !!fromEmail,
    })
    return null
  }
  return { apiKey, from: `${fromName} <${fromEmail}>`, to }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** `product_option` -> `Product option`, so the inbox reads as prose. */
function humanizeAnswerKey(key: string): string {
  const words = key.trim().replace(/_/g, " ")
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/**
 * Everything that is not identity or prose, as label/value rows. Same field set
 * the inbox has always carried, so nothing a sales agent relies on drops out.
 */
export function buildEnquiryDetails(data: ContactSubmission): ContactEnquiryDetail[] {
  const rows: ContactEnquiryDetail[] = []
  const push = (label: string, value?: string) => {
    if (value?.trim()) rows.push({ label, value: value.trim() })
  }

  push("Product", data.product)
  push("Enquiry type", data.type)
  push("Cabin", data.cabin)
  push("Travel dates", data.travelDates)
  push("Check-in", data.checkin)
  push("Group size", data.groupSize)
  push("Guests", data.guests)
  push("Trip length", data.tripDuration)
  push("Travel style", data.travelStyle)
  push("Booking intent", data.bookingIntent)
  push("Occasion", data.occasion)
  push("Destinations", data.destinations)
  for (const answer of data.answers ?? []) {
    push(humanizeAnswerKey(answer.key), answer.value)
  }
  push("UTM source", data.utmSource)
  push("UTM medium", data.utmMedium)
  push("UTM campaign", data.utmCampaign)
  push("UTM term", data.utmTerm)
  push("UTM content", data.utmContent)
  push("gclid", data.gclid)
  push("fbclid", data.fbclid)
  push("Landing page", data.landingPath)
  push("Referrer", data.referrer)

  return rows
}

/** Plain-text twin of the HTML body — deliverability, and phones with images off. */
export function buildEnquiryText(data: ContactSubmission, details: ContactEnquiryDetail[]): string {
  const lines = [
    `New enquiry from ${data.name.trim()}`,
    ...(data.email?.trim() ? [`Email: ${data.email.trim()}`] : []),
    ...(data.phone?.trim() ? [`Phone: ${data.phone.trim()}`] : []),
    "",
    data.message.trim(),
  ]
  if (details.length > 0) {
    lines.push("", "---", ...details.map((d) => `${d.label}: ${d.value}`))
  }
  return lines.join("\n")
}

function buildSubject(data: ContactSubmission): string {
  if (data.subject?.trim()) return data.subject.trim()
  const product = data.product?.trim()
  return product
    ? `New enquiry: ${product} — ${data.name.trim()}`
    : `New enquiry from ${data.name.trim()}`
}

/**
 * Critical path: deliver the inquiry to the team inbox. There is no second
 * channel behind this, so a failure here means the lead drops on the floor —
 * the caller surfaces a retryable error to the traveler rather than a
 * confirmation.
 */
export async function submitContactEnquiryByEmail(
  data: ContactSubmission,
  env: EnvLike = process.env,
): Promise<ContactEmailResult> {
  const cfg = readConfig(env)
  if (!cfg) return { ok: false, reason: "missing_config" }

  const details = buildEnquiryDetails(data)
  const text = buildEnquiryText(data, details)
  const replyTo = data.email?.trim() || undefined
  const preheader = data.message.trim().slice(0, 120)

  let html: string
  try {
    html = await render(
      ContactEnquiryEmail({
        name: data.name.trim(),
        email: replyTo,
        phone: data.phone?.trim() || undefined,
        message: data.message.trim(),
        preheader,
        details,
      }),
    )
  } catch (err) {
    console.error("[contact-email] render failed", {
      message: err instanceof Error ? err.message : "unknown",
    })
    return { ok: false, reason: "delivery_failed" }
  }

  const resend = new Resend(cfg.apiKey)
  let lastError: { statusCode?: number; message?: string } | null = null

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const { data: sent, error } = await resend.emails.send({
      from: cfg.from,
      to: cfg.to,
      ...(replyTo ? { replyTo } : {}),
      subject: buildSubject(data),
      html,
      text,
    })
    if (!error && sent?.id) {
      return { ok: true, messageId: sent.id }
    }
    lastError = (error ?? null) as { statusCode?: number; message?: string } | null
    const status = lastError?.statusCode
    const isTransient = typeof status === "number" && TRANSIENT_RETRY_STATUSES.has(status)
    if (!isTransient) break
    if (attempt < MAX_ATTEMPTS - 1) await sleep(250 * (attempt + 1))
  }

  console.error("[contact-email] send failed", {
    statusCode: lastError?.statusCode,
    message: lastError?.message?.slice(0, 300),
    from: cfg.from,
    to: cfg.to,
  })
  return { ok: false, reason: "delivery_failed" }
}
