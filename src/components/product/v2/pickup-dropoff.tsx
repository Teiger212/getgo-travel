import { Bus } from "lucide-react"

type PickupDropoffProps = {
  heading: string
  /** Plain CMS text; line breaks are preserved. Renders nothing when blank. */
  text?: string | null
}

/** Pickup and drop-off note that sits above the itinerary in the Details tab. */
export function PickupDropoff({ heading, text }: PickupDropoffProps) {
  if (!text?.trim()) return null

  return (
    <div className="mb-5 flex gap-3 rounded-[14px] border px-4 py-4 sm:px-[22px]">
      <Bus className="mt-0.5 size-5 shrink-0 text-primary-strong" aria-hidden="true" />
      <div className="min-w-0">
        <h2 className="text-[15px] font-bold text-foreground">{heading}</h2>
        <p className="mt-1.5 text-[14.5px] leading-[1.75] whitespace-pre-line text-muted-foreground">
          {text}
        </p>
      </div>
    </div>
  )
}
