import { getLocale } from "next-intl/server"
import { MobileTabBarClient } from "@/components/layout/mobile-tab-bar-client"
import { resolveSiteContact } from "@/lib/site-contact"
import { getCachedSiteSettings } from "@/sanity/lib/fetch"

/**
 * Server half of the phone tab bar: resolves the contact channels from site
 * settings (the same source as the top contact strip) and hands them to the
 * client bar, the way `Header` receives `TopBar`.
 */
export async function MobileTabBar() {
  const locale = await getLocale()
  const settings = await getCachedSiteSettings(locale)
  return <MobileTabBarClient contact={resolveSiteContact(settings)} />
}
