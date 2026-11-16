import { getTranslations } from "next-intl/server"
import { HeroVideoBackground } from "@/components/home/hero-video-background"
import { HomeCategories } from "@/components/home/home-categories"
import { SearchField } from "@/components/search/search-field"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"

/**
 * Home page top. One section, one H1, two layouts:
 *
 * Phones (below `lg`): no hero. The H1 is plain text on the page ground,
 * followed by the search field and the four category tiles. The video, scrim,
 * sub-copy and buttons are not shown, and the video never loads (see
 * `shouldSkipVideo`).
 *
 * `lg` and up: the full-bleed hero. A looping muted video fills the section
 * edge to edge over its first frame and the flat Midnight Karst ground, which
 * carry the section whenever the video is absent — before the player reports
 * PLAYING, for reduced-motion travelers, and wherever the browser refuses
 * autoplay (iOS Low Power Mode).
 *
 * The scrim is load-bearing for legibility, not decoration:
 *
 *   - a flat black/25 base, so white nav text clears 4.5:1 even over a blown-out sky
 *   - a bottom-anchored gradient (black/60 -> transparent) behind the centered copy
 *   - a top band under the header
 *
 * Combined alpha in the text zone is ~0.70 => ~8.5:1 against white.
 *
 * The H1 is rendered once and restyled at `lg` rather than duplicated per
 * layout, so the page has exactly one at every width.
 */
export async function HeroSection() {
  const t = await getTranslations("hero")

  return (
    <section className="relative lg:flex lg:h-[calc(62svh/var(--page-zoom))] lg:min-h-[420px] lg:max-h-[640px] lg:items-center lg:overflow-hidden lg:bg-[oklch(0.34_0.06_176)]">
      <HeroVideoBackground />

      <div className="absolute inset-0 hidden bg-black/25 lg:block" aria-hidden="true" />
      <div
        className="absolute inset-0 hidden bg-gradient-to-t from-black/60 via-black/30 to-transparent lg:block"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 top-0 hidden h-32 bg-gradient-to-b from-black/40 to-transparent lg:block"
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-7xl px-4 pt-5 pb-8 sm:px-6 sm:pt-8 lg:px-8 lg:py-16">
        <div className="lg:mx-auto lg:text-center">
          <h1 className="font-serif text-[28px] font-bold leading-[1.15] tracking-tight text-foreground sm:text-4xl lg:text-6xl lg:leading-[1.1] lg:tracking-normal lg:text-white">
            {t("tagline")}
          </h1>

          <div className="mt-4 space-y-4 lg:hidden">
            <SearchField className="h-12" />
            <HomeCategories />
          </div>

          <p className="mx-auto mt-5 hidden text-lg leading-relaxed text-white/85 lg:block">
            {t("subCopy")}
          </p>

          <div className="mt-8 hidden gap-3 lg:flex lg:flex-row lg:items-center lg:justify-center">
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
