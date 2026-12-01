"use client"

import { format } from "date-fns"
import {
  Calendar as CalendarIcon,
  ChevronDown,
  FileCheck2,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { type ReactNode, useState } from "react"
import { EnquiryCta } from "@/components/product/v2/enquiry-cta"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { usePathname, useRouter } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

export type RailOption = {
  name: string
  price?: number | null
}

export type BookingRailLabels = {
  from: string
  perGuest: string
  /** Pricing basis under the price (guests per cabin, single supplement). */
  priceNote?: string
  /** Variant picker legend — only needed when `cabins` is non-empty. */
  cabinHeading?: string
  datesHeading: string
  selectDate: string
  guestsHeading: string
  decreaseGuests: string
  increaseGuests: string
  subtotalLabel: string
  totalLabel: string
  estimateNote: string
  ctaLabel: string
  /** Shown in place of the totals band when the product has no public price. */
  priceOnRequest?: string
  /** Sub-line under `priceOnRequest`. */
  priceOnRequestNote?: string
  footnote: string
  /** Heading of the caveat block. Omit to fall back to `footnote` alone. */
  noticeHeading?: string
  /** Caveat bullets — what the estimate is and is not. */
  noticeItems?: string[]
  /** De-risks the click: nothing is booked or charged from this page. */
  trustNoCharge?: string
  /** Tour-operator licence line. Omitted until a real number is configured. */
  trustLicence?: string
  policyHeading: string
  policyBody: string
}

type BookingRailProps = {
  price: number
  /** Priced variants (cruise cabins). Tours have none — the picker is skipped. */
  cabins?: RailOption[]
  ctaHref: string
  product: string
  labels: BookingRailLabels
  /** Square wishlist button rendered beside the CTA (spec §5.11 step 5). */
  wishlist?: ReactNode
  /** Analytics attribution — the rail serves both cruises and tours. */
  inquiryType?: "cruise" | "tour"
  surface?: string
  /** Row title above the stepper when there is no variant picker. */
  unitLabel?: string
}

const MAX_GUESTS = 20
/** Above this many cabins the picker collapses so the CTA stays on screen. */
const CABIN_COLLAPSE_THRESHOLD = 4
const CABINS_VISIBLE_COLLAPSED = 3

/**
 * Booking configurator. Section order: option, date + guests, total, CTA, then
 * the caveat, trust and policy blocks. The part above the CTA is kept compact
 * — one-line cabin rows, date and guests on one row, a single total line — so
 * the CTA lands above the fold on a 768px laptop without the card scrolling on
 * its own. Long cabin lists also collapse to three rows behind a "show more"
 * toggle. Unlike the reference rail the date lives here rather than "at
 * checkout".
 */
export function BookingRail({
  price,
  cabins = [],
  ctaHref,
  product,
  labels,
  wishlist,
  inquiryType = "cruise",
  surface = "cruise_v2_rail",
}: BookingRailProps) {
  // Plural-sensitive and state-driven, so it is read here rather than passed
  // down as a pre-rendered label like the rest of the copy.
  const tv = useTranslations("common")
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [policyOpen, setPolicyOpen] = useState(false)
  const [cabinsExpanded, setCabinsExpanded] = useState(false)

  const checkinParam = searchParams.get("checkin") ?? ""
  const guestsParam = searchParams.get("guests")
  const guests = guestsParam ? Number(guestsParam) : 2
  const checkIn = checkinParam ? new Date(checkinParam) : undefined
  const cabinParam = searchParams.get("cabin") ?? cabins[0]?.name ?? ""

  const setParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value)
    else params.delete(key)
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  const selectedCabin = cabins.find((cabin) => cabin.name === cabinParam) ?? cabins[0]
  const unitPrice = selectedCabin?.price ?? price
  const estimate = unitPrice * guests

  // Collapsed, the picker shows the first rows — with the selected cabin
  // swapped into the last slot when it falls outside them, so the guest always
  // sees their own choice.
  const cabinsCollapsible = cabins.length > CABIN_COLLAPSE_THRESHOLD
  let visibleCabins = cabins
  if (cabinsCollapsible && !cabinsExpanded) {
    visibleCabins = cabins.slice(0, CABINS_VISIBLE_COLLAPSED)
    if (selectedCabin && !visibleCabins.includes(selectedCabin)) {
      visibleCabins = [...visibleCabins.slice(0, CABINS_VISIBLE_COLLAPSED - 1), selectedCabin]
    }
  }

  const ctaSep = ctaHref.includes("?") ? "&" : "?"
  const ctaParams = new URLSearchParams()
  if (checkinParam) ctaParams.set("checkin", checkinParam)
  if (guestsParam) ctaParams.set("guests", guestsParam)
  if (cabinParam) ctaParams.set("cabin", cabinParam)
  const ctaQuery = ctaParams.toString()

  const eyebrow = "text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase"

  // `self-start` keeps the aside as tall as its card rather than stretching to
  // the grid row. The card renders in full — no internal scroll — but the
  // aside itself sticks near the top of the viewport as the page scrolls.
  return (
    <aside className="lg:sticky lg:top-[126px] lg:self-start">
      <div className="overflow-hidden rounded-2xl border bg-card shadow-[0_0_40px_rgba(0,0,0,0.06)]">
        {/* 1 — OPTION: one line per cabin, name left and price right, so the
            whole list compares at a glance without eating the rail. */}
        {cabins.length > 0 && (
          <fieldset className="border-b px-5 py-3.5">
            <legend className={cn("mb-2", eyebrow)}>{labels.cabinHeading}</legend>
            <div id="booking-rail-cabins" className="space-y-1.5">
              {visibleCabins.map((cabin) => {
                const selected = cabin.name === selectedCabin?.name
                return (
                  <label
                    key={cabin.name}
                    className={cn(
                      "flex min-h-11 cursor-pointer lg:min-h-10 items-center gap-2.5 rounded-lg border px-3 transition-colors",
                      selected ? "border-primary bg-primary/5" : "hover:bg-muted",
                    )}
                  >
                    <input
                      type="radio"
                      name="cabin"
                      value={cabin.name}
                      checked={selected}
                      onChange={() => {
                        setParam("cabin", cabin.name)
                        setCabinsExpanded(false)
                      }}
                      className="size-4 shrink-0 accent-[var(--primary)]"
                    />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-foreground">
                      {cabin.name}
                    </span>
                    {cabin.price ? (
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        ${cabin.price}
                      </span>
                    ) : null}
                  </label>
                )
              })}
            </div>
            {cabinsCollapsible && (
              <button
                type="button"
                onClick={() => setCabinsExpanded((expanded) => !expanded)}
                aria-expanded={cabinsExpanded}
                aria-controls="booking-rail-cabins"
                className="mt-1.5 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold text-primary-strong transition-colors hover:bg-muted"
              >
                {cabinsExpanded
                  ? tv("railCabinsShowLess")
                  : tv("railCabinsShowMore", { count: cabins.length - visibleCabins.length })}
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none",
                    cabinsExpanded && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>
            )}
          </fieldset>
        )}

        {/* 2 — DATE + GUESTS share one row (spec §7 fix 5: the date is not
            deferred to checkout). */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b px-5 py-3.5">
          <div className="min-w-0 space-y-1.5">
            <p className={eyebrow}>{labels.datesHeading}</p>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "h-11 w-full justify-start px-3 text-left font-normal",
                    !checkIn && "text-muted-foreground",
                  )}
                >
                  <CalendarIcon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {checkIn ? format(checkIn, "PP") : labels.selectDate}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={checkIn}
                  onSelect={(date) => {
                    setParam("checkin", date ? format(date, "yyyy-MM-dd") : "")
                    setCalendarOpen(false)
                  }}
                  disabled={(date) => date < new Date()}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-1.5">
            <p className={eyebrow}>{labels.guestsHeading}</p>
            <div className="flex h-11 items-center rounded-md border">
              <button
                type="button"
                onClick={() => setParam("guests", String(Math.max(1, guests - 1)))}
                disabled={guests <= 1}
                aria-label={labels.decreaseGuests}
                className="flex h-full w-9 items-center justify-center rounded-l-md text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
              >
                <Minus className="size-3.5" aria-hidden="true" />
              </button>
              <span
                className="min-w-7 text-center text-sm font-semibold tabular-nums"
                aria-live="polite"
                aria-atomic="true"
              >
                {guests}
              </span>
              <button
                type="button"
                onClick={() => setParam("guests", String(Math.min(MAX_GUESTS, guests + 1)))}
                disabled={guests >= MAX_GUESTS}
                aria-label={labels.increaseGuests}
                className="flex h-full w-9 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
              >
                <Plus className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* 3 — TOTAL: one line, with the arithmetic under the label. No public
            price → inquiry framing instead. */}
        {unitPrice > 0 ? (
          <div className="bg-muted px-5 py-3.5">
            <div className="flex items-end justify-between gap-3">
              <span className="min-w-0">
                <span className="block text-sm font-bold text-foreground">{labels.totalLabel}</span>
                <span className="block text-xs text-muted-foreground tabular-nums">
                  ${unitPrice} {labels.perGuest} × {guests}
                </span>
              </span>
              <span className="text-[22px] leading-none font-extrabold text-foreground tabular-nums">
                ${estimate}
              </span>
            </div>
            {labels.priceNote ? (
              <p className="mt-2 text-xs leading-relaxed whitespace-pre-line text-muted-foreground">
                {labels.priceNote}
              </p>
            ) : null}
            {/* The caveat block under the CTA already says this in full. */}
            {labels.noticeItems?.length ? null : (
              <p className="mt-2 text-xs text-muted-foreground">{labels.estimateNote}</p>
            )}
          </div>
        ) : labels.priceOnRequest ? (
          <div className="bg-muted px-5 py-3.5">
            <p className="text-sm font-bold text-foreground">{labels.priceOnRequest}</p>
            {labels.priceOnRequestNote ? (
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {labels.priceOnRequestNote}
              </p>
            ) : null}
            {labels.priceNote ? (
              <p className="mt-1.5 text-xs leading-relaxed whitespace-pre-line text-muted-foreground">
                {labels.priceNote}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* 4 — CTA, directly under the total so neither a long cabin list nor
            the caveat can push it below the fold. */}
        <div className="flex items-center gap-2 px-5 pt-4">
          <EnquiryCta
            label={labels.ctaLabel}
            surface={surface}
            inquiryType={inquiryType}
            product={product}
            prefill={{
              option: cabinParam || undefined,
              departureDate: checkinParam || undefined,
              adults: guests,
            }}
            fallbackHref={ctaQuery ? `${ctaHref}${ctaSep}${ctaQuery}` : ctaHref}
            // `min-w-0` + wrapping: a long label (Japanese) must shrink or wrap
            // rather than push the save button out of the card on a 360px phone.
            buttonProps={{
              className:
                "h-12 min-w-0 flex-1 px-3 text-sm leading-tight font-bold whitespace-normal",
            }}
          />
          {wishlist}
        </div>

        {/* 5 — CAVEAT: say plainly what the estimate is not, right beside the
            button it qualifies. */}
        <div className="px-5 pt-3 pb-4">
          {labels.noticeItems && labels.noticeItems.length > 0 ? (
            <div className="border-l-[3px] border-golden-hour bg-warm-sand px-3 py-2.5 text-ink">
              {labels.noticeHeading ? (
                <p className="flex items-center gap-1.5 text-xs font-bold">
                  <TriangleAlert className="size-3.5 shrink-0 text-golden-hour" aria-hidden />
                  {labels.noticeHeading}
                </p>
              ) : null}
              <ul className="mt-1.5 space-y-1 text-xs leading-relaxed">
                {labels.noticeItems.map((item) => (
                  <li key={item} className="flex gap-1.5">
                    <span aria-hidden className="select-none">
                      &middot;
                    </span>
                    <span className="min-w-0 whitespace-pre-line">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="border-l-[3px] border-golden-hour bg-warm-sand px-3 py-2.5 text-xs leading-relaxed text-ink">
              {labels.footnote}
            </p>
          )}
        </div>

        {/* 6 — TRUST. Proof, not scam framing: what cannot happen here, and
            the registration we actually hold. */}
        {labels.trustNoCharge || labels.trustLicence ? (
          <ul className="space-y-1.5 border-t bg-secondary/50 px-5 py-3.5">
            {labels.trustNoCharge ? (
              <li className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
                <Lock className="mt-px size-3.5 shrink-0" aria-hidden />
                {labels.trustNoCharge}
              </li>
            ) : null}
            {labels.trustLicence ? (
              <li className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
                <FileCheck2 className="mt-px size-3.5 shrink-0" aria-hidden />
                {labels.trustLicence}
              </li>
            ) : null}
          </ul>
        ) : null}

        {/* 7 — CANCELLATION POLICY */}
        <div className="border-t px-5 py-3.5">
          <button
            type="button"
            onClick={() => setPolicyOpen((open) => !open)}
            aria-expanded={policyOpen}
            className="flex w-full items-center justify-between gap-2 text-left"
          >
            <span className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.08em] text-primary-strong uppercase">
              <ShieldCheck className="size-4" aria-hidden="true" />
              {labels.policyHeading}
            </span>
            <ChevronDown
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
                policyOpen && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>
          {policyOpen && (
            <p className="mt-2.5 text-xs leading-[1.5] whitespace-pre-line text-muted-foreground">
              {labels.policyBody}
            </p>
          )}
        </div>
      </div>
    </aside>
  )
}
