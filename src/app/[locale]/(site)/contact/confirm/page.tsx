import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { EnquiryReceiptPanel } from "@/app/[locale]/(site)/contact/confirm/enquiry-receipt"
import { routing } from "@/i18n/routing"
import { BRAND_EMAIL, BRAND_NAME } from "@/lib/constants"
import { buildCanonicalUrl } from "@/lib/i18n-metadata"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("enquiry.confirm")
  const title = t("metaTitle", { brandName: BRAND_NAME })
  const description = t("metaDescription")
  return {
    title: { absolute: title },
    description,
    // A receipt with no content of its own to index, reachable only by sending
    // an enquiry — keeping it out of search also keeps it out of Search
    // Console's "crawled, no content" pile.
    robots: { index: false, follow: false },
    alternates: { canonical: buildCanonicalUrl("/contact/confirm", locale) },
    openGraph: {
      title,
      description,
      siteName: BRAND_NAME,
      type: "website",
    },
  }
}

export const revalidate = false // the receipt is client-side only, no data fetching

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function EnquiryConfirmPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations("enquiry.confirm")

  return (
    <main className="min-h-[70vh] bg-background">
      <EnquiryReceiptPanel
        brandEmail={BRAND_EMAIL}
        labels={{
          title: t.raw("title") as string,
          body: t("body"),
          recapHeading: t("recapHeading"),
          productLabel: t("productLabel"),
          nameLabel: t("nameLabel"),
          emailLabel: t("emailLabel"),
          emailCopyNote: t.raw("emailCopyNote") as string,
          fallbackBody: t.raw("fallbackBody") as string,
          backToProduct: t("backToProduct"),
          browseCruises: t("browseCruises"),
          browseTours: t("browseTours"),
          emptyTitle: t("emptyTitle"),
          emptyBody: t("emptyBody"),
        }}
      />
    </main>
  )
}
