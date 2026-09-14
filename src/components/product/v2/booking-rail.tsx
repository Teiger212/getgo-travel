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

/**
 * Booking configurator. Section order follows spec §5.11 — option, date, guests,
 * totals band, CTA block, policy. Unlike the reference rail the date lives here
 * rather than "at checkout". The card renders at full height and scrolls with
 * the page; no section scrolls on its own.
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
  unitLabel,
}: BookingRailProps) {
  // Plural-sensitive and state-driven, so it is read here rather than passed
  // down as a pre-rendered label like the rest of the copy.
  const tv = useTranslations("common")
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [policyOpen, setPolicyOpen] = useState(false)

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
        {/* 1 — OPTION */}
        {cabins.length > 0 && (
          <fieldset className="border-b px-5 py-4">
            <legend className={cn("mb-2.5", eyebrow)}>{labels.cabinHeading}</legend>
            <div className="space-y-2">
              {cabins.map((cabin) => {
                const selected = cabin.name === selectedCabin?.name
                return (
                  <label
                    key={cabin.name}
                    className={cn(
                      "flex cursor-pointer items-start gap-2.5 rounded-lg border px-3.5 py-3 transition-colors",
                      selected ? "border-primary bg-primary/5" : "hover:bg-muted",
                    )}
                  >
                    <input
                      type="radio"
                      name="cabin"
                      value={cabin.name}
                      checked={selected}
                      onChange={() => setParam("cabin", cabin.name)}
                      className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold text-foreground">
                        {cabin.name}
                      </span>
                      {cabin.price ? (
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          ${cabin.price} {labels.perGuest}
                        </span>
                      ) : null}
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        )}

        {/* 2 — DEPARTURE DATE (spec §7 fix 5: not deferred to checkout) */}
        <div className="space-y-1.5 border-b px-5 py-4">
          <p className={eyebrow}>{labels.datesHeading}</p>
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "h-11 w-full justify-start text-left font-normal",
                  !checkIn && "text-muted-foreground",
                )}
              >
                <CalendarIcon className="mr-2 size-4" aria-hidden="true" />
                {checkIn ? format(checkIn, "PPP") : labels.selectDate}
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

        {/* 3 — GUESTS: eyebrow + count pill, then one priced row with a stepper */}
        <div className="border-b px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <p className={eyebrow}>{labels.guestsHeading}</p>
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-foreground tabular-nums">
              {tv("guestCount", { count: guests })}
            </span>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-foreground">
                {selectedCabin?.name ?? unitLabel ?? labels.guestsHeading}
              </p>
              {unitPrice > 0 && (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  ${unitPrice} {labels.perGuest}
                </p>
              )}
            </div>

            <div className="flex h-[30px] shrink-0 items-center rounded-md border">
              <button
                type="button"
                onClick={() => setParam("guests", String(Math.max(1, guests - 1)))}
                disabled={guests <= 1}
                aria-label={labels.decreaseGuests}
                className="flex size-[30px] items-center justify-center rounded-l-md text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
              >
                <Minus className="size-3.5" aria-hidden="true" />
              </button>
              <span
                className="min-w-7 text-center text-[13px] font-semibold tabular-nums"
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
                className="flex size-[30px] items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
              >
                <Plus className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* 4 — TOTALS band. No public price → inquiry framing instead. */}
        {unitPrice > 0 ? (
          <div className="bg-muted px-5 py-4">
            <div className="flex items-baseline justify-between text-[13px]">
              <span className="text-muted-foreground">{labels.subtotalLabel}</span>
              <span className="font-semibold text-foreground tabular-nums">${estimate}</span>
            </div>
            <div className="my-3 h-px bg-border" />
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-bold text-foreground">{labels.totalLabel}</span>
              <span className="text-[22px] font-extrabold text-foreground tabular-nums">
                ${estimate}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">{labels.estimateNote}</p>
          </div>
        ) : labels.priceOnRequest ? (
          <div className="bg-muted px-5 py-4">
            <p className="text-sm font-bold text-foreground">{labels.priceOnRequest}</p>
            {labels.priceOnRequestNote ? (
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {labels.priceOnRequestNote}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* 5 — CTA block. The sequence is the design: show a price, let them
            move it, say plainly what it is not, then put a person next to the
            caveat and de-risk the click. */}
        <div className="space-y-3 px-5 py-4">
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
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="border-l-[3px] border-golden-hour bg-warm-sand px-3 py-2.5 text-xs leading-relaxed text-ink">
              {labels.footnote}
            </p>
          )}
          <div className="flex items-center gap-2">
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
              buttonProps={{ className: "h-12 flex-1 text-sm font-bold" }}
            />
            {wishlist}
          </div>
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
            <p className="mt-2.5 text-xs leading-[1.5] text-muted-foreground">
              {labels.policyBody}
            </p>
          )}
        </div>
      </div>
    </aside>
  )
}
