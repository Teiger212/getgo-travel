"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { format } from "date-fns"
import {
  AlertCircle,
  CalendarIcon,
  Loader2,
  Lock,
  MapPin,
  MessageSquare,
  Sparkles,
  Wallet,
  XIcon,
} from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Dialog as DialogPrimitive } from "radix-ui"
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react"
import { Controller, useForm } from "react-hook-form"
import { sendContactEmail } from "@/app/actions/contact"
import { TravelerStepper } from "@/components/contact/traveler-stepper"
import { PhoneField } from "@/components/forms/phone-field"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { usePathname, useRouter } from "@/i18n/navigation"
import {
  captureAttributionState,
  readAttributionState,
  serializeAttributionSnapshot,
} from "@/lib/analytics/attribution"
import {
  trackContactFormStart,
  trackContactFormSubmit,
  trackContactFormSuccess,
  trackQualifiedLead,
} from "@/lib/analytics/events"
import { ENQUIRY_RECEIPT_KEY, type EnquiryReceipt } from "@/lib/enquiry-receipt"
import {
  BUDGET_PREFERENCES,
  type ContactAnswer,
  type ContactFormData,
  type ProductEnquiryData,
  productEnquirySchema,
} from "@/lib/schemas/contact"
import { cn } from "@/lib/utils"

/** A priced variant the traveler can pick — cruise cabins, tour grades. */
export type EnquiryOption = {
  name: string
  price?: number | null
}

/** Whatever the traveler had already configured in the rail when they clicked. */
export type EnquiryPrefill = {
  option?: string
  departureDate?: string
  adults?: number
}

export type EnquiryLabels = {
  title: string
  subtitle: string
  close: string
  yourDetails: string
  nameLabel: string
  namePlaceholder: string
  emailLabel: string
  emailPlaceholder: string
  phoneLabel: string
  phoneHint: string
  tripDetails: string
  optionLabel: string
  optionPlaceholder: string
  departureLabel: string
  departurePlaceholder: string
  departureHint: string
  travelersLabel: string
  adultsLabel: string
  adultsHint: string
  adultsDecrease: string
  adultsIncrease: string
  childrenLabel: string
  childrenHint: string
  childrenDecrease: string
  childrenIncrease: string
  totalLabel: string
  totalNote: string
  childNote: string
  /** Listed prices exclude VAT and the payment-provider fee. */
  taxNote: string
  budgetQuestion: string
  budgetHigherTitle: string
  budgetHigherBody: string
  budgetLowerTitle: string
  budgetLowerBody: string
  anythingElse: string
  requestsLabel: string
  requestsPlaceholder: string
  privacyNote: string
  cancel: string
  submit: string
  submitting: string
  /** `contact.errors.*` resolved server-side, keyed the way zod reports them. */
  errors: Record<string, string>
}

type EnquiryContextValue = {
  open: (prefill?: EnquiryPrefill) => void
}

const EnquiryContext = createContext<EnquiryContextValue | null>(null)

/**
 * Opens the product enquiry dialog. Returns `null` when no provider is mounted
 * so a CTA can fall back to the /contact page instead of dead-ending.
 */
export function useEnquiry(): EnquiryContextValue | null {
  return useContext(EnquiryContext)
}

type EnquiryProviderProps = {
  /** Display name written into the lead and the receipt. */
  product: string
  productSlug: string
  inquiryType: "cruise" | "tour"
  /** Per-guest price used when no option is selected, or none exist. */
  price: number
  options?: EnquiryOption[]
  /** Days of notice we need before a departure. Blocks earlier dates. */
  minLeadDays?: number
  labels: EnquiryLabels
  children: ReactNode
}

/** DOM ids in reading order, so submit can focus the first invalid field. */
const FIELD_ORDER = ["enquiry-name", "enquiry-email", "enquiry-phone"] as const

const ERROR_FIELD_ID: Record<string, string> = {
  name: "enquiry-name",
  email: "enquiry-email",
  phone: "enquiry-phone",
}

const DEFAULT_MIN_LEAD_DAYS = 3

