"use client"

import dynamic from "next/dynamic"
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react"

/**
 * The palette pulls in cmdk and the Radix dialog, and the shell is on every
 * route — so it is a separate chunk fetched the first time the traveler opens
 * search, not part of the bundle every page blocks on. `ssr: false` because a
 * closed dialog renders nothing anyway.
 */
const SearchPalette = dynamic(
  () => import("@/components/search/search-palette").then((mod) => mod.SearchPalette),
  { ssr: false },
)

interface SearchContextValue {
  openSearch: () => void
}

const SearchContext = createContext<SearchContextValue | null>(null)

export function useSearch(): SearchContextValue {
  const context = useContext(SearchContext)
  if (!context) throw new Error("useSearch must be used inside <SearchProvider>")
  return context
}

/**
 * iOS only raises the keyboard for a focus() made inside the tap itself, and
 * the palette's input mounts later — after its chunk loads and the dialog
 * renders. Focusing an invisible stand-in during the tap brings the keyboard
 * up; the palette's autofocused input then takes focus over and the keyboard
 * stays. The stand-in is dropped as soon as focus moves on.
 */
function raiseTouchKeyboard() {
  if (!window.matchMedia("(pointer: coarse)").matches) return

  const proxy = document.createElement("input")
  proxy.setAttribute("aria-hidden", "true")
  proxy.tabIndex = -1
  // 16px keeps iOS from zooming the page on focus.
  proxy.style.cssText =
    "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;pointer-events:none;"
  document.body.appendChild(proxy)
  proxy.focus({ preventScroll: true })

  const cleanup = () => {
    document.removeEventListener("focusin", onFocusIn)
    window.clearTimeout(timeout)
    proxy.remove()
  }
  const onFocusIn = (event: FocusEvent) => {
    if (event.target !== proxy) cleanup()
  }
  document.addEventListener("focusin", onFocusIn)
  const timeout = window.setTimeout(cleanup, 5000)
}

/**
 * One palette instance for the whole site shell. Every way in — the header
 * icon (`lg` and up), the phone search field, and ⌘K / Ctrl+K — opens this
 * same instance. The shortcut is ignored while the traveler is typing in
 * another field.
 */
export function SearchProvider({ children }: { children: ReactNode }) {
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

  const openSearch = useCallback(() => {
    raiseTouchKeyboard()
    setOpen(true)
  }, [])

  return (
    <SearchContext.Provider value={{ openSearch }}>
      {children}
      {/* Mounted on first open so the chunk is never requested otherwise;
          kept mounted afterwards so reopening is instant. */}
      {opened && <SearchPalette open={open} onOpenChange={setOpen} />}
    </SearchContext.Provider>
  )
}
