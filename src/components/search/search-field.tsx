"use client"

import { Search as SearchIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useSearch } from "@/components/search/search-provider"
import { cn } from "@/lib/utils"

/**
 * Full-width field for phones. It looks like an input but is a button: the
 * typing happens in the search palette it opens, with the cursor already in
 * the palette's own input.
 */
export function SearchField({ className }: { className?: string }) {
  const t = useTranslations("search")
  const { openSearch } = useSearch()

  return (
    <button
      type="button"
      onClick={openSearch}
      aria-haspopup="dialog"
      data-testid="search-field"
      className={cn(
        "flex h-11 w-full cursor-text items-center gap-3 rounded-full border border-border/80 bg-card px-4 text-left shadow-xs",
        "transition-colors duration-150 ease-out [-webkit-tap-highlight-color:transparent] active:bg-secondary",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <SearchIcon className="size-5 shrink-0 text-secondary-foreground" aria-hidden="true" />
      <span className="truncate text-[15px] text-muted-foreground">{t("fieldPlaceholder")}</span>
    </button>
  )
}
