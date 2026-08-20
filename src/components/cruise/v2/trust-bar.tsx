import { BadgeCheck, Clock, ShieldCheck } from "lucide-react"

type TrustBarProps = {
  vettedLabel: string
  noPrepaymentLabel: string
  responseLabel: string
}

/**
 * Quiet, factual proof row — the register DESIGN.md asks for. No licence
 * numbers or payment logos until we actually have them to show.
 */
export function TrustBar({ vettedLabel, noPrepaymentLabel, responseLabel }: TrustBarProps) {
  const items = [
    { icon: BadgeCheck, label: vettedLabel },
    { icon: ShieldCheck, label: noPrepaymentLabel },
    { icon: Clock, label: responseLabel },
  ]

  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 rounded-xl border bg-card px-5 py-4">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <span key={item.label} className="flex items-center gap-2 text-xs text-muted-foreground">
            <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
            {item.label}
          </span>
        )
      })}
    </div>
  )
}
