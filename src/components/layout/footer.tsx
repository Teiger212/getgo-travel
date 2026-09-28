import { SiFacebook, SiInstagram, SiTripadvisor, SiYoutube } from "@icons-pack/react-simple-icons"
import { Clock, Mail, MapPin, Phone, ShieldCheck } from "lucide-react"
import Image from "next/image"
import { getLocale, getTranslations } from "next-intl/server"
import { Link } from "@/i18n/navigation"
import { BRAND_EMAIL, BRAND_NAME } from "@/lib/constants"
import { getCachedSiteSettings } from "@/sanity/lib/fetch"

const fallbackSocialLinks = [
  { platform: "Facebook", url: "https://www.facebook.com/GetGoTravel/" },
  { platform: "Instagram", url: "https://www.instagram.com/getgotravel.vn/" },
  { platform: "YouTube", url: "https://www.youtube.com/@getgotravelvn" },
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

  const linkCls = "block py-1.5 text-sm text-white/65 transition-colors hover:text-white"
  const contactCls =
    "flex items-center gap-2 py-1.5 text-sm text-white/65 transition-colors hover:text-white"
  const headingCls = "mb-3 text-base font-semibold text-white"

  return (
    <footer className="bg-ink text-white" role="contentinfo">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {/*
          Five semantic columns: brand block, three link groups, then the Hanoi
          support block. Mobile stacks to 2 cols with the brand spanning both.
        */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-5 lg:gap-x-10">
          <div className="col-span-2 lg:col-span-1">
            <Link
              href="/"
              className="flex w-fit items-center transition-opacity duration-200 ease-out hover:opacity-80"
              aria-label={`${brandName} — home`}
            >
              {/*
                Same lockup as the header. The artwork is dark ink on transparency,
                so it needs brightness-0 invert to read as white on bg-ink.
              */}
              <Image
                src="/images/logo-full.png"
                alt=""
                width={2061}
                height={479}
                sizes="(min-width: 640px) 189px, 172px"
                className="h-10 w-auto object-contain brightness-0 invert sm:h-11"
              />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/65">{t("tagline")}</p>
            <a href={`mailto:${contactEmail}`} className={`mt-4 ${contactCls}`}>
              <Mail className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{contactEmail}</span>
            </a>
            <p className="flex items-start gap-2 py-1.5 text-sm text-white/65">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{t("registeredCompany")}</span>
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {socialLinks.map((social, index) => {
                const Icon = (social.platform && socialIconMap[social.platform]) || MapPin
                return (
                  <a
                    key={social.platform ?? social.url ?? String(index)}
                    href={social.url ?? ""}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.platform ?? undefined}
                    className="flex size-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition-colors hover:border-white/40 hover:text-white"
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </a>
                )
              })}
            </div>
          </div>

          <div>
            <h3 className={headingCls}>{t("explore")}</h3>
            <Link href="/explore" className={linkCls}>
              {t("destinations")}
            </Link>
            <Link href="/tours" className={linkCls}>
              {t("tours")}
            </Link>
            <Link href="/cruises" className={linkCls}>
              {t("haLongCruises")}
            </Link>
            <Link href="/guides" className={linkCls}>
              {t("guides")}
            </Link>
          </div>

          <div>
            <h3 className={headingCls}>{t("company")}</h3>
            <Link href="/about" className={linkCls}>
              {t("aboutUs")}
            </Link>
            <Link href="/about#team" className={linkCls}>
              {t("ourTeam")}
            </Link>
            <Link href="/blog" className={linkCls}>
              {t("blog")}
            </Link>
            <Link href="/contact" className={linkCls}>
              {t("contactUs")}
            </Link>
          </div>

          <div>
            <h3 className={headingCls}>{t("support")}</h3>
            <Link href="/faq" className={linkCls}>
              {t("faqs")}
            </Link>
            <Link href="/terms" className={linkCls}>
              {t("termsConditions")}
            </Link>
            <Link href="/privacy" className={linkCls}>
              {t("privacyPolicy")}
            </Link>
          </div>

          <div className="col-span-2 lg:col-span-1">
            <h3 className={headingCls}>{t("localSupport")}</h3>
            <p className="max-w-xs text-sm leading-relaxed text-white/65">{t("supportBlurb")}</p>
            <a href={`tel:${contactPhone.replace(/\s/g, "")}`} className={`mt-3 ${contactCls}`}>
              <Phone className="size-4 shrink-0" aria-hidden="true" />
              {contactPhone}
            </a>
            {settings?.officeAddress && (
              <p className="flex items-start gap-2 py-1.5 text-sm text-white/65">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span className="whitespace-pre-line">{settings.officeAddress}</span>
              </p>
            )}
            {settings?.operatingHours && (
              <p className="flex items-start gap-2 py-1.5 text-sm text-white/65">
                <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span className="whitespace-pre-line">{settings.operatingHours}</span>
              </p>
            )}
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 text-center">
          <p className="text-sm text-white/55">
            &copy; {currentYear} {brandName}. {tc("allRightsReserved")}
          </p>
          <p className="mt-2 font-serif text-sm italic text-white/55">{t("servingWithHeart")}</p>
        </div>
      </div>
    </footer>
  )
}
