"use client"

import type { ReactNode } from "react"
import { usePathname } from "@/i18n/navigation"
import { showsHeaderSearch } from "@/lib/mobile-shell"

/**
 * Pushes page content below the fixed header. The header is the nav row
 * (64px) plus the contact strip (36px, sm and up); below `lg` most pages add
 * the search row (56px) too, so the offset follows the same route rule.
 */
export function HeaderOffset({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const offset = showsHeaderSearch(pathname) ? "pt-30 sm:pt-39 lg:pt-25" : "pt-16 sm:pt-25"
  return <div className={offset}>{children}</div>
}
