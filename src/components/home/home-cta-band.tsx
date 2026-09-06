import { HomeCta } from "@/components/home/home-cta"
import { getCachedSiteSettings } from "@/sanity/lib/fetch"

/** Server wrapper so the contact-phone read streams on its own. */
export async function HomeCtaBand({ locale }: { locale: string }) {
  const siteSettings = await getCachedSiteSettings(locale)
  return <HomeCta whatsappPhone={siteSettings?.contactPhone} />
}
