"use client"

import { Heart } from "lucide-react"
import dynamic from "next/dynamic"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { useShortlist } from "@/hooks/use-shortlist"
import { cn } from "@/lib/utils"

/** Split out of the header bundle — nothing to render until the badge is tapped. */
const ShortlistDrawer = dynamic(
  () => import("./shortlist-drawer").then((mod) => mod.ShortlistDrawer),
  { ssr: false },
)

interface ShortlistBadgeProps {
  className?: string
}

export function ShortlistBadge({ className }: ShortlistBadgeProps) {
  const t = useTranslations("shortlist.badge")
  const { count, hydrated } = useShortlist()
  const [open, setOpen] = useState(false)
  const [opened, setOpened] = useState(false)

  useEffect(() => {
    if (open) setOpened(true)
  }, [open])

  // Bump the badge whenever count changes after hydration. Keying on
  // `bumpKey` remounts the badge span so the one-shot animation re-plays.
  const prevCount = useRef(count)
  const [bumpKey, setBumpKey] = useState(0)
  useEffect(() => {
    if (!hydrated) return
    if (prevCount.current !== count) {
      prevCount.current = count
      setBumpKey((k) => k + 1)
    }
  }, [count, hydrated])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("aria", { count })}
        className={cn(
          "relative inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full",
          "transition-colors duration-200 ease-out hover:bg-secondary hover:text-primary",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          hydrated && count > 0 ? "text-primary" : "text-foreground",
          className,
        )}
      >
        <Heart
          className="size-6 transition-transform duration-200"
          fill={hydrated && count > 0 ? "currentColor" : "none"}
          strokeWidth={2}
        />
        {hydrated && count > 0 && (
          <span
            key={bumpKey}
            aria-hidden="true"
            className={cn(
              "absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-white tabular-nums",
              "ring-2 ring-background",
              bumpKey === 0
                ? "motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-50 motion-safe:duration-200"
                : "motion-safe:animate-shortlist-badge-bump",
            )}
          >
            {count}
          </span>
        )}
      </button>
      {opened && <ShortlistDrawer open={open} onOpenChange={setOpen} />}
    </>
  )
}
