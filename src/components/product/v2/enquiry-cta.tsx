"use client"

import { useLocale } from "next-intl"
import type { ComponentProps } from "react"
import { ContactCtaButton } from "@/components/analytics/contact-cta-button"
import { type EnquiryPrefill, useEnquiry } from "@/components/product/v2/enquiry-dialog"
import { Button } from "@/components/ui/button"
import { usePathname } from "@/i18n/navigation"
import { readAttributionState } from "@/lib/analytics/attribution"
import { trackContactCtaClick } from "@/lib/analytics/events"

type EnquiryCtaProps = {
  label: string
  surface: string
  product?: string
  inquiryType?: string
  /** Rail state carried into the dialog so nothing is re-entered. */
  prefill?: EnquiryPrefill
  /** Used only when no `EnquiryProvider` is mounted above this button. */
  fallbackHref: string
  buttonProps?: Omit<ComponentProps<typeof Button>, "asChild" | "children">
}

/**
 * The enquiry CTA. A real `<button>` when the dialog is available — the
 * reference implementation ships an `<a href="#">`, which pollutes history and
 * lies to screen readers — and a link to /contact when it is not, so the CTA
 * still works on pages that have not mounted the provider.
 */
export function EnquiryCta({
  buttonProps,
  fallbackHref,
  inquiryType,
  label,
  prefill,
  product,
  surface,
}: EnquiryCtaProps) {
  const enquiry = useEnquiry()
  const locale = useLocale()
  const pathname = usePathname()

  if (!enquiry) {
    return (
      <ContactCtaButton
        href={fallbackHref}
        label={label}
        surface={surface}
        inquiryType={inquiryType}
        product={product}
        cabin={prefill?.option}
        guests={prefill?.adults ? String(prefill.adults) : undefined}
        checkin={prefill?.departureDate}
        buttonProps={buttonProps}
      />
    )
  }

  return (
    <Button
      {...buttonProps}
      type="button"
      onClick={() => {
        trackContactCtaClick({
          attribution: readAttributionState(),
          cabin: prefill?.option,
          checkin: prefill?.departureDate,
          // No navigation happens, but the funnel reports on this field — name
          // the dialog so it is distinguishable from a real /contact hop.
          destinationPath: `${pathname}#enquiry`,
          guests: prefill?.adults ? String(prefill.adults) : undefined,
          inquiryType,
          locale,
          pagePath: pathname,
          product,
          surface,
        })
        enquiry.open(prefill)
      }}
    >
      {label}
    </Button>
  )
}
