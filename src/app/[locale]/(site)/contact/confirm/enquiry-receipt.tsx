"use client"

import { CheckCircle2, Compass, Mail } from "lucide-react"
import { useEffect, useState } from "react"
import { Link } from "@/i18n/navigation"
import {
  ENQUIRY_RECEIPT_KEY,
  type EnquiryReceipt,
  parseEnquiryReceipt,
} from "@/lib/enquiry-receipt"

export type ReceiptLabels = {
  title: string
  body: string
  recapHeading: string
  productLabel: string
  nameLabel: string
  emailLabel: string
  emailCopyNote: string
  fallbackBody: string
  backToProduct: string
  browseCruises: string
  browseTours: string
  emptyTitle: string
  emptyBody: string
}

type EnquiryReceiptPanelProps = {
  labels: ReceiptLabels
  brandEmail: string
}

/**
 * Renders the recap of the enquiry the traveler just sent. The payload is read
 * from sessionStorage exactly once and cleared, so a refresh or a bookmark
 * lands on the empty state rather than re-showing a stale receipt.
 */
export function EnquiryReceiptPanel({ labels, brandEmail }: EnquiryReceiptPanelProps) {
  const [receipt, setReceipt] = useState<EnquiryReceipt | null>(null)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(ENQUIRY_RECEIPT_KEY)
      sessionStorage.removeItem(ENQUIRY_RECEIPT_KEY)
      setReceipt(parseEnquiryReceipt(raw))
    } catch {
      // Private mode or blocked storage — the empty state is still correct.
    }
    setIsReady(true)
  }, [])

  // Nothing renders until the read has happened: flashing the empty state and
  // then replacing it with a receipt reads as a bug.
  if (!isReady) return <div className="min-h-[420px]" />

  if (!receipt) {
    return (
      <div className="mx-auto max-w-lg px-5 py-16 text-center sm:py-20">
        <span
          aria-hidden
          className="mx-auto flex size-14 items-center justify-center rounded-full bg-secondary text-muted-foreground"
        >
          <Compass className="size-7" />
        </span>
        <h1 className="mt-5 font-serif text-2xl font-semibold text-foreground">
          {labels.emptyTitle}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{labels.emptyBody}</p>
        <div className="mt-7 flex flex-col items-center gap-3">
          <Link
            href="/cruises"
            className="text-sm font-semibold text-primary-strong hover:underline"
          >
            {labels.browseCruises} &rarr;
          </Link>
          <Link
            href="/tours"
            className="text-sm text-muted-foreground hover:text-foreground hover:underline"
          >
            {labels.browseTours}
          </Link>
        </div>
      </div>
    )
  }

  const firstName = receipt.name.trim().split(/\s+/)[0] || receipt.name.trim()
  const productHref =
    receipt.productSlug &&
    (receipt.inquiryType === "cruise"
      ? `/cruises/${receipt.productSlug}`
      : `/tours/${receipt.productSlug}`)

  return (
    <div className="mx-auto max-w-xl px-5 py-12 sm:py-16">
      <div className="text-center">
        <span
          aria-hidden
          className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary-strong"
        >
          <CheckCircle2 className="size-7" />
        </span>
        <h1 className="mt-5 font-serif text-[26px] leading-tight font-semibold text-foreground sm:text-3xl">
          {labels.title.replace("{name}", firstName)}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{labels.body}</p>
      </div>

      {/* The recap: human labels straight from the payload, no lookup table. */}
      <div className="mt-8 overflow-hidden rounded-2xl border bg-card">
        <h2 className="border-b bg-secondary px-5 py-3 text-[11px] font-bold tracking-[0.1em] text-muted-foreground uppercase">
          {labels.recapHeading}
        </h2>
        <dl className="divide-y">
          <ReceiptRow label={labels.productLabel} value={receipt.product} />
          <ReceiptRow label={labels.nameLabel} value={receipt.name} />
          <ReceiptRow label={labels.emailLabel} value={receipt.email} />
          {receipt.rows.map((row) => (
            <ReceiptRow key={`${row.label}-${row.value}`} label={row.label} value={row.value} />
          ))}
        </dl>
      </div>

      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <Mail className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span>
          {labels.emailCopyNote.replace("{email}", receipt.email)}{" "}
          {labels.fallbackBody.replace("{email}", brandEmail)}
        </span>
      </p>

      <div className="mt-8 flex flex-col items-center gap-3">
        {productHref ? (
          <Link
            href={productHref}
            className="text-sm font-semibold text-primary-strong hover:underline"
          >
            {labels.backToProduct} &rarr;
          </Link>
        ) : null}
        <Link
          href={receipt.inquiryType === "cruise" ? "/tours" : "/cruises"}
          className="text-sm text-muted-foreground hover:text-foreground hover:underline"
        >
          {receipt.inquiryType === "cruise" ? labels.browseTours : labels.browseCruises}
        </Link>
      </div>
    </div>
  )
}

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-5 py-3">
      <dt className="shrink-0 text-xs text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right text-[13px] font-medium break-words text-foreground">
        {value}
      </dd>
    </div>
  )
}
