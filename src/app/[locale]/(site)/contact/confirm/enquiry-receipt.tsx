"use client"

import { ArrowRight, Check, Compass, Mail } from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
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
  if (!isReady) return <div className="min-h-[480px]" />

  if (!receipt) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center sm:py-28">
        <span
          aria-hidden
          className="mx-auto flex size-14 items-center justify-center rounded-full bg-warm-sand text-ink/70"
        >
          <Compass className="size-7" />
        </span>
        <h1 className="mt-6 font-serif text-2xl leading-tight font-semibold text-foreground sm:text-[28px]">
          {labels.emptyTitle}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          {labels.emptyBody}
        </p>
        <div className="mt-8 flex flex-col items-center gap-4">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href="/cruises">
              {labels.browseCruises}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Button>
          <Link
            href="/tours"
            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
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
  const secondaryHref = receipt.inquiryType === "cruise" ? "/tours" : "/cruises"
  const secondaryLabel =
    receipt.inquiryType === "cruise" ? labels.browseTours : labels.browseCruises

  return (
    <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500">
      {/* Warm band carries the confirmation itself; the recap sits on the page
          below it so the two read as sent / what you sent, not one long card. */}
      <section className="bg-warm-sand">
        <div className="mx-auto max-w-xl px-5 py-14 text-center sm:py-20">
          <span
            aria-hidden
            className="mx-auto flex size-16 items-center justify-center rounded-full bg-success text-white shadow-sm"
          >
            <Check className="size-8" strokeWidth={2.5} />
          </span>
          <h1 className="mt-6 font-serif text-[28px] leading-[1.15] font-semibold text-balance text-ink sm:text-[34px]">
            {labels.title.replace("{name}", firstName)}
          </h1>
          <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-ink/75">
            {labels.body}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-xl px-5 pt-10 pb-16 sm:pt-12 sm:pb-20">
        {/* The recap: human labels straight from the payload, no lookup table. */}
        <section aria-labelledby="enquiry-recap-heading">
          <h2
            id="enquiry-recap-heading"
            className="text-[11px] font-bold tracking-[0.14em] text-muted-foreground uppercase"
          >
            {labels.recapHeading}
          </h2>
          <dl className="mt-3 divide-y rounded-2xl border bg-card px-5 shadow-xs">
            <ReceiptRow label={labels.productLabel} value={receipt.product} />
            <ReceiptRow label={labels.nameLabel} value={receipt.name} />
            <ReceiptRow label={labels.emailLabel} value={receipt.email} />
            {receipt.rows.map((row) => (
              <ReceiptRow key={`${row.label}-${row.value}`} label={row.label} value={row.value} />
            ))}
          </dl>
        </section>

        <p className="mt-5 flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
          <Mail className="mt-0.5 size-4 shrink-0 text-primary-strong" aria-hidden />
          <span>
            {labels.emailCopyNote.replace("{email}", receipt.email)}{" "}
            {labels.fallbackBody.replace("{email}", brandEmail)}
          </span>
        </p>

        <div className="mt-10 flex flex-col items-center gap-4 border-t pt-8">
          {productHref ? (
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href={productHref}>
                {labels.backToProduct}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
          ) : null}
          <Link
            href={secondaryHref}
            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {secondaryLabel}
          </Link>
        </div>
      </div>
    </div>
  )
}

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 py-3.5 sm:grid-cols-[9rem_1fr] sm:items-baseline sm:gap-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-[14px] leading-relaxed font-medium break-words text-foreground">
        {value}
      </dd>
    </div>
  )
}
