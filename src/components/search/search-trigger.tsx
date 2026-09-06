"use client"

import { Search as SearchIcon } from "lucide-react"
import dynamic from "next/dynamic"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"

/**
 * The palette pulls in cmdk and the Radix dialog, and the header is on every
 * route — so it is a separate chunk fetched the first time the traveler opens
 * search, not part of the bundle every page blocks on. `ssr: false` because a
 * closed dialog renders nothing anyway.
 */
const SearchPalette = dynamic(
  () => import("@/components/search/search-palette").then((mod) => mod.SearchPalette),
  { ssr: false },
)

/**
 * Two ways in — the nav button and ⌘K / Ctrl+K — sharing one palette instance.
 * The shortcut is ignored while the traveler is typing in another field.
 */
export function SearchTrigger() {
  const t = useTranslations("search")
  const [open, setOpen] = useState(false)
  const [opened, setOpened] = useState(false)

  useEffect(() => {
    if (open) setOpened(true)
  }, [open])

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
      {/* Mounted on first open so the chunk is never requested otherwise;
          kept mounted afterwards so reopening is instant. */}
      {opened && <SearchPalette open={open} onOpenChange={setOpen} />}
    </>
  )
}
