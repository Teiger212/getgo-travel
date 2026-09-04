"use client"

import { Search as SearchIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { SearchPalette } from "@/components/search/search-palette"
import { Button } from "@/components/ui/button"

/**
 * Two ways in — the nav button and ⌘K / Ctrl+K — sharing one palette instance.
 * The shortcut is ignored while the traveler is typing in another field.
 */
export function SearchTrigger() {
  const t = useTranslations("search")
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return

      const target = event.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable) return

      event.preventDefault()
      setOpen((current) => !current)
    }

    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="size-11 text-foreground"
        onClick={() => setOpen(true)}
        aria-label={t("openLabel")}
      >
        <SearchIcon className="size-5" />
      </Button>
      <SearchPalette open={open} onOpenChange={setOpen} />
    </>
  )
}
