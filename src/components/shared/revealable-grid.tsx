"use client"

import type { ReactNode } from "react"
import { useEffect, useRef, useState } from "react"
import { TOURS_PAGE_SIZE } from "@/lib/constants"
import { StaggerGrid } from "./stagger-grid"

interface RevealableGridProps {
  cards: ReactNode[]
  pageSize?: number
  className?: string
  /**
   * How far ahead of the sentinel to start revealing the next page.
   * Large by default so the next batch is already mounted before the
   * traveler reaches the end of the current one — no visible pause.
   */
  rootMargin?: string
}

export function RevealableGrid({
  cards,
  pageSize = TOURS_PAGE_SIZE,
  className,
  rootMargin = "800px 0px",
}: RevealableGridProps) {
  const [visible, setVisible] = useState(pageSize)
  const sentinelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (visible >= cards.length) return
    const el = sentinelRef.current
    if (!el) return
    let root: Element | null = null
    let parent = el.parentElement
    while (parent) {
      const { overflowY } = window.getComputedStyle(parent)
      if (overflowY === "auto" || overflowY === "scroll") {
        root = parent
        break
      }
      parent = parent.parentElement
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible((v) => Math.min(v + pageSize, cards.length))
      },
      { threshold: 0, root, rootMargin },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [visible, cards.length, pageSize, rootMargin])

  // Reset when the underlying result set changes (filter / sort change).
  useEffect(() => {
    setVisible(pageSize)
  }, [pageSize])

  return (
    <StaggerGrid className={className}>
      {cards.slice(0, visible)}
      {visible < cards.length && (
        <div ref={sentinelRef} className="col-span-full py-10" aria-hidden />
      )}
    </StaggerGrid>
  )
}
