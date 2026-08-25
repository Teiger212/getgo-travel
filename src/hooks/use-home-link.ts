"use client"

import { useCallback } from "react"
import { usePathname, useRouter } from "@/i18n/navigation"

/**
 * Clicking "Home" while already on the home page is a no-op for the router, so
 * travelers who tap the logo mid-page stay stranded where they were. This sends
 * them back to the top and refreshes the server payload so the page reads like
 * a fresh visit.
 */
export function useHomeLink() {
  const pathname = usePathname()
  const router = useRouter()

  return useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (pathname !== "/") return
      // Let modified clicks (new tab/window) behave natively.
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return

      event.preventDefault()

      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" })
      router.refresh()
    },
    [pathname, router],
  )
}
