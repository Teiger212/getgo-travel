/**
 * The product enquiry hands off two shapes for one submission: machine keys for
 * the lead API (`contactSchema.answers`) and these human labels for the receipt
 * page. Keeping them apart is what lets /contact/confirm render without a
 * lookup table and without re-deriving anything from the wire payload.
 */

/** sessionStorage key. Written on submit, read and cleared once by the receipt. */
export const ENQUIRY_RECEIPT_KEY = "getgo:enquiry-receipt"

export type EnquiryReceiptRow = {
  label: string
  value: string
}

export type EnquiryReceipt = {
  name: string
  email: string
  /** Display name of the cruise or tour asked about. */
  product: string
  productSlug: string
  inquiryType: "cruise" | "tour"
  rows: EnquiryReceiptRow[]
}

function isRow(value: unknown): value is EnquiryReceiptRow {
  if (typeof value !== "object" || value === null) return false
  const row = value as Record<string, unknown>
  return typeof row.label === "string" && typeof row.value === "string"
}

/**
 * Parse whatever is in sessionStorage. It is same-origin data we wrote
 * ourselves, but it survives across navigations and deploys, so a stale or
 * hand-edited value must degrade to the empty state rather than throw.
 */
export function parseEnquiryReceipt(raw: string | null): EnquiryReceipt | null {
  if (!raw) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof parsed !== "object" || parsed === null) return null
  const candidate = parsed as Record<string, unknown>
  if (typeof candidate.name !== "string" || typeof candidate.email !== "string") return null
  if (typeof candidate.product !== "string") return null

  return {
    name: candidate.name,
    email: candidate.email,
    product: candidate.product,
    productSlug: typeof candidate.productSlug === "string" ? candidate.productSlug : "",
    inquiryType: candidate.inquiryType === "tour" ? "tour" : "cruise",
    rows: Array.isArray(candidate.rows) ? candidate.rows.filter(isRow) : [],
  }
}
