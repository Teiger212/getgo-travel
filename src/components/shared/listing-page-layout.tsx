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
}: ListingPageLayoutProps) {
  const containerClass = cn("mx-auto max-w-7xl px-4 sm:px-6 lg:px-8", containerClassName)

  if (banded) {
    return (
      <main className={cn("pb-6 sm:pb-9", className)}>
        <div className="border-b border-border/60 bg-[#f5f0e8]">
          <div className={cn(containerClass, "py-6 sm:py-9")}>
            <Breadcrumbs items={breadcrumbs} locale={locale} />

            <FadeIn eager direction="up" className={cn("max-w-3xl", headerClassName)}>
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
