"use client"

import { useTranslations } from "next-intl"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { usePathname, useRouter } from "@/i18n/navigation"
import { SEARCH_SORTS, type SearchSort } from "@/lib/search-params"

interface SearchSortSelectProps {
  value: SearchSort
  query: string
  type?: string
}

/**
 * Sort lives in the URL, not in component state — so a sorted result page can
 * be shared, bookmarked, and reached again with the Back button.
 */
export function SearchSortSelect({ value, query, type }: SearchSortSelectProps) {
  const t = useTranslations("search")
  const router = useRouter()
  const pathname = usePathname()

  const onChange = (next: string) => {
    const params = new URLSearchParams()
    if (query) params.set("q", query)
    if (type) params.set("type", type)
    if (next !== "relevance") params.set("sort", next)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-10 w-56 rounded-full" aria-label={t("sortLabel")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {SEARCH_SORTS.map((sort) => (
          <SelectItem key={sort} value={sort}>
            {t(`sort_${sort}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
