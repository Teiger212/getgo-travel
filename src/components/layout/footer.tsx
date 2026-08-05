import { SiFacebook, SiInstagram, SiTripadvisor, SiYoutube } from "@icons-pack/react-simple-icons"
import { Clock, Mail, MapPin, Phone } from "lucide-react"
import Image from "next/image"
import { getLocale, getTranslations } from "next-intl/server"
import { Link } from "@/i18n/navigation"
import { BRAND_EMAIL, BRAND_NAME } from "@/lib/constants"
import { getCachedSiteSettings } from "@/sanity/lib/fetch"

const fallbackSocialLinks = [
  { platform: "Facebook", url: "https://www.facebook.com/GetGoTravel/" },
  {
    platform: "TripAdvisor",
    url: "https://www.tripadvisor.com/Attraction_Review-g293924-d34034868-Reviews-Getgo_Travel-Hanoi.html",
  },
]

const fallbackPhone = "+84 862 522 029"

const socialIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Facebook: SiFacebook,
  Instagram: SiInstagram,
  YouTube: SiYoutube,
  TripAdvisor: SiTripadvisor,
}

function isValidSocialUrl(social: { url?: string | null }): boolean {
  if (!social.url) return false
  try {
    const parsed = new URL(social.url)
    const hostname = parsed.hostname.replace("www.", "")
    const knownPlatforms = ["facebook.com", "instagram.com", "youtube.com", "tripadvisor.com"]
    if (!knownPlatforms.includes(hostname)) return true
    return (
      parsed.pathname
        .replace(/^\/|\/$/g, "")
        .split("/")
        .filter(Boolean).length > 0
    )
  } catch {
    return false
  }
}

export async function Footer() {
  const t = await getTranslations("footer")
  const tc = await getTranslations("common")

  const locale = await getLocale()
  const settings = await getCachedSiteSettings(locale)
  const brandName = BRAND_NAME

  const contactEmail = settings?.contactEmail || BRAND_EMAIL
  const contactPhone = settings?.contactPhone || fallbackPhone
  const socialLinks = (
    settings?.socialLinks?.length ? settings.socialLinks : fallbackSocialLinks
  ).filter(isValidSocialUrl)

  const currentYear = new Date().getFullYear()

  const linkCls = "block py-1 text-sm text-white/60 transition-colors hover:text-white/90"
  const contactCls =
    "flex items-center gap-2 py-1 text-sm text-white/60 transition-colors hover:text-white/90"
  const headingCls = "mb-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-white/45"

  return (
    <footer className="bg-ink text-white" role="contentinfo">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
        {/*
          Semantic columns: brand block spans 2, then three link/contact columns.
          Mobile stacks to 2 cols; the brand block spans both.
        */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-7 lg:grid-cols-5 lg:gap-x-10">
          <div className="col-span-2 lg:col-span-2">
            <Link href="/" className="flex items-center gap-2" aria-label={`${brandName} — home`}>
              <Image
                src="/images/logo.svg"
                alt=""
                width={40}
                height={40}
                className="h-9 w-auto object-contain"
              />
              <span className="font-serif text-base font-bold tracking-wide text-white">
                {brandName}
              </span>
            </Link>
            <p className="mt-3 max-w-xs text-sm text-white/50">{t("tagline")}</p>
            <a href={`mailto:${contactEmail}`} className={`mt-3 ${contactCls}`}>
              <Mail className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{contactEmail}</span>
            </a>
            <div className="mt-3 flex items-center gap-4">
              {socialLinks.map((social, index) => {
                const Icon = (social.platform && socialIconMap[social.platform]) || MapPin
                return (
                  <a
                    key={social.platform ?? social.url ?? String(index)}
                    href={social.url ?? ""}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.platform ?? undefined}
                    className="text-white/40 transition-colors hover:text-white/80"
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </a>
                )
              })}
            </div>
          </div>

          <div>
            <h3 className={headingCls}>{t("discover")}</h3>
            <Link href="/cruises" className={linkCls}>
              {t("allCruises")}
            </Link>
            <Link href="/tours" className={linkCls}>
              {t("allTours")}
            </Link>
            <Link href="/explore" className={linkCls}>
              {t("explore")}
            </Link>
            <Link href="/guides" className={linkCls}>
              {t("guides")}
            </Link>
          </div>

          <div>
            <h3 className={headingCls}>{t("company")}</h3>
            <Link href="/about" className={linkCls}>
              {t("about")}
            </Link>
            <Link href="/about#team" className={linkCls}>
              {t("team")}
            </Link>
            <Link href="/blog" className={linkCls}>
              {t("blog")}
            </Link>
            <Link href="/faq" className={linkCls}>
              {t("faq")}
            </Link>
          </div>

          <div>
            <h3 className={headingCls}>{t("localSupport")}</h3>
            <a href={`tel:${contactPhone.replace(/\s/g, "")}`} className={contactCls}>
              <Phone className="size-3.5 shrink-0" aria-hidden="true" />
              {contactPhone}
            </a>
            {settings?.officeAddress && (
              <p className="flex items-start gap-2 py-1 text-sm text-white/60">
                <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span className="whitespace-pre-line">{settings.officeAddress}</span>
              </p>
            )}
            {settings?.operatingHours && (
              <p className="flex items-start gap-2 py-1 text-sm text-white/60">
                <Clock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span className="whitespace-pre-line">{settings.operatingHours}</span>
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 border-t border-white/[0.07] pt-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-white/40">
              &copy; {currentYear} {brandName}. {tc("allRightsReserved")}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/40">
              <Link href="/privacy" className="transition-colors hover:text-white/60">
                {t("privacyPolicy")}
              </Link>
              <Link href="/terms" className="transition-colors hover:text-white/60">
                {t("termsOfService")}
              </Link>
              <span>{t("vnatLicense")}</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
