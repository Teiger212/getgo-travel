import { Fragment } from "react"
import { highlightRanges } from "@/lib/search"

interface HighlightedTextProps {
  text: string
  query: string
}

/**
 * Renders `text` with the parts matching `query` wrapped in <mark>. Ranges come
 * from the diacritic-folded copy, so typing "ha long" highlights "Hạ Long".
 */
export function HighlightedText({ text, query }: HighlightedTextProps) {
  const ranges = highlightRanges(text, query)
  if (ranges.length === 0) return <>{text}</>

  const parts: React.ReactNode[] = []
  let cursor = 0

  // Ranges are sorted and non-overlapping, so `start` uniquely identifies
  // each part — no need for the array index as a key.
  for (const [start, end] of ranges) {
    if (start > cursor) {
      parts.push(<Fragment key={`gap-${start}`}>{text.slice(cursor, start)}</Fragment>)
    }
    parts.push(
      <mark key={`hit-${start}`} className="rounded-[3px] bg-warm-sand px-px text-inherit">
        {text.slice(start, end)}
      </mark>,
    )
    cursor = end
  }

  if (cursor < text.length) parts.push(<Fragment key="tail">{text.slice(cursor)}</Fragment>)
  return <>{parts}</>
}
