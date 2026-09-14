"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import {
  AlertCircle,
  CalendarRange,
  Check,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Lock,
  Sparkles,
  UserRound,
} from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState, useTransition } from "react"
import { Controller, useForm } from "react-hook-form"
import { sendContactEmail } from "@/app/actions/contact"
import { FormSection, SectionHeading } from "@/components/contact/form-section"
import { TravelStyleCards, type TravelStyleOption } from "@/components/contact/travel-style-cards"
import { TravelerStepper } from "@/components/contact/traveler-stepper"
import { PhoneField } from "@/components/forms/phone-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Link, usePathname } from "@/i18n/navigation"
import {
  captureAttributionState,
  readAttributionState,
  serializeAttributionSnapshot,
} from "@/lib/analytics/attribution"
import {
  trackContactFormStart,
  trackContactFormSubmit,
  trackContactFormSuccess,
  trackContactFormView,
  trackQualifiedLead,
} from "@/lib/analytics/events"
import {
  BOOKING_INTENTS,
  type ContactFormData,
  TRIP_DURATIONS,
  type TripEnquiryData,
  tripEnquirySchema,
} from "@/lib/schemas/contact"
import { cn } from "@/lib/utils"

/**
 * Canonical English labels written into the Chatwoot message body. The visitor
 * sees their own locale; the team reading the inbox always sees one wording.
 */
const DURATION_WIRE_LABEL = {
  under4: "Less than 4 days",
  "4to7": "4-7 days",
  "8to14": "8-14 days",
  over14: "More than 14 days",
} as const

const STYLE_WIRE_LABEL = {
  fourStar: "4-Star (from US$150 per person per day)",
  fiveStar: "5-Star (from US$180 per person per day)",
} as const

const INTENT_WIRE_LABEL = {
  week: "Within 1 week - ready to book now",
  month: "Within 1 month",
  quarter: "1-3 months out",
  exploring: "Just exploring options",
} as const

/** DOM ids in the order the form reads, so we can focus the first invalid one. */
const FIELD_ORDER = [
  "name",
  "phone",
  "email",
  "arrivalDate",
  "tripDuration",
  "adults",
  "children",
  "travelStyle",
  "bookingIntent",
] as const

function todayISO() {
  const now = new Date()
  const offsetMs = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10)
}

