import { getTranslations } from "next-intl/server"
import type { EnquiryLabels } from "@/components/product/v2/enquiry-dialog"

/** Days of notice we need before a departure — blocks same-day enquiries. */
export const ENQUIRY_MIN_LEAD_DAYS = 3

/**
 * Resolves the enquiry dialog's copy on the server. The dialog takes labels as
 * props rather than reading `useTranslations` itself: ~40 strings used on two
 * routes do not belong in `CLIENT_NAMESPACES`, which ships to every page.
 */
export async function getEnquiryLabels(locale: string): Promise<EnquiryLabels> {
  const t = await getTranslations({ locale, namespace: "enquiry" })
  const te = await getTranslations({ locale, namespace: "contact.errors" })

  return {
    title: t("title"),
    subtitle: t("subtitle"),
    close: t("close"),
    yourDetails: t("yourDetails"),
    nameLabel: t("nameLabel"),
    namePlaceholder: t("namePlaceholder"),
    emailLabel: t("emailLabel"),
    emailPlaceholder: t("emailPlaceholder"),
    phoneLabel: t("phoneLabel"),
    phoneHint: t("phoneHint"),
    tripDetails: t("tripDetails"),
    optionLabel: t("optionLabel"),
    optionPlaceholder: t("optionPlaceholder"),
    departureLabel: t("departureLabel"),
    departurePlaceholder: t("departurePlaceholder"),
    departureHint: t("departureHint", { days: ENQUIRY_MIN_LEAD_DAYS }),
    travelersLabel: t("travelersLabel"),
    adultsLabel: t("adultsLabel"),
    adultsHint: t("adultsHint"),
    adultsDecrease: t("adultsDecrease"),
    adultsIncrease: t("adultsIncrease"),
    childrenLabel: t("childrenLabel"),
    childrenHint: t("childrenHint"),
    childrenDecrease: t("childrenDecrease"),
    childrenIncrease: t("childrenIncrease"),
    totalLabel: t("totalLabel"),
    totalNote: t("totalNote"),
    childNote: t("childNote"),
    taxNote: t("taxNote"),
    budgetQuestion: t("budgetQuestion"),
    budgetHigherTitle: t("budgetHigherTitle"),
    budgetHigherBody: t("budgetHigherBody"),
    budgetLowerTitle: t("budgetLowerTitle"),
    budgetLowerBody: t("budgetLowerBody"),
    anythingElse: t("anythingElse"),
    requestsLabel: t("requestsLabel"),
    requestsPlaceholder: t("requestsPlaceholder"),
    privacyNote: t("privacyNote"),
    cancel: t("cancel"),
    submit: t("submit"),
    submitting: t("submitting"),
    errors: {
      nameRequired: te("nameRequired"),
      emailRequired: te("emailRequired"),
      emailInvalid: te("emailInvalid"),
      emailUndeliverable: te("emailUndeliverable"),
      phoneRequired: te("phoneRequired"),
      phoneInvalid: te("phoneInvalid"),
      submitFailed: te("submitFailed"),
      rateLimited: te("rateLimited"),
    },
  }
}
