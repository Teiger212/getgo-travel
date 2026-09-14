import hanoiImage from "@public/images/cta-hanoi-sunset.jpg"
import { ArrowRight, Check, Clock, MapPin } from "lucide-react"
import Image from "next/image"
import { Link } from "@/i18n/navigation"

interface TrustRailProps {
  teamEyebrow: string
  teamTitle: string
  teamBody: string
  teamImageAlt: string
  handledTitle: string
  handledItems: string[]
  whyEyebrow: string
  whyTitle: string
  whyBody: string
  whyCta: string
  officeTitle: string
  officeCityLabel: string
  officeAddress: string
  hoursLabel: string
  hoursValue: string
}

/**
 * Objection handling, in the order a traveler raises it: who am I talking to →
 * what do I actually get → why you rather than the other site → are you real.
 * Sticky on `lg`, so the proof stays on screen for the whole form fill.
 */
export function TrustRail({
  teamEyebrow,
  teamTitle,
  teamBody,
  teamImageAlt,
  handledTitle,
  handledItems,
  whyEyebrow,
  whyTitle,
  whyBody,
  whyCta,
  officeTitle,
  officeCityLabel,
  officeAddress,
  hoursLabel,
  hoursValue,
}: TrustRailProps) {
  return (
    <aside className="grid gap-4 lg:sticky lg:top-5 lg:self-start">
      <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">
        <div className="relative aspect-[4/3]">
          <Image
            src={hanoiImage}
            alt={teamImageAlt}
            fill
            sizes="(max-width: 1023px) 100vw, 360px"
            placeholder="blur"
            className="object-cover"
          />
        </div>
        <div className="px-5 py-4">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
            {teamEyebrow}
          </p>
          <h3 className="mt-1 text-[17px] font-semibold text-foreground">{teamTitle}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{teamBody}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card px-5 py-4">
        <h3 className="text-[17px] font-semibold text-foreground">{handledTitle}</h3>
        <ul className="mt-3 space-y-2.5">
          {handledItems.map((item) => (
            <li key={item} className="flex items-start gap-2.5 text-sm text-muted-foreground">
              <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              {item}
            </li>
          ))}
        </ul>
      </div>

      {/* Flat warm surface, not the source's gradient card — DESIGN.md bans
          gratuitous gradients, and the anti-slop list calls them out by name. */}
      <div className="rounded-2xl bg-warm-sand px-5 py-5">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-foreground/60">
          {whyEyebrow}
        </p>
        <h3 className="mt-1 font-serif text-xl font-semibold text-foreground">{whyTitle}</h3>
        <p className="mt-2 text-sm leading-relaxed text-foreground/75">{whyBody}</p>
        <Link
          href="/about"
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-card px-4 text-sm font-semibold text-foreground transition-shadow hover:shadow-md motion-reduce:transition-none"
        >
          {whyCta}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card px-5 py-4">
        <h3 className="flex items-center gap-2 text-[17px] font-semibold text-foreground">
          <MapPin className="size-4 text-primary" aria-hidden />
          {officeTitle}
        </h3>
        <div className="mt-3">
          <p className="text-sm font-semibold text-foreground">{officeCityLabel}</p>
          <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{officeAddress}</p>
        </div>
        <div className="mt-3 flex items-start gap-2 border-t border-border/50 pt-3">
          <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <div>
            <p className="text-sm font-semibold text-foreground">{hoursLabel}</p>
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{hoursValue}</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
