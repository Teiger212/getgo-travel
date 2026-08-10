"use client"

import { SiWhatsapp } from "@icons-pack/react-simple-icons"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"

interface HomeCtaProps {
  /** Phone used for the WhatsApp deep link. Falls back to the Hanoi office line. */
  whatsappPhone?: string | null
}

const FALLBACK_PHONE = "+84 862 522 029"
const BACKGROUND = "/images/cta-hanoi-sunset.jpg"

/**
 * Closing invitation. Full-bleed sunset photograph with two ways to reach the
 * team — a planning form for people who want to think, WhatsApp for people who
 * want to talk now.
 */
export function HomeCta({ whatsappPhone }: HomeCtaProps) {
  const t = useTranslations("home")
  const waNumber = (whatsappPhone || FALLBACK_PHONE).replace(/\D/g, "")

  return (
    <section className="relative isolate overflow-hidden">
      <Image
        src={BACKGROUND}
        alt=""
        fill
        className="-z-10 object-cover object-center"
        sizes="100vw"
      />
      <div className="absolute inset-0 -z-10 bg-ink/45" aria-hidden="true" />

      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <h2 className="font-serif text-3xl font-semibold leading-tight text-white drop-shadow-sm sm:text-4xl lg:text-5xl">
          {t("ctaTitle")}
        </h2>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
          <Button asChild size="lg" className="w-full min-w-56 sm:w-auto">
            <Link href="/contact">{t("ctaPlanTrip")}</Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="secondary"
            className="w-full min-w-56 bg-white text-foreground hover:bg-white/90 sm:w-auto"
          >
            <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noopener noreferrer">
              <SiWhatsapp className="size-5" aria-hidden="true" />
              {t("ctaWhatsApp")}
            </a>
          </Button>
        </div>
      </div>
    </section>
  )
}
