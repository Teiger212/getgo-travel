import { ArrowRight, Landmark, Mountain, Users, Utensils } from "lucide-react"
import { getTranslations } from "next-intl/server"
import type { ReactNode } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import { YouTubeEmbed } from "@/components/shared/youtube-embed"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { ABOUT_VIDEO_ID } from "@/lib/constants"

interface AboutHeroProps {
  /** Rendered above the headline, inside the same tinted band. */
  breadcrumbs?: ReactNode
}

/** About hero: what Vietnam is, next to a film of it. */
export async function AboutHero({ breadcrumbs }: AboutHeroProps) {
  const t = await getTranslations("about")

  const highlights = [
    { icon: Mountain, label: t("highlightLandscapes") },
    { icon: Landmark, label: t("highlightCulture") },
    { icon: Users, label: t("highlightPeople") },
    { icon: Utensils, label: t("highlightCuisine") },
  ]

  return (
    <section className="bg-[#faf9fb]">
      <div className="mx-auto max-w-7xl px-4 pt-4 pb-8 sm:px-6 sm:pt-6 sm:pb-10 lg:px-8">
        {breadcrumbs}

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-stretch lg:gap-14">
          <FadeIn eager direction="right">
            <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase sm:text-sm">
              {t("heroEyebrow")}
            </p>

            <h1 className="mt-1 text-4xl leading-[1.05] font-bold tracking-tight text-foreground sm:text-5xl">
              {t("heroHeadline")}
            </h1>

            <p className="mt-3 max-w-xl text-lg leading-snug font-medium text-foreground sm:text-xl">
              {t("heroTagline")}
            </p>

            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
              {t("heroBody")}
            </p>

            <Button asChild size="lg" className="mt-7">
              <Link href="/tours">
                {t("exploreVietnam")}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>

            {/* What travelers come for, as a caption strip — bare labels, so it
                reads as a footnote to the paragraph above rather than a second
                promise block competing with the section below. */}
            <ul className="mt-7 grid grid-cols-2 gap-y-5 sm:grid-cols-4">
              {highlights.map(({ icon: Icon, label }, index) => (
                <li
                  key={label}
                  className={
                    index === 0
                      ? "flex items-center gap-2.5 pr-4"
                      : "flex items-center gap-2.5 border-border/70 pr-4 sm:border-l sm:pl-5"
                  }
                >
                  <Icon
                    className="size-6 shrink-0 text-primary"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span className="text-[13px] leading-tight font-medium text-foreground/85">
                    {label}
                  </span>
                </li>
              ))}
            </ul>
          </FadeIn>

          {/* Video leads on mobile: stacked under the copy it would sit below a
              screenful of text, and it is the fastest proof of what Vietnam
              looks like. */}
          <FadeIn eager direction="left" className="order-first lg:order-last lg:h-full">
            <YouTubeEmbed
              videoId={ABOUT_VIDEO_ID}
              title={t("videoTitle")}
              playLabel={t("videoPlayLabel", { title: t("videoTitle") })}
              className="lg:aspect-auto lg:h-full"
              posterFit="contain"
              priority
            />
          </FadeIn>
        </div>
      </div>
    </section>
  )
}
