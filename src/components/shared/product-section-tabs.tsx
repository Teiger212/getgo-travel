"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

export type ProductSectionTab = {
  /** Matches the `id` of the rendered section element. */
  id: string
  label: string
}

/**
 * Offset the sticky header plus the tab bar itself, so a section's heading
 * lands just under the bar instead of behind it. The header is the 64px nav
 * row at `lg` and up; below `lg` it also carries the 56px search row.
 */
const HEADER_OFFSET = 64
const PHONE_HEADER_OFFSET = 120
const TAB_BAR_HEIGHT = 52

function headerOffset(): number {
  return window.matchMedia("(min-width: 1024px)").matches ? HEADER_OFFSET : PHONE_HEADER_OFFSET
}

interface ProductSectionTabsProps {
  tabs: ProductSectionTab[]
  className?: string
  /** Applied to the scroller itself — lets a full-bleed bar re-center its items. */
  innerClassName?: string
  /** Accessible name for the tab list. */
  label: string
}

export function ProductSectionTabs({
  tabs,
  className,
  innerClassName,
  label,
}: ProductSectionTabsProps) {
  const [activeId, setActiveId] = useState(tabs[0]?.id ?? "")
  // The array identity changes every render; the id list is what the scroll
  // listener actually depends on.
  const ids = tabs.map((tab) => tab.id).join(",")
  const listRef = useRef<HTMLElement>(null)
  // Suppress scroll-spy while a click-triggered smooth scroll is in flight,
  // otherwise the intermediate sections steal the active state.
  const lockedUntil = useRef(0)

  useEffect(() => {
    const sectionIds = ids.split(",").filter(Boolean)
    if (sectionIds.length === 0) return

    const onScroll = () => {
      if (Date.now() < lockedUntil.current) return

      const line = headerOffset() + TAB_BAR_HEIGHT + 8
      let current = sectionIds[0]

      for (const id of sectionIds) {
        const el = document.getElementById(id)
        if (!el) continue
        if (el.getBoundingClientRect().top <= line) current = id
      }

      // At the very bottom of the page the last section may never cross the
      // line (short sections), so pin it explicitly.
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 2) {
        const last = sectionIds.at(-1)
        if (last && document.getElementById(last)) current = last
      }

      setActiveId(current)
    }

    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [ids])

  // Keep the active tab visible in the mobile horizontal scroller.
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-tab-id="${activeId}"]`)
    el?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [activeId])

  const goTo = useCallback((id: string) => {
    const el = document.getElementById(id)
    if (!el) return

    const top = el.getBoundingClientRect().top + window.scrollY - headerOffset() - TAB_BAR_HEIGHT
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    lockedUntil.current = Date.now() + (reduced ? 0 : 700)
    setActiveId(id)
    window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" })
    // Move keyboard focus without a second scroll jump.
    el.setAttribute("tabindex", "-1")
    el.focus({ preventScroll: true })
  }, [])

  if (tabs.length < 2) return null

  return (
    <div
      className={cn(
        "sticky top-30 z-30 rounded-md bg-card text-card-foreground shadow-sm lg:top-16",
        className,
      )}
    >
      <nav
        ref={listRef}
        aria-label={label}
        className={cn(
          "flex gap-1 overflow-x-auto px-3 sm:px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          innerClassName,
        )}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeId
          return (
            <button
              key={tab.id}
              type="button"
              data-tab-id={tab.id}
              aria-current={isActive ? "true" : undefined}
              onClick={() => goTo(tab.id)}
              className={cn(
                "relative shrink-0 border-b-2 px-3 py-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-200 ease-out motion-reduce:transition-none",
                "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none",
                isActive
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
