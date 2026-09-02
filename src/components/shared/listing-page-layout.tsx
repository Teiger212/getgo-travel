import Image from "next/image"
import type { ReactNode } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import type { BreadcrumbEntry } from "@/components/layout/breadcrumbs"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { cn } from "@/lib/utils"

export interface ListingPageLayoutProps {
  title: string
  description: string
  breadcrumbs: BreadcrumbEntry[]
  locale: string
  children: ReactNode
  className?: string
  headerClassName?: string
  /** Overrides the default `max-w-7xl` content width (e.g. wider catalogue grids). */
  containerClassName?: string
  /**
   * Puts the breadcrumbs + heading on a full-bleed parchment band, serif
   * headline included, so the top of a catalogue page reads editorial rather
   * than like a bare form.
   */
  banded?: boolean
  /** Small uppercase line above the headline (banded layout only). */
  eyebrow?: ReactNode
  /**
   * Full-bleed photograph behind the banded header. The image sits on the
   * right and is washed out toward the left by a background-tinted gradient so the
   * headline keeps AA contrast without a flat scrim over the whole photo.
   */
  bannerImage?: string
  bannerImageAlt?: string
  /** Inline link/CTA under the description (banded layout only). */
  headerAction?: ReactNode
  /**
   * Extra bottom room inside the band so a floating element (a filter card)
   * can be pulled up over the banner without covering the copy.
   */
  bannerFooterSpace?: boolean
}

export function ListingPageLayout({
  title,
  description,
  breadcrumbs,
  locale,
  children,
  className,
  headerClassName,
  containerClassName,
  banded,
  eyebrow,
  bannerImage,
  bannerImageAlt,
  headerAction,
  bannerFooterSpace,
}: ListingPageLayoutProps) {
  const containerClass = cn("mx-auto max-w-7xl px-4 sm:px-6 lg:px-8", containerClassName)

  if (banded) {
    return (
      <main className={cn("pb-6 sm:pb-9", className)}>
        <div
          className={cn(
            "relative isolate overflow-hidden",
            bannerImage ? "bg-background" : "border-b border-border/60 bg-[#f5f0e8]",
            bannerImage && "lg:min-h-[540px]",
          )}
        >
          {bannerImage && (
            <div aria-hidden className="absolute inset-0 -z-10">
              <Image
                src={bannerImage}
                alt={bannerImageAlt ?? ""}
                fill
                priority
                sizes="100vw"
                className="object-cover object-center"
              />
              {/* Parchment wash: solid over the copy on the left, thinning
                  through the middle, clear photograph on the right. */}
              <div className="absolute inset-0 bg-background/92 lg:hidden" />
              <div className="absolute inset-0 hidden bg-gradient-to-r from-background from-30% via-background/70 via-52% to-transparent to-78% lg:block" />
              {/* Bottom fade dissolves the banner into the listing background so
                  there is no hard seam where the photograph stops. */}
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background via-background/60 to-transparent lg:h-36" />
            </div>
          )}

          <div
            className={cn(
              containerClass,
              "py-6 sm:py-9",
              bannerImage && bannerFooterSpace && "lg:pb-28",
            )}
          >
            <Breadcrumbs items={breadcrumbs} locale={locale} />

            <FadeIn
              eager
              direction="up"
              className={cn(bannerImage ? "max-w-3xl lg:max-w-xl" : "max-w-3xl", headerClassName)}
            >
              {eyebrow && (
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                  {eyebrow}
                </p>
              )}
              <h1 className="font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-5xl">
                {title}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {description}
              </p>
              {headerAction && <div className="mt-6">{headerAction}</div>}
            </FadeIn>
          </div>
        </div>

        <div className={containerClass}>{children}</div>
      </main>
    )
  }

  return (
    <main className={cn("py-6 sm:py-9", className)}>
      <div className={containerClass}>
        <Breadcrumbs items={breadcrumbs} locale={locale} />

        {(() => {
          const heading = (
            <FadeIn eager direction="up" className="max-w-3xl">
              <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                {title}
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-muted-foreground sm:mt-6">
                {description}
              </p>
            </FadeIn>
          )
          return headerClassName ? <div className={cn(headerClassName)}>{heading}</div> : heading
        })()}

        {children}
      </div>
    </main>
  )
}
