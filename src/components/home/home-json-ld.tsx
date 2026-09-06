import { JsonLdScript } from "next-seo"
import { BRAND_EMAIL, BRAND_NAME } from "@/lib/constants"
import {
  buildJsonLdGraph,
  generateOrganizationJsonLd,
  generateWebSiteJsonLd,
} from "@/lib/structured-data"
import { getCachedSiteSettings } from "@/sanity/lib/fetch"

/**
 * Organization + WebSite graph. Split out of the page so its Sanity read (the
 * social links and aggregate rating) streams in its own Suspense boundary
 * instead of holding back the hero.
 */
export async function HomeJsonLd({ locale }: { locale: string }) {
  const siteSettings = await getCachedSiteSettings(locale)

  return (
    <JsonLdScript
      data={buildJsonLdGraph(
        generateOrganizationJsonLd({
          socialLinks:
            siteSettings?.socialLinks?.filter((l): l is typeof l & { url: string } => !!l.url) ??
            undefined,
          locale,
          ratingValue: siteSettings?.ratingValue,
          ratingCount: siteSettings?.ratingCount,
          bestRating: siteSettings?.bestRating,
          brandName: BRAND_NAME,
          email: BRAND_EMAIL,
        }),
        generateWebSiteJsonLd(locale, BRAND_NAME),
      )}
      scriptKey="graph"
    />
  )
}
