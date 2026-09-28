import { SiFacebook, SiInstagram, SiTripadvisor, SiYoutube } from "@icons-pack/react-simple-icons"
import { Mail, Phone } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"
import { WhatsAppIcon, ZaloIcon } from "@/components/layout/contact-icons"
import { BRAND_EMAIL } from "@/lib/constants"
import { getCachedSiteSettings } from "@/sanity/lib/fetch"

const fallbackPhone = "+84 862 522 029"

const fallbackSocialLinks = [
  { platform: "Facebook", url: "https://www.facebook.com/GetGoTravel/" },
  { platform: "Instagram", url: "https://www.instagram.com/getgotravel.vn/" },
  { platform: "YouTube", url: "https://www.youtube.com/@getgotravelvn" },
  {
    platform: "TripAdvisor",
    url: "https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html",
  },
]

const socialIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Facebook: SiFacebook,
  Instagram: SiInstagram,
  YouTube: SiYoutube,
  TripAdvisor: SiTripadvisor,
}

/**
 * Contact strip that sits above the main nav. Rendered on the server so the
 * phone/social values come from Sanity site settings; the collapse-on-scroll
 * behaviour lives in `Header`, which receives this as a prop.
 */
export async function TopBar() {
  const t = await getTranslations("footer")
  const locale = await getLocale()
  const settings = await getCachedSiteSettings(locale)

  const contactEmail = settings?.contactEmail || BRAND_EMAIL
  const contactPhone = settings?.contactPhone || fallbackPhone
  const phoneDigits = contactPhone.replace(/[^\d+]/g, "")
  const waDigits = phoneDigits.replace(/\D/g, "")

  const socialLinks = (
    settings?.socialLinks?.length ? settings.socialLinks : fallbackSocialLinks
  ).filter((social) => Boolean(social.url))

  const iconLinkCls =
    "inline-flex size-8 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"

  return (
    <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 text-[13px] text-white sm:px-6 lg:px-8">
      <p className="hidden truncate font-medium md:block">{t("tagline")}</p>

      <div className="flex items-center gap-2 sm:gap-3">
        <a href={`tel:${phoneDigits}`} className={iconLinkCls} aria-label={contactPhone}>
          <Phone className="size-[18px]" aria-hidden="true" />
        </a>
        <a
          href={`https://wa.me/${waDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          className={iconLinkCls}
          aria-label="WhatsApp"
        >
          <WhatsAppIcon className="size-[18px]" />
        </a>
        <a
          href={`https://zalo.me/${waDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          className={iconLinkCls}
          aria-label="Zalo"
        >
          <ZaloIcon className="size-[18px]" />
        </a>
        <a
          href={`mailto:${contactEmail}`}
          className="inline-flex items-center gap-2 rounded-full px-2 py-1 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <Mail className="size-[18px] shrink-0" aria-hidden="true" />
          <span className="hidden truncate sm:inline">{contactEmail}</span>
        </a>
      </div>

      {socialLinks.length > 0 && (
        <div className="hidden items-center gap-2 sm:flex sm:gap-3">
          {socialLinks.map((social, index) => {
            const Icon = social.platform ? socialIconMap[social.platform] : undefined
            if (!Icon) return null

            return (
              <a
                key={social.platform ?? social.url ?? String(index)}
                href={social.url ?? ""}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.platform ?? undefined}
                className={iconLinkCls}
              >
                <Icon className="size-[18px]" aria-hidden="true" />
              </a>
            )
          })}
        </div>
      )}
    </div>
  )
}
