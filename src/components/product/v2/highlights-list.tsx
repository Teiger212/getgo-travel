import { Check } from "lucide-react"

/**
 * Blank CMS rows are dropped — they render empty bullets and collide as keys.
 */
export function cleanHighlights(highlights: Array<string | null> | null | undefined): string[] {
  return (highlights ?? []).filter((highlight): highlight is string => Boolean(highlight?.trim()))
}

/**
 * The "What makes this …" list in a detail page's Overview: every highlight
 * the product has. Renders nothing, heading included, when there are none.
 */
export function HighlightsList({ heading, highlights }: { heading: string; highlights: string[] }) {
  if (highlights.length === 0) return null

  return (
    <>
      <h2 className="mt-8 font-serif text-2xl font-semibold tracking-tight text-foreground">
        {heading}
      </h2>
      <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {highlights.map((highlight) => (
          <li
            key={highlight}
            className="flex items-start gap-2.5 text-[14.5px] leading-relaxed text-muted-foreground"
          >
            <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{highlight}</span>
          </li>
        ))}
      </ul>
    </>
  )
}
