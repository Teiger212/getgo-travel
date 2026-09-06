"use client"

import { HandCoins, Headset, MapPin, ShieldCheck } from "lucide-react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { FadeIn } from "@/components/animations/fade-in"
import { StaggerChildren, StaggerItem } from "@/components/animations/stagger-children"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { getIcon } from "@/lib/icon-map"
import { cn } from "@/lib/utils"

interface Usp {
  icon?: string | null
  title?: string | null
  description?: string | null
}

interface RecommendedByLocalsSectionProps {
  /** Sanity `siteSettings.usps`. Falls back to the translated defaults below. */
  usps?: Usp[]
  /** Team photo. Omit to render the promises full-width (About page already shows a photo). */
  imageUrl?: string | null
  imageLqip?: string | null
  imageAlt?: string | null
  /** Hide the "Meet Our Team" button where the team is already on the page. */
  showCta?: boolean
  /**
   * "inline" (home) sets the promises as plain icon + text in the editorial
   * column. "cards" (about) boxes each one, which is what carries them when
   * they are the whole section rather than a column beside a photo.
   */
  variant?: "inline" | "cards"
  /** Centre the heading. Pairs with `variant="cards"`. */
  align?: "left" | "center"
}

const FALLBACK_ICONS = [ShieldCheck, HandCoins, MapPin, Headset]

/**
 * Editorial promise block: one photo of the actual team next to four concrete
 * commitments. The photo is load-bearing — it is the proof that a real Hanoi
 * team stands behind the recommendations, so it leads on desktop.
 */
export function RecommendedByLocalsSection({
  usps,
  imageUrl,
  imageLqip,
  imageAlt,
  showCta = true,
  variant = "inline",
  align = "left",
}: RecommendedByLocalsSectionProps) {
  const t = useTranslations("home")

  const fallback: Usp[] = [
    { title: t("uspVettedTitle"), description: t("uspVettedDescription") },
    { title: t("uspPricingTitle"), description: t("uspPricingDescription") },
    { title: t("uspExpertiseTitle"), description: t("uspExpertiseDescription") },
    { title: t("uspSupportTitle"), description: t("uspSupportDescription") },
  ]

  const items = (usps?.length ? usps : fallback).slice(0, 4)

  const isCards = variant === "cards"

  const promises = (
    <StaggerChildren
      staggerDelay={0.12}
      className={cn("grid sm:grid-cols-2", isCards ? "items-stretch gap-5" : "gap-x-10 gap-y-8")}
    >
      {items.map((usp, index) => {
        const Icon = getIcon(usp.icon ?? "") || FALLBACK_ICONS[index] || ShieldCheck
        return (
          <StaggerItem
            key={usp.title ?? index}
            className={cn(
              "flex gap-4",
              isCards && "h-full gap-5 rounded-2xl border border-border/70 bg-muted/30 p-6",
            )}
          >
            <Icon
              className={cn("mt-0.5 shrink-0 text-primary", isCards ? "size-8" : "size-6")}
              strokeWidth={1.5}
            />
            <div>
              <h3 className="text-base font-semibold text-foreground">{usp.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {usp.description}
              </p>
            </div>
          </StaggerItem>
        )
      })}
    </StaggerChildren>
  )

  return (
    <section>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {imageUrl ? (
          <div className="grid gap-10 lg:grid-cols-2 lg:items-stretch lg:gap-16">
            <FadeIn
              direction="right"
              className="relative aspect-[4/3] overflow-hidden rounded-xl lg:aspect-auto lg:h-full lg:min-h-[28rem]"
            >
              <Image
                src={imageUrl}
                alt={imageAlt || t("teamPhotoAlt")}
                fill
                className="object-cover"
                sizes="(min-width: 1024px) 50vw, 100vw"
                {...(imageLqip ? { placeholder: "blur" as const, blurDataURL: imageLqip } : {})}
              />
            </FadeIn>

            <div>
              <h2 className="font-serif text-3xl font-semibold leading-tight text-foreground sm:text-4xl">
                {t("recommendedTitle")}
              </h2>
              <div className="mt-8">{promises}</div>
              {showCta && (
                <Button asChild size="lg" className="mt-10">
                  <Link href="/about">{t("meetOurTeam")}</Link>
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div>
            <h2
              className={cn(
                "font-serif text-3xl font-semibold leading-tight text-foreground sm:text-4xl",
                align === "center" ? "mx-auto max-w-4xl text-center" : "max-w-2xl",
              )}
            >
              {t("recommendedTitle")}
            </h2>
            <div className="mt-8">{promises}</div>
            {showCta && (
              <Button asChild size="lg" className="mt-10">
                <Link href="/about">{t("meetOurTeam")}</Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
