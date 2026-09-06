import { TrustStripe } from "@/components/home/trust-stripe"
import { getCachedSiteSettings } from "@/sanity/lib/fetch"

/** Server wrapper so the stats read streams on its own instead of blocking the hero. */
export async function TrustStripeBand({ locale }: { locale: string }) {
  const siteSettings = await getCachedSiteSettings(locale)
  return <TrustStripe stats={siteSettings?.stats ?? []} />
}