function startOfDay(date: Date): Date {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

/**
 * Mounts the enquiry dialog once for a product page and hands every CTA on that
 * page a way to open it. The form state lives here rather than inside the
 * dialog, so closing and reopening never loses a half-typed name — only the
 * configuration is re-seeded from the rail on each open.
 */
export function EnquiryProvider({
  product,
  productSlug,
  inquiryType,
  price,
  options = [],
  minLeadDays = DEFAULT_MIN_LEAD_DAYS,
  labels,
  children,
}: EnquiryProviderProps) {
  const tc = useTranslations("common")
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()

  const [isOpen, setIsOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [submitError, setSubmitError] = useState<"generic" | "rateLimited" | null>(null)
  const [openedAt, setOpenedAt] = useState(() => Date.now())
  const attribution = useRef({ firstTouch: "", lastTouch: "" })
  const hasTrackedStart = useRef(false)
  // The CTA is a plain button rather than a `Dialog.Trigger` (several of them
  // open the same dialog), so Radix has nothing to restore focus to on close —
  // we remember the opener ourselves.
  const openerRef = useRef<HTMLElement | null>(null)

  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
    setError,
    setValue,
    watch,
  } = useForm<ProductEnquiryData>({
    resolver: zodResolver(productEnquirySchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      option: options[0]?.name ?? "",
      departureDate: "",
      adults: 2,
      children: 0,
      specialRequests: "",
      website: "",
    },
  })

  const open = useCallback(
    (prefill?: EnquiryPrefill) => {
      // The dialog is a continuation of the rail, not a blank form: re-seed the
      // configuration on every open so the numbers the traveler was just
      // playing with are the numbers they see here.
      if (prefill?.option) setValue("option", prefill.option)
      if (prefill?.departureDate) setValue("departureDate", prefill.departureDate)
      if (prefill?.adults) setValue("adults", Math.min(30, Math.max(1, prefill.adults)))
      openerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      setSubmitError(null)
      setOpenedAt(Date.now())
      setIsOpen(true)
    },
    [setValue],
  )

  const contextValue = useMemo<EnquiryContextValue>(() => ({ open }), [open])

  // Attribution is captured on the page, not on submit — by the time the dialog
  // opens the UTMs may already be gone from the URL.
  useEffect(() => {
    const state = captureAttributionState({
      locale,
      pathname,
      referrer: document.referrer,
      search: window.location.search,
    })
    attribution.current = {
      firstTouch: serializeAttributionSnapshot(state.firstTouch),
      lastTouch: serializeAttributionSnapshot(state.lastTouch),
    }
  }, [locale, pathname])

  const selectedOption = watch("option")
  const departureDate = watch("departureDate")
  const adults = watch("adults")
  const childCount = watch("children")
  const budgetPreference = watch("budgetPreference")

  const unitPrice = options.find((option) => option.name === selectedOption)?.price ?? price
  const estimate = unitPrice > 0 ? unitPrice * adults : 0

  const minDate = useMemo(() => {
    const date = startOfDay(new Date())
    date.setDate(date.getDate() + minLeadDays)
    return date
  }, [minLeadDays])

  function trackStartIfNeeded() {
    if (hasTrackedStart.current) return
    hasTrackedStart.current = true
    trackContactFormStart({
      attribution: readAttributionState(),
      inquiryType,
      locale,
      pagePath: pathname,
      product,
    })
  }

  function errorText(key: string | undefined) {
    if (!key) return undefined
    return labels.errors[key] ?? key
  }

  function focusFirstInvalid(invalid: Record<string, unknown>) {
    const ids = Object.keys(invalid)
      .map((field) => ERROR_FIELD_ID[field])
      .filter((id): id is string => Boolean(id))
    const first = FIELD_ORDER.find((id) => ids.includes(id))
    if (!first) return
    const el = document.getElementById(first)
    if (!(el instanceof HTMLElement)) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" })
    el.focus({ preventScroll: true })
  }

  /** Machine keys for the lead API. Only non-empty answers ride along. */
  function buildAnswers(data: ProductEnquiryData): ContactAnswer[] {
    const answers: ContactAnswer[] = []
    if (data.option?.trim()) answers.push({ key: "product_option", value: data.option.trim() })
    if (data.departureDate?.trim())
      answers.push({ key: "trip_date", value: data.departureDate.trim() })
    answers.push({ key: "adult_count", value: String(data.adults) })
    if (data.children > 0) answers.push({ key: "child_count", value: String(data.children) })
    if (estimate > 0) answers.push({ key: "estimated_total", value: `${estimate} USD` })
    if (data.budgetPreference)
      answers.push({ key: "budget_preference", value: data.budgetPreference })
    if (data.specialRequests?.trim())
      answers.push({ key: "special_requests", value: data.specialRequests.trim() })
    return answers
  }

  /** Human labels for the receipt page, so it needs no lookup table. */
  function buildReceipt(data: ProductEnquiryData): EnquiryReceipt {
    const rows: EnquiryReceipt["rows"] = []
    if (data.option?.trim()) rows.push({ label: labels.optionLabel, value: data.option.trim() })
    if (data.departureDate?.trim())
      rows.push({ label: labels.departureLabel, value: data.departureDate.trim() })
    rows.push({
      label: labels.travelersLabel,
      value: [
        tc("adultCount", { count: data.adults }),
        data.children > 0 ? tc("childCount", { count: data.children }) : null,
      ]
        .filter(Boolean)
        .join(", "),
    })
    if (estimate > 0) rows.push({ label: labels.totalLabel, value: `$${estimate}` })
    if (data.budgetPreference) {
      rows.push({
        label: labels.budgetQuestion,
        value:
          data.budgetPreference === "higher" ? labels.budgetHigherTitle : labels.budgetLowerTitle,
      })
    }
    if (data.specialRequests?.trim())
      rows.push({ label: labels.requestsLabel, value: data.specialRequests.trim() })

    return {
      name: data.name.trim(),
      email: data.email.trim(),
      product,
      productSlug,
      inquiryType,
      rows,
    }
  }

  /** Prose body for the team inbox; `answers` carries the structure. */
  function composeMessage(data: ProductEnquiryData): string {
    const lines = [`Enquiry from the ${inquiryType} page for ${product}.`]
    if (data.option?.trim()) lines.push(`Option: ${data.option.trim()}`)
    lines.push(
      `Travelers: ${data.adults} adult${data.adults === 1 ? "" : "s"}${
        data.children > 0 ? `, ${data.children} child${data.children === 1 ? "" : "ren"}` : ""
      }`,
    )
    if (data.departureDate?.trim()) lines.push(`Preferred start: ${data.departureDate.trim()}`)
    if (estimate > 0) lines.push(`Rough total shown: ${estimate} USD (adults only)`)
    if (data.children > 0) lines.push("Child pricing still to be confirmed with the traveler.")
    if (data.budgetPreference)
      lines.push(
        data.budgetPreference === "higher"
          ? "Budget: has room to spend more."
          : "Budget: would like to spend less.",
      )
    if (data.specialRequests?.trim()) lines.push("", `Requests: ${data.specialRequests.trim()}`)
    return lines.join("\n")
  }

  function onSubmit(data: ProductEnquiryData) {
    setSubmitError(null)
    const state = readAttributionState()
    const totalGuests = String(data.adults + data.children)

    trackContactFormSubmit({
      attribution: state,
      cabin: data.option || undefined,
      checkin: data.departureDate || undefined,
      guests: totalGuests,
      inquiryType,
      locale,
      pagePath: pathname,
      product,
    })

    const payload: ContactFormData = {
      name: data.name,
      email: data.email,
      phone: data.phone,
      message: composeMessage(data),
      product,
      type: inquiryType,
      answers: buildAnswers(data),
      travelDates: data.departureDate || undefined,
      groupSize: `${data.adults} adults${data.children ? `, ${data.children} children` : ""}`,
      attributionFirstTouch: attribution.current.firstTouch,
      attributionLastTouch: attribution.current.lastTouch,
      website: data.website,
      submittedAt: openedAt,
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

      if (result.delivered) {
        trackContactFormSuccess({
          attribution: state,
          cabin: data.option || undefined,
          checkin: data.departureDate || undefined,
          guests: totalGuests,
          inquiryType,
          locale,
          pagePath: pathname,
          product,
        })
      }
      if (result.qualifiedLead) {
        const hasShortlistCookie = document.cookie.includes("getgo_shortlist_v1=")
        trackQualifiedLead({
          attribution: state,
          cabin: data.option || undefined,
          checkin: data.departureDate || undefined,
          guests: totalGuests,
          inquiryType,
          leadSource: hasShortlistCookie ? "shortlist" : undefined,
          locale,
          pagePath: pathname,
          product,
        })
      }

      // The receipt is display-only and read exactly once by /contact/confirm.
      // sessionStorage rather than a query string: none of it belongs in a URL.
      try {
        sessionStorage.setItem(ENQUIRY_RECEIPT_KEY, JSON.stringify(buildReceipt(data)))
      } catch {
        // Private mode or a full quota — the confirm page falls back to its
        // empty state, which is still a valid confirmation.
      }
      setIsOpen(false)
      router.push("/contact/confirm")
    })
  }

  const selectedDate = departureDate ? new Date(departureDate) : undefined
  const requiredMark = (
    <span aria-hidden className="ml-0.5 text-destructive">
      *
    </span>
  )
  const inputClass = "h-12 rounded-[10px] text-base lg:text-sm"

  const fieldError = (id: string, message: string | undefined) =>
    message ? (
      <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-destructive">
        {errorText(message)}
      </p>
    ) : null

  return (
    <EnquiryContext.Provider value={contextValue}>
      {children}

      <DialogPrimitive.Root open={isOpen} onOpenChange={setIsOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/40 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />

          {/* Bottom sheet below lg (DESIGN.md §3), centered dialog above it.
              One Radix root either way, so there is one focus trap and one
              scroll lock — not two mounted copies of the same form. */}
          <DialogPrimitive.Content
            aria-describedby="enquiry-subtitle"
            onCloseAutoFocus={(event) => {
              const opener = openerRef.current
              if (!opener?.isConnected) return
              event.preventDefault()
              opener.focus()
            }}
            className={cn(
              "fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col overflow-hidden rounded-t-2xl bg-background shadow-[0_0_40px_rgba(0,0,0,0.14)] outline-none",
              "max-lg:data-[state=closed]:slide-out-to-bottom max-lg:data-[state=open]:slide-in-from-bottom",
              "lg:inset-x-auto lg:top-1/2 lg:bottom-auto lg:left-1/2 lg:max-h-[86dvh] lg:w-[560px] lg:max-w-[calc(100%-2rem)] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-2xl lg:border",
              "lg:data-[state=closed]:zoom-out-95 lg:data-[state=open]:zoom-in-95",
              "duration-150 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
            )}
          >
            {/* HEADER */}
            <div className="flex shrink-0 items-start gap-3 border-b bg-secondary px-5 py-4">
              <span
                aria-hidden
                className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-primary/10 text-primary-strong"
              >
                <MessageSquare className="size-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <DialogPrimitive.Title className="text-[17px] font-bold leading-tight text-foreground">
                  {labels.title}
                </DialogPrimitive.Title>
                <p id="enquiry-subtitle" className="mt-0.5 text-xs text-muted-foreground">
                  {labels.subtitle}
                </p>
              </div>
              <DialogPrimitive.Close
                aria-label={labels.close}
                className="-mr-2 -mt-1.5 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <XIcon className="size-5" aria-hidden />
              </DialogPrimitive.Close>
            </div>

            <form
              noValidate
              onFocusCapture={trackStartIfNeeded}
              onSubmit={handleSubmit(onSubmit, focusFirstInvalid)}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
                {/* What they are asking about — the one tinted chip. */}
                <p className="flex items-center gap-2 rounded-[10px] bg-primary/8 px-3 py-2.5 text-[13px] font-semibold text-primary-strong">
                  <MapPin className="size-4 shrink-0" aria-hidden />
                  <span className="min-w-0">{product}</span>
                </p>

                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-[10px] bg-destructive/5 px-3 py-2.5"
                  >
                    <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
                    <p className="text-[13px] text-destructive">
                      {submitError === "rateLimited"
                        ? errorText("rateLimited")
                        : errorText("submitFailed")}
                    </p>
                  </div>
                )}

                {/* YOUR DETAILS */}
                <section className="space-y-3.5">
                  <SectionRule>{labels.yourDetails}</SectionRule>

                  <div>
                    <Label htmlFor="enquiry-name" className="mb-1.5 text-[13px]">
                      {labels.nameLabel}
                      {requiredMark}
                    </Label>
                    <Input
                      id="enquiry-name"
                      autoComplete="name"
                      placeholder={labels.namePlaceholder}
                      aria-required="true"
                      aria-invalid={errors.name ? "true" : undefined}
                      aria-describedby={errors.name ? "enquiry-name-error" : undefined}
                      className={inputClass}
                      {...register("name")}
                    />
                    {fieldError("enquiry-name", errors.name?.message)}
                  </div>

                  <div>
                    <Label htmlFor="enquiry-email" className="mb-1.5 text-[13px]">
                      {labels.emailLabel}
                      {requiredMark}
                    </Label>
                    <Input
                      id="enquiry-email"
                      type="email"
                      autoComplete="email"
                      placeholder={labels.emailPlaceholder}
                      aria-required="true"
                      aria-invalid={errors.email ? "true" : undefined}
                      aria-describedby={errors.email ? "enquiry-email-error" : undefined}
                      className={inputClass}
                      {...register("email")}
                    />
                    {fieldError("enquiry-email", errors.email?.message)}
                  </div>

                  <div>
                    <Label htmlFor="enquiry-phone" className="mb-1.5 text-[13px]">
                      {labels.phoneLabel}
                      {requiredMark}
                    </Label>
                    <Controller
                      name="phone"
                      control={control}
                      render={({ field }) => (
                        <PhoneField
                          id="enquiry-phone"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          hasError={Boolean(errors.phone)}
                          describedBy={errors.phone ? "enquiry-phone-error" : "enquiry-phone-hint"}
                          heightClass="h-12"
                        />
                      )}
                    />
                    {errors.phone ? (
                      fieldError("enquiry-phone", errors.phone.message)
                    ) : (
                      <p id="enquiry-phone-hint" className="mt-1.5 text-xs text-muted-foreground">
                        {labels.phoneHint}
                      </p>
                    )}
                  </div>
                </section>

                {/* TRIP DETAILS */}
                <section className="space-y-3.5">
                  <SectionRule>{labels.tripDetails}</SectionRule>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    {options.length > 0 && (
                      <div>
                        <Label htmlFor="enquiry-option" className="mb-1.5 text-[13px]">
                          {labels.optionLabel}
                        </Label>
                        <Controller
                          name="option"
                          control={control}
                          render={({ field }) => (
                            <Select value={field.value ?? ""} onValueChange={field.onChange}>
                              <SelectTrigger
                                id="enquiry-option"
                                className="w-full rounded-[10px] text-sm data-[size=default]:h-12"
                              >
                                <SelectValue placeholder={labels.optionPlaceholder} />
                              </SelectTrigger>
                              <SelectContent>
                                {options.map((option) => (
                                  <SelectItem key={option.name} value={option.name}>
                                    {/* Price on the row: an upsell without a
                                        second comparison UI. */}
                                    {option.price
                                      ? `${option.name} · $${option.price}`
                                      : option.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>
                    )}

                    <div className={options.length > 0 ? undefined : "sm:col-span-2"}>
                      <Label htmlFor="enquiry-departure" className="mb-1.5 text-[13px]">
                        {labels.departureLabel}
                      </Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            id="enquiry-departure"
                            type="button"
                            variant="outline"
                            className={cn(
                              "h-12 w-full justify-start rounded-[10px] text-left font-normal",
                              !selectedDate && "text-muted-foreground",
                            )}
                          >
                            <CalendarIcon className="mr-2 size-4" aria-hidden />
                            {selectedDate
                              ? format(selectedDate, "PPP")
                              : labels.departurePlaceholder}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent align="start" className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={(date) =>
                              setValue("departureDate", date ? format(date, "yyyy-MM-dd") : "")
                            }
                            // Same-day departures are not bookable: hotels and
                            // transport need lead time to hold.
                            disabled={(date) => date < minDate}
                          />
                        </PopoverContent>
                      </Popover>
                      <p className="mt-1.5 text-xs text-muted-foreground">{labels.departureHint}</p>
                    </div>
                  </div>

                  <fieldset>
                    <legend className="mb-1.5 text-[13px] font-medium text-foreground">
                      {labels.travelersLabel}
                    </legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Controller
                        name="adults"
                        control={control}
                        render={({ field }) => (
                          <TravelerStepper
                            id="enquiry-adults"
                            label={labels.adultsLabel}
                            hint={labels.adultsHint}
                            value={field.value}
                            onChange={field.onChange}
                            min={1}
                            decreaseLabel={labels.adultsDecrease}
                            increaseLabel={labels.adultsIncrease}
                          />
                        )}
                      />
                      <Controller
                        name="children"
                        control={control}
                        render={({ field }) => (
                          <TravelerStepper
                            id="enquiry-children"
                            label={labels.childrenLabel}
                            hint={labels.childrenHint}
                            value={field.value}
                            onChange={field.onChange}
                            min={0}
                            decreaseLabel={labels.childrenDecrease}
                            increaseLabel={labels.childrenIncrease}
                          />
                        )}
                      />
                    </div>
                  </fieldset>

                  {/* The number they were negotiating against, kept visible
                      while they type. Adults only — child rates depend on age,
                      so inventing one here would misprice the quote. */}
                  {estimate > 0 && (
                    <div className="rounded-[10px] bg-ink px-4 py-3 text-white">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[13px] font-medium text-white/80">
                          {labels.totalLabel}
                        </span>
                        <span
                          className="text-lg font-extrabold tabular-nums"
                          aria-live="polite"
                          aria-atomic="true"
                        >
                          ${estimate}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-white/65">
                        {labels.totalNote}
                        {childCount > 0 ? ` ${labels.childNote}` : ""}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-white/65">
                        {labels.taxNote}
                      </p>
                    </div>
                  )}

                  <fieldset>
                    <legend className="mb-2 text-[13px] font-medium text-foreground">
                      {labels.budgetQuestion}
                    </legend>
                    <div className="grid items-stretch gap-2.5 sm:grid-cols-2">
                      {BUDGET_PREFERENCES.map((value) => {
                        const selected = budgetPreference === value
                        const Icon = value === "higher" ? Sparkles : Wallet
                        return (
                          <button
                            key={value}
                            type="button"
                            aria-pressed={selected}
                            onClick={() =>
                              setValue("budgetPreference", selected ? undefined : value)
                            }
                            className={cn(
                              "flex h-full min-h-[76px] flex-col items-start gap-1 rounded-[10px] border px-3.5 py-3 text-left transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                              selected
                                ? "border-primary bg-primary/8"
                                : "border-border hover:bg-secondary",
                            )}
                          >
                            <span className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
                              <Icon
                                aria-hidden
                                className={cn(
                                  "size-4 shrink-0",
                                  selected ? "text-primary-strong" : "text-muted-foreground",
                                )}
                              />
                              {value === "higher"
                                ? labels.budgetHigherTitle
                                : labels.budgetLowerTitle}
                            </span>
                            <span className="text-xs leading-snug text-muted-foreground">
                              {value === "higher"
                                ? labels.budgetHigherBody
                                : labels.budgetLowerBody}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </fieldset>
                </section>

                {/* ANYTHING ELSE */}
                <section className="space-y-3.5">
                  <SectionRule>{labels.anythingElse}</SectionRule>
                  <div>
                    <Label htmlFor="enquiry-requests" className="mb-1.5 text-[13px]">
                      {labels.requestsLabel}
                    </Label>
                    <Textarea
                      id="enquiry-requests"
                      placeholder={labels.requestsPlaceholder}
                      className="min-h-[84px] resize-y rounded-[10px] text-base lg:text-sm"
                      {...register("specialRequests")}
                    />
                  </div>
                </section>

                {/* Honeypot — off-screen, hidden from AT, never tabbable. */}
                <div
                  aria-hidden="true"
                  className="absolute top-auto -left-[9999px] size-px overflow-hidden"
                >
                  <label htmlFor="enquiry-website">Website</label>
                  <input
                    id="enquiry-website"
                    tabIndex={-1}
                    autoComplete="off"
                    {...register("website")}
                  />
                </div>

                <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Lock className="size-3 shrink-0" aria-hidden />
                  {labels.privacyNote}
                </p>
              </div>

              {/* FOOTER */}
              <div className="flex shrink-0 items-center justify-end gap-2.5 border-t bg-card px-5 py-3.5 pb-safe">
                <DialogPrimitive.Close asChild>
                  <Button type="button" variant="ghost" className="h-12 px-4 text-sm">
                    {labels.cancel}
                  </Button>
                </DialogPrimitive.Close>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="h-12 flex-1 rounded-[10px] text-sm font-bold sm:flex-none sm:px-7"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
                      {labels.submitting}
                    </>
                  ) : (
                    labels.submit
                  )}
                </Button>
              </div>
            </form>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </EnquiryContext.Provider>
  )
}

/** Uppercase label + a hairline that flexes to fill — segmenting without cards. */
function SectionRule({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <h3 className="text-[11px] font-bold tracking-[0.1em] text-muted-foreground uppercase">
        {children}
      </h3>
      <span aria-hidden className="h-px flex-1 bg-border" />
    </div>
  )
}
