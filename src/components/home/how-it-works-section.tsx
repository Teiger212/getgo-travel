"use client"

import { useLocale, useTranslations } from "next-intl"
import { StaggerChildren, StaggerItem } from "@/components/animations/stagger-children"
import { Button } from "@/components/ui/button"
import { Link, usePathname } from "@/i18n/navigation"
import { readAttributionState } from "@/lib/analytics/attribution"
import { trackContactCtaClick } from "@/lib/analytics/events"

/**
 * Three-step planning band. Sits on the brand red so it reads as one decisive
 * moment between browsing and enquiring — the only full-bleed color block on
 * the homepage, deliberately, so it carries the primary conversion CTA.
 */
export function HowItWorksSection() {
  const t = useTranslations("home")
  const locale = useLocale()
  const pathname = usePathname()

  const steps = [
    { title: t("howItWorksStep1Title"), description: t("howItWorksStep1Description") },
    { title: t("howItWorksStep2Title"), description: t("howItWorksStep2Description") },
    { title: t("howItWorksStep3Title"), description: t("howItWorksStep3Description") },
  ]

  return (
    <section className="bg-primary py-14 text-primary-foreground">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-center font-serif text-2xl font-semibold sm:text-3xl">
          {t("howItWorksTitle")}
        </h2>

        <StaggerChildren
          staggerDelay={0.15}
          className="mt-10 grid gap-8 sm:grid-cols-3 sm:gap-10 lg:gap-12"
        >
          {steps.map((step, index) => (
            <StaggerItem key={step.title} className="flex gap-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-primary-foreground/60 text-sm font-semibold">
                {index + 1}
              </span>
              <div>
                <h3 className="text-base font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-primary-foreground/80">
                  {step.description}
                </p>
              </div>
            </StaggerItem>
          ))}
        </StaggerChildren>

        <div className="mt-12 flex justify-center">
          <Button
            asChild
            size="lg"
            className="bg-background text-primary hover:bg-background/90"
            onClick={() =>
              trackContactCtaClick({
                attribution: readAttributionState(),
                destinationPath: "/contact",
                locale,
                pagePath: pathname,
                surface: "home_how_it_works",
              })
            }
          >
            <Link href="/contact">{t("createMyTrip")}</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