export function TripEnquiryForm() {
  const t = useTranslations("contact")
  const locale = useLocale()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const search = searchParams.toString()

  const product = searchParams.get("product")
  const type = searchParams.get("type")
  const checkin = searchParams.get("checkin")
  const guests = searchParams.get("guests")

  const [isPending, startTransition] = useTransition()
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [submitError, setSubmitError] = useState<"generic" | "rateLimited" | null>(null)
  const [optionalOpen, setOptionalOpen] = useState(false)
  const [submittedAt] = useState(() => Date.now())
  const [minDate, setMinDate] = useState<string | undefined>(undefined)
  const attribution = useRef({ firstTouch: "", lastTouch: "" })
  const hasTrackedView = useRef(false)
  const hasTrackedStart = useRef(false)

  // `min` is derived from the visitor's clock, so it has to land after hydration
  // or the server's date leaks into the markup and mismatches.
  useEffect(() => {
    setMinDate(todayISO())
  }, [])

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors },
  } = useForm<TripEnquiryData>({
    resolver: zodResolver(tripEnquirySchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      arrivalDate: checkin ?? "",
      adults: guests ? Math.min(30, Math.max(1, Number(guests) || 1)) : 1,
      children: 0,
      occasion: "",
      notes: "",
      destinations: "",
      website: "",
    },
  })

  useEffect(() => {
    const state = captureAttributionState({
      locale,
      pathname,
      referrer: document.referrer,
      search,
    })
    attribution.current = {
      firstTouch: serializeAttributionSnapshot(state.firstTouch),
      lastTouch: serializeAttributionSnapshot(state.lastTouch),
    }

    if (hasTrackedView.current) return
    hasTrackedView.current = true
    trackContactFormView({
      attribution: state,
      checkin: checkin ?? undefined,
      guests: guests ?? undefined,
      inquiryType: type ?? undefined,
      locale,
      pagePath: pathname,
      product: product ?? undefined,
    })
  }, [checkin, guests, locale, pathname, product, search, type])

  function trackFormStartIfNeeded() {
    if (hasTrackedStart.current) return
    hasTrackedStart.current = true
    trackContactFormStart({
      attribution: readAttributionState(),
      checkin: checkin ?? undefined,
      guests: guests ?? undefined,
      inquiryType: type ?? undefined,
      locale,
      pagePath: pathname,
      product: product ?? undefined,
    })
  }

  function errorText(key: string | undefined) {
    if (!key) return undefined
    return t(`errors.${key}`)
  }

  function focusFirstInvalid(invalid: Record<string, unknown>) {
    const first = FIELD_ORDER.find((field) => field in invalid)
    if (!first) return
    const el = document.getElementById(first)
    if (!(el instanceof HTMLElement)) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" })
    el.focus({ preventScroll: true })
  }

  function composeMessage(data: TripEnquiryData) {
    const partySize = [
      `${data.adults} ${data.adults === 1 ? "adult" : "adults"}`,
      data.children > 0 ? `${data.children} ${data.children === 1 ? "child" : "children"}` : null,
    ]
      .filter(Boolean)
      .join(", ")

    const lines = [
      "Trip enquiry from the contact page.",
      "",
      `Arrival: ${data.arrivalDate}`,
      `Stay length: ${DURATION_WIRE_LABEL[data.tripDuration]}`,
      `Travelers: ${partySize}`,
      `Travel style: ${STYLE_WIRE_LABEL[data.travelStyle]}`,
      `Booking intent: ${INTENT_WIRE_LABEL[data.bookingIntent]}`,
    ]
    if (data.occasion?.trim()) lines.push(`Occasion: ${data.occasion.trim()}`)
    if (data.destinations?.trim()) lines.push(`Wants to see: ${data.destinations.trim()}`)
    if (data.notes?.trim()) lines.push("", `Notes: ${data.notes.trim()}`)
    return lines.join("\n")
  }

  function onSubmit(data: TripEnquiryData) {
    setSubmitError(null)
    const state = readAttributionState()
    const partySize = `${data.adults} adults${data.children ? `, ${data.children} children` : ""}`
    const totalGuests = String(data.adults + data.children)

    trackContactFormSubmit({
      attribution: state,
      checkin: data.arrivalDate,
      guests: totalGuests,
      inquiryType: type ?? "trip_enquiry",
      locale,
      pagePath: pathname,
      product: product ?? undefined,
    })

    const payload: ContactFormData = {
      name: data.name,
      email: data.email,
      phone: data.phone,
      message: composeMessage(data),
      product: product ?? undefined,
      type: type ?? "trip_enquiry",
      attributionFirstTouch: attribution.current.firstTouch,
      attributionLastTouch: attribution.current.lastTouch,
      website: data.website,
      submittedAt,
      travelDates: data.arrivalDate,
      groupSize: partySize,
      tripDuration: data.tripDuration,
      travelStyle: data.travelStyle,
      bookingIntent: data.bookingIntent,
      occasion: data.occasion?.trim() || undefined,
      destinations: data.destinations?.trim() || undefined,
    }

    startTransition(async () => {
      const result = await sendContactEmail(payload)
      if (!result.success) {
        if (result.error === "invalid_email") {
          setError("email", { message: "emailUndeliverable" })
          focusFirstInvalid({ email: true })
        } else {
          setSubmitError(result.error === "rate_limited" ? "rateLimited" : "generic")
        }
        return
      }

      setIsSubmitted(true)
      reset()
      if (result.delivered) {
        trackContactFormSuccess({
          attribution: state,
          checkin: data.arrivalDate,
          guests: totalGuests,
          inquiryType: type ?? "trip_enquiry",
          locale,
          pagePath: pathname,
          product: product ?? undefined,
        })
      }
      if (result.qualifiedLead) {
        // The shortlist cookie means this device captured a shortlist earlier in
        // the session — that is the signal `lead_source: "shortlist"` carries.
        const hasShortlistCookie =
          typeof document !== "undefined" && document.cookie.includes("getgo_shortlist_v1=")
        trackQualifiedLead({
          attribution: state,
          checkin: data.arrivalDate,
          guests: totalGuests,
          inquiryType: type ?? "trip_enquiry",
          leadSource: hasShortlistCookie ? "shortlist" : undefined,
          locale,
          pagePath: pathname,
          product: product ?? undefined,
        })
      }
    })
  }

  if (isSubmitted) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-primary/10">
          <CheckCircle2 className="size-8 text-primary" />
        </div>
        <h2 className="mt-5 font-serif text-2xl font-semibold text-foreground">
          {t("success.title")}
        </h2>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          {t("success.body")}
        </p>
        <div className="mt-7 flex flex-col items-center gap-3">
          <Link href="/cruises" className="text-sm font-medium text-primary-strong hover:underline">
            {t("success.browseCruises")} &rarr;
          </Link>
          <Link
            href="/tours"
            className="text-sm text-muted-foreground hover:text-foreground hover:underline"
          >
            {t("success.browseTours")}
          </Link>
        </div>
        <Button variant="outline" className="mt-7" onClick={() => setIsSubmitted(false)}>
          {t("success.sendAnother")}
        </Button>
      </div>
    )
  }

  const styleOptions: readonly TravelStyleOption[] = [
    {
      value: "fourStar",
      title: t("style.fourStarTitle"),
      price: t("style.fourStarPrice"),
      description: t("style.fourStarDescription"),
    },
    {
      value: "fiveStar",
      title: t("style.fiveStarTitle"),
      price: t("style.fiveStarPrice"),
      description: t("style.fiveStarDescription"),
    },
  ]

  const requiredMark = (
    <span aria-hidden className="ml-0.5 text-destructive">
      *
    </span>
  )

  const fieldError = (id: string, message: string | undefined) =>
    message ? (
      <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-destructive">
        {errorText(message)}
      </p>
    ) : null

  const inputClass = "h-12 rounded-[10px] text-sm"
  const selectClass = cn("w-full rounded-[10px] text-sm", "data-[size=default]:h-12")

  const submitButton = (className: string) => (
    <Button type="submit" disabled={isPending} className={className}>
      {isPending ? (
        <>
          <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
          {t("submitting")}
        </>
      ) : (
        t("submit")
      )}
    </Button>
  )

  return (
    <form
      noValidate
      onFocusCapture={trackFormStartIfNeeded}
      onSubmit={handleSubmit(onSubmit, focusFirstInvalid)}
    >
      {/* Card header — flat brand surface. The source's 135° two-stop gradient is
          an AI-slop tell, and DESIGN.md bans gratuitous gradients. */}
      <div className="rounded-t-[18px] bg-ink px-5 py-6 text-white sm:px-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/70">
          {t("form.eyebrow")}
        </p>
        <h2 className="mt-2 font-serif text-2xl font-semibold leading-tight sm:text-[26px]">
          {t("form.title")}
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-white/80">
          {t("form.description")}
        </p>
      </div>

      {/* Proof strip — the reply-time objection is answered at the moment of
          commitment, between the header and the first field. */}
      <ul className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-b border-border/50 bg-secondary px-5 py-3 sm:px-8">
        {["proof.reply", "proof.expert", "proof.endToEnd"].map((key) => (
          <li key={key} className="flex items-center gap-1.5 text-xs font-medium text-foreground">
            <Check className="size-3.5 shrink-0 text-primary" aria-hidden />
            {t(key)}
          </li>
        ))}
      </ul>

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-3 border-b border-destructive/20 bg-destructive/5 px-5 py-4 sm:px-8"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
          <p className="text-sm text-destructive">
            {submitError === "rateLimited" ? t("errors.rateLimited") : t("errors.submitFailed")}
          </p>
        </div>
      )}

      {/* Section 1 — About you */}
      <FormSection>
        <SectionHeading icon={UserRound} title={t("s1.title")} subtitle={t("s1.subtitle")} />
        <div className="mt-4 space-y-4">
          <div>
            <Label htmlFor="name" className="mb-1.5 text-[13px]">
              {t("nameLabel")}
              {requiredMark}
            </Label>
            <Input
              id="name"
              autoComplete="name"
              placeholder={t("namePlaceholder")}
              aria-required="true"
              aria-invalid={errors.name ? "true" : undefined}
              aria-describedby={errors.name ? "name-error" : undefined}
              className={inputClass}
              {...register("name")}
            />
            {fieldError("name", errors.name?.message)}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="phone" className="mb-1.5 text-[13px]">
                {t("whatsappLabel")}
                {requiredMark}
              </Label>
              <Controller
                name="phone"
                control={control}
                render={({ field }) => (
                  <PhoneField
                    id="phone"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    hasError={Boolean(errors.phone)}
                  />
                )}
              />
              {errors.phone ? (
                fieldError("phone", errors.phone.message)
              ) : (
                <p id="phone-hint" className="mt-1.5 text-xs text-muted-foreground">
                  {t("whatsappHint")}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="email" className="mb-1.5 text-[13px]">
                {t("emailLabel")}
                {requiredMark}
              </Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder={t("emailPlaceholder")}
                aria-required="true"
                aria-invalid={errors.email ? "true" : undefined}
                aria-describedby={errors.email ? "email-error" : "email-hint"}
                className={inputClass}
                {...register("email")}
              />
              {errors.email ? (
                fieldError("email", errors.email.message)
              ) : (
                <p id="email-hint" className="mt-1.5 text-xs text-muted-foreground">
                  {t("emailHint")}
                </p>
              )}
            </div>
          </div>
        </div>
      </FormSection>

      {/* Section 2 — Your trip */}
      <FormSection>
        <SectionHeading icon={CalendarRange} title={t("s2.title")} subtitle={t("s2.subtitle")} />
        <div className="mt-4 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="arrivalDate" className="mb-1.5 text-[13px]">
                {t("arrivalLabel")}
                {requiredMark}
              </Label>
              <Input
                id="arrivalDate"
                type="date"
                min={minDate}
                aria-required="true"
                aria-invalid={errors.arrivalDate ? "true" : undefined}
                aria-describedby={errors.arrivalDate ? "arrivalDate-error" : undefined}
                className={inputClass}
                {...register("arrivalDate")}
              />
              {fieldError("arrivalDate", errors.arrivalDate?.message)}
            </div>
            <div>
              <Label htmlFor="tripDuration" className="mb-1.5 text-[13px]">
                {t("durationLabel")}
                {requiredMark}
              </Label>
              <Controller
                name="tripDuration"
                control={control}
                render={({ field }) => (
                  <Select value={field.value ?? ""} onValueChange={field.onChange}>
                    <SelectTrigger
                      id="tripDuration"
                      aria-required="true"
                      aria-invalid={errors.tripDuration ? "true" : undefined}
                      aria-describedby={errors.tripDuration ? "tripDuration-error" : undefined}
                      className={selectClass}
                    >
                      <SelectValue placeholder={t("durationPlaceholder")} />
                    </SelectTrigger>
                    <SelectContent>
                      {TRIP_DURATIONS.map((value) => (
                        <SelectItem key={value} value={value}>
                          {t(`duration.${value}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {fieldError("tripDuration", errors.tripDuration?.message)}
            </div>
          </div>

          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium text-foreground">
              {t("travelersLabel")}
              {requiredMark}
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <Controller
                name="adults"
                control={control}
                render={({ field }) => (
                  <TravelerStepper
                    id="adults"
                    label={t("adultsLabel")}
                    hint={t("adultsHint")}
                    value={field.value}
                    onChange={field.onChange}
                    min={1}
                    decreaseLabel={t("adultsDecrease")}
                    increaseLabel={t("adultsIncrease")}
                  />
                )}
              />
              <Controller
                name="children"
                control={control}
                render={({ field }) => (
                  <TravelerStepper
                    id="children"
                    label={t("childrenLabel")}
                    hint={t("childrenHint")}
                    value={field.value}
                    onChange={field.onChange}
                    min={0}
                    decreaseLabel={t("childrenDecrease")}
                    increaseLabel={t("childrenIncrease")}
                  />
                )}
              />
            </div>
          </fieldset>

          <div>
            <Label htmlFor="travelStyle" className="mb-1.5 text-[13px]">
              {t("styleLabel")}
              {requiredMark}
            </Label>
            <Controller
              name="travelStyle"
              control={control}
              render={({ field }) => (
                <TravelStyleCards
                  id="travelStyle"
                  options={styleOptions}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  hasError={Boolean(errors.travelStyle)}
                  describedBy={errors.travelStyle ? "travelStyle-error" : undefined}
                />
              )}
            />
            {fieldError("travelStyle", errors.travelStyle?.message)}
          </div>

          <div>
            <Label htmlFor="bookingIntent" className="mb-1.5 text-[13px]">
              {t("intentLabel")}
              {requiredMark}
            </Label>
            <Controller
              name="bookingIntent"
              control={control}
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger
                    id="bookingIntent"
                    aria-required="true"
                    aria-invalid={errors.bookingIntent ? "true" : undefined}
                    aria-describedby={errors.bookingIntent ? "bookingIntent-error" : undefined}
                    className={selectClass}
                  >
                    <SelectValue placeholder={t("intentPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {BOOKING_INTENTS.map((value) => (
                      <SelectItem key={value} value={value}>
                        {t(`intent.${value}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {fieldError("bookingIntent", errors.bookingIntent?.message)}
          </div>
        </div>
      </FormSection>

      {/* Section 3 — everything that needs prose, collapsed by default so the
          perceived effort of the required path stays at taps and selects. */}
      <div className="border-b border-border/50 bg-secondary/50">
        <button
          type="button"
          onClick={() => setOptionalOpen((open) => !open)}
          aria-expanded={optionalOpen}
          aria-controls="optional-panel"
          className="flex w-full items-center px-5 py-5 text-left sm:px-8"
        >
          <SectionHeading
            icon={Sparkles}
            tone="warm"
            title={t("s3.title")}
            subtitle={t("s3.subtitle")}
            className="flex-1"
          >
            <span className="ml-auto flex items-center gap-2 pl-3">
              <span className="rounded-full bg-card px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                {t("s3.badge")}
              </span>
              <ChevronDown
                aria-hidden
                className={cn(
                  "size-4 text-muted-foreground transition-transform motion-reduce:transition-none",
                  optionalOpen && "rotate-180",
                )}
              />
            </span>
          </SectionHeading>
        </button>
        <div id="optional-panel" hidden={!optionalOpen} className="space-y-4 px-5 pb-6 sm:px-8">
          <div>
            <Label htmlFor="occasion" className="mb-1.5 text-[13px]">
              {t("occasionLabel")}
            </Label>
            <Input
              id="occasion"
              placeholder={t("occasionPlaceholder")}
              aria-describedby="occasion-hint"
              className={inputClass}
              {...register("occasion")}
            />
            <p id="occasion-hint" className="mt-1.5 text-xs text-muted-foreground">
              {t("occasionHint")}
            </p>
          </div>
          <div>
            <Label htmlFor="notes" className="mb-1.5 text-[13px]">
              {t("notesLabel")}
            </Label>
            <Textarea
              id="notes"
              placeholder={t("notesPlaceholder")}
              aria-describedby="notes-hint"
              className="min-h-[84px] resize-y rounded-[10px] text-sm"
              {...register("notes")}
            />
            <p id="notes-hint" className="mt-1.5 text-xs text-muted-foreground">
              {t("notesHint")}
            </p>
          </div>
          <div>
            <Label htmlFor="destinations" className="mb-1.5 text-[13px]">
              {t("destinationsLabel")}
            </Label>
            <Input
              id="destinations"
              placeholder={t("destinationsPlaceholder")}
              aria-describedby="destinations-hint"
              className={inputClass}
              {...register("destinations")}
            />
            <p id="destinations-hint" className="mt-1.5 text-xs text-muted-foreground">
              {t("destinationsHint")}
            </p>
          </div>
        </div>
      </div>

      {/* Honeypot — off-screen, hidden from AT, never tabbable. */}
      <div className="absolute -left-[9999px] top-auto size-px overflow-hidden" aria-hidden="true">
        <label htmlFor="website_url">Website</label>
        <input id="website_url" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>

      <div className="px-5 pb-24 pt-6 sm:px-8 lg:pb-6">
        {submitButton("h-13 w-full rounded-xl text-[15px] font-semibold")}
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <Lock className="size-3 shrink-0" aria-hidden />
          {t("privacyNote")}
        </p>
      </div>

      {/* Mobile sticky submit. The filled form runs well past a phone screen, so
          without this the CTA is offscreen for the entire fill (DESIGN.md §3). */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background px-4 py-3 pb-safe lg:hidden">
        {submitButton("h-12 w-full rounded-xl text-[15px] font-semibold")}
      </div>
    </form>
  )
}
