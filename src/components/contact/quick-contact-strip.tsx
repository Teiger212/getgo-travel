import type { LucideIcon } from "lucide-react"
import { Clock, Globe2, Mail, Phone } from "lucide-react"

interface QuickContactStripProps {
  timezoneLabel: string
  timezoneValue: string
  hoursLabel: string
  hoursValue: string
  hotlineLabel: string
  phone: string
  emailLabel: string
  email: string
}

function Card({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: LucideIcon
  label: string
  value: string
  href?: string
}) {
  const body = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[11px] bg-primary/10 text-primary-strong">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
          {label}
        </span>
        {/* Wraps rather than truncates: the operating-hours string comes from
            Sanity and an ellipsis mid-time ("8:00 AM – 1…") is worse than a
            second line. `break-words` keeps a long email inside the card. */}
        <span className="mt-0.5 block break-words text-[13px] font-semibold leading-snug text-foreground">
          {value}
        </span>
      </span>
    </>
  )

  const className =
    "flex min-h-[72px] items-center gap-3 rounded-[14px] border border-border/60 bg-card px-4 py-3"

  // Hotline and email are cards rather than body text: real `tel:` / `mailto:`
  // escape hatches for travelers who will never fill in a form.
  if (href) {
    return (
      <a
        href={href}
        className={`${className} transition-shadow hover:shadow-md motion-reduce:transition-none`}
      >
        {body}
      </a>
    )
  }

  return <div className={className}>{body}</div>
}

export function QuickContactStrip({
  timezoneLabel,
  timezoneValue,
  hoursLabel,
  hoursValue,
  hotlineLabel,
  phone,
  emailLabel,
  email,
}: QuickContactStripProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Card icon={Globe2} label={timezoneLabel} value={timezoneValue} />
      <Card icon={Clock} label={hoursLabel} value={hoursValue} />
      <Card
        icon={Phone}
        label={hotlineLabel}
        value={phone}
        href={`tel:${phone.replace(/[^\d+]/g, "")}`}
      />
      <Card icon={Mail} label={emailLabel} value={email} href={`mailto:${email}`} />
    </div>
  )
}
