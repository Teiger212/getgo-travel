import { ArrowRight, Send } from "lucide-react"
import { getTranslations } from "next-intl/server"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"

/**
 * Closing band. Full-bleed and warm so the page ends on an invitation rather
 * than on the last team card. The karst silhouettes are drawn rather than
 * photographed: at this size a photo would be mush, and the outline reads as
 * Ha Long at a glance.
 */
export async function AboutCtaBand() {
  const [t, nt] = await Promise.all([getTranslations("about"), getTranslations("nav")])

  return (
    <section className="relative overflow-hidden bg-primary/8">
      <KarstSilhouette className="absolute bottom-0 left-0 hidden h-20 w-64 text-primary/15 lg:block" />
      <JunkBoatSilhouette className="absolute right-6 bottom-0 hidden h-20 w-48 text-primary/15 lg:block" />

      <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 py-10 text-center sm:px-6 lg:flex-row lg:justify-center lg:gap-10 lg:px-8 lg:text-left">
        <Send
          aria-hidden="true"
          className="hidden size-9 shrink-0 text-primary lg:block"
          strokeWidth={1.5}
        />

        <div>
          <p className="text-sm font-semibold tracking-[0.14em] text-primary uppercase">
            {t("ctaBandEyebrow")}
          </p>
          <p className="mt-1.5 text-xl leading-snug font-medium text-foreground sm:text-2xl">
            {t("ctaBandTitle")}
          </p>
        </div>

        <Button asChild size="lg" className="shrink-0">
          <Link href="/contact">
            {nt("planMyTrip")}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  )
}

function KarstSilhouette({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 80"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
      preserveAspectRatio="xMinYMax meet"
    >
      <path d="M0 80 L34 26 L58 52 L82 14 L112 80 Z" />
      <path d="M96 80 L128 34 L150 58 L172 22 L206 80 Z" />
      <path d="M188 80 L216 44 L236 62 L252 40 L260 80 Z" />
    </svg>
  )
}

function JunkBoatSilhouette({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 80"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
      preserveAspectRatio="xMaxYMax meet"
    >
      {/* Hull */}
      <path d="M52 66 L164 66 L150 78 L66 78 Z" />
      {/* Battened sails */}
      <path d="M96 62 L96 12 L70 62 Z" />
      <path d="M104 62 L104 4 L138 62 Z" />
      <path d="M146 62 L146 28 L166 62 Z" />
    </svg>
  )
}
