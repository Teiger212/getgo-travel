"use client"

import { Search as SearchIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useSearch } from "@/components/search/search-provider"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** Header magnifier. Opens the shell's one palette (see `SearchProvider`). */
export function SearchTrigger({ className }: { className?: string }) {
  const t = useTranslations("search")
  const { openSearch } = useSearch()

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn("size-11 text-foreground", className)}
      onClick={openSearch}
      aria-label={t("openLabel")}
    >
      <SearchIcon className="size-5" />
    </Button>
  )
}
