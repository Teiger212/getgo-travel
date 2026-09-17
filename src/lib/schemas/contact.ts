import { z } from "zod"
import { isValidE164 } from "@/lib/phone"

/** Stay-length buckets offered in the trip enquiry form. */
export const TRIP_DURATIONS = ["under4", "4to7", "8to14", "over14"] as const
/** Budget tiers, priced per person per day (USD). */
export const TRAVEL_STYLES = ["fourStar", "fiveStar"] as const
/** Lead-scoring answer: how close the traveler is to booking. */
export const BOOKING_INTENTS = ["week", "month", "quarter", "exploring"] as const
/** Budget steer offered by the product-page enquiry dialog. */
export const BUDGET_PREFERENCES = ["higher", "lower"] as const

/**
 * One extensible key/value answer. Forms grow faster than the lead contract
 * does, so anything that is neither identity nor prose rides along here with a
 * stable machine key instead of earning a column of its own.
 */
export const contactAnswerSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9_]+$/, "Answer keys are lower_snake_case"),
  value: z.string().trim().min(1).max(1000),
})

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().email("Invalid email address").max(200),
  phone: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || isValidE164(v), {
      message: "Use international format with country code",
    }),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(5000),
  product: z.string().trim().optional(),
  type: z.string().trim().optional(),
  attributionFirstTouch: z.string().optional(),
  attributionLastTouch: z.string().optional(),
  website: z.string().optional(),
  submittedAt: z.number().int().nonnegative().optional(),
  travelDates: z.string().trim().max(120).optional(),
  groupSize: z.string().trim().max(60).optional(),
  // Trip qualification — what the sales team needs to route and price a lead.
  tripDuration: z.enum(TRIP_DURATIONS).optional(),
  travelStyle: z.enum(TRAVEL_STYLES).optional(),
  bookingIntent: z.enum(BOOKING_INTENTS).optional(),
  occasion: z.string().trim().max(200).optional(),
  destinations: z.string().trim().max(500).optional(),
  answers: z.array(contactAnswerSchema).max(20).optional(),
})

export type ContactFormData = z.infer<typeof contactSchema>
export type ContactAnswer = z.infer<typeof contactAnswerSchema>
export type TripDuration = (typeof TRIP_DURATIONS)[number]
export type BudgetPreference = (typeof BUDGET_PREFERENCES)[number]
export type TravelStyle = (typeof TRAVEL_STYLES)[number]
export type BookingIntent = (typeof BOOKING_INTENTS)[number]

/**
 * Client-side shape for the contact page's trip enquiry form. The wire payload
 * (`contactSchema`) keeps `message` as the single prose field so the enquiry
 * email body and the n8n contract stay unchanged; this schema is what the form
 * actually validates, and the composed message is derived from it on submit.
 */
export const tripEnquirySchema = z.object({
  name: z.string().trim().min(1, "nameRequired").max(100),
  phone: z
    .string()
    .trim()
    .min(1, "phoneRequired")
    .refine((v) => isValidE164(v), { message: "phoneInvalid" }),
  email: z.string().trim().min(1, "emailRequired").email("emailInvalid").max(200),
  arrivalDate: z.string().trim().min(1, "dateRequired"),
  tripDuration: z.enum(TRIP_DURATIONS, { message: "chooseOption" }),
  adults: z.number().int().min(1).max(30),
  children: z.number().int().min(0).max(30),
  travelStyle: z.enum(TRAVEL_STYLES, { message: "chooseOption" }),
  bookingIntent: z.enum(BOOKING_INTENTS, { message: "chooseOption" }),
  occasion: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(2000).optional(),
  destinations: z.string().trim().max(500).optional(),
  website: z.string().optional(),
})

export type TripEnquiryData = z.infer<typeof tripEnquirySchema>

/**
 * The product-page enquiry dialog ("Ask about this cruise/tour"). It opens
 * prefilled from whatever the traveler already set in the booking rail, so the
 * configuration fields are all optional on the wire — the rail may have had
 * nothing selected. Error messages are message *keys*, resolved against
 * `contact.errors.*` by the form, the same way `tripEnquirySchema` works.
 */
export const productEnquirySchema = z.object({
  name: z.string().trim().min(1, "nameRequired").max(100),
  email: z.string().trim().min(1, "emailRequired").email("emailInvalid").max(200),
  phone: z
    .string()
    .trim()
    .min(1, "phoneRequired")
    .refine((v) => isValidE164(v), { message: "phoneInvalid" }),
  /** Selected cabin/option name, verbatim from the rail. */
  option: z.string().trim().max(160).optional(),
  /** `yyyy-MM-dd`, or empty when the traveler has no date yet. */
  departureDate: z.string().trim().max(10).optional(),
  adults: z.number().int().min(1).max(30),
  children: z.number().int().min(0).max(30),
  budgetPreference: z.enum(BUDGET_PREFERENCES).optional(),
  specialRequests: z.string().trim().max(2000).optional(),
  website: z.string().optional(),
})

export type ProductEnquiryData = z.infer<typeof productEnquirySchema>
