import { getTranslations } from "next-intl/server"
import { HeroVideoBackground } from "@/components/home/hero-video-background"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"

/**
 * Full-bleed hero. A looping muted video fills the section edge to edge; there
 * is no poster image, so the headline is the LCP element and the flat Midnight
 * Karst ground below carries the section whenever the video is absent — before
 * the player reports PLAYING, for reduced-motion travelers, and wherever the
 * browser refuses autoplay (iOS Low Power Mode).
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
export async function HeroSection() {
  const t = await getTranslations("hero")

  return (
    <section className="relative flex h-[calc(62svh/var(--page-zoom))] min-h-[420px] max-h-[640px] items-center overflow-hidden bg-[oklch(0.34_0.06_176)]">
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
