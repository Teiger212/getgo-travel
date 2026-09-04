import Image from "next/image"
import { getTranslations } from "next-intl/server"
import { HeroVideoBackground } from "@/components/home/hero-video-background"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { isSanityConfigured } from "@/sanity/lib/client"
import { urlFor } from "@/sanity/lib/image"
import type { SanitySiteSettings } from "@/sanity/types"

const FALLBACK_HERO = "/images/hero-fallback.jpg"

interface HeroSectionProps {
  heroImage?: SanitySiteSettings["heroImage"]
  lqip?: string | null
}

/**
 * Full-bleed hero. A looping muted video plays over a still poster image; the
 * poster is the LCP element and stays visible under the video, so the section
 * reads correctly before the embed loads and for reduced-motion travelers.
 *
 * The header floats over this section transparently, so the scrim below is
 * load-bearing for legibility, not decoration:
 *
 *   - a flat black/25 base, so white nav text clears 4.5:1 even over a blown-out sky
 *   - a bottom-anchored gradient (black/60 -> transparent) behind the centered copy
 *   - a top band under the header
 *
 * Combined alpha in the text zone is ~0.70 => ~8.5:1 against white.
 */
export async function HeroSection({ heroImage, lqip }: HeroSectionProps) {
  const t = await getTranslations("hero")

  // 2880 covers a 1440pt display at 2x. next/image cannot invent detail above
  // the source width, so anything smaller here caps the whole srcset and the
  // hero goes soft on retina regardless of the `sizes` we hand the browser.
  const imageUrl =
    isSanityConfigured && heroImage
      ? urlFor(heroImage).width(2880).height(1620).auto("format").quality(80).url()
      : FALLBACK_HERO

  return (
    <section className="relative flex h-[calc(62svh/var(--page-zoom))] min-h-[420px] max-h-[640px] items-center overflow-hidden">
      <Image
        src={imageUrl}
        alt=""
        aria-hidden="true"
        fill
        priority
        sizes="100vw"
        quality={80}
        {...(lqip ? { placeholder: "blur" as const, blurDataURL: lqip } : {})}
        className="object-cover object-center"
      />
      <HeroVideoBackground />

      <div className="absolute inset-0 bg-black/25" aria-hidden="true" />
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/30 to-transparent"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/40 to-transparent"
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto text-center">
          <h1 className="font-serif text-4xl font-bold leading-[1.1] text-white sm:text-5xl lg:text-6xl">
            {t("tagline")}
          </h1>
          <p className="mx-auto mt-5 text-base leading-relaxed text-white/85 sm:text-lg">
            {t("subCopy")}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center">
            <Button asChild size="lg" className="rounded-full px-7">
              <Link href="/tours" data-testid="hero-primary-cta">
                {t("primaryCta")}
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-full border-white/70 bg-white/10 px-7 text-white hover:bg-white hover:text-foreground"
            >
              <Link href="/contact" data-testid="hero-secondary-cta">
                {t("secondaryCta")}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
