"use client"

import { useTranslations } from "next-intl"
import { formatDuration } from "@/lib/format-duration"
import type { SearchDoc } from "@/lib/search"

/**
 * The dense second line of a result row — "2 Days / 1 Night · Ha Long Bay".
 * Kept compact on purpose: a palette is scanned, not read.
 */
export function SearchResultMeta({ doc }: { doc: SearchDoc }) {
  const td = useTranslations("durationFormat")
  const te = useTranslations("explore")

  const parts: string[] = []

  const duration = formatDuration(doc.durationDays, doc.durationNights, td)
  if (duration) parts.push(duration)

  if (doc.area) {
    parts.push(doc.area)
  } else if (doc.regions?.length) {
    for (const region of doc.regions.slice(0, 2)) {
      const key = `region_${region}`
      if (te.has(key)) parts.push(te(key))
    }
  }

  if (parts.length === 0) return null
  return <span className="truncate text-xs text-muted-foreground">{parts.join(" · ")}</span>
}
