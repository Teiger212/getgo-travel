"use client"

import { useCallback, useEffect, useState } from "react"

const STORAGE_KEY = "getgo-recent-searches"
const MAX_RECENT = 5

function read(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((v): v is string => typeof v === "string").slice(0, MAX_RECENT)
  } catch {
    // Private mode, blocked site data, or corrupted value — recents are a
    // convenience, never a dependency.
    return []
  }
}

/** The traveler's last few queries, kept on their device only. */
export function useRecentSearches() {
  const [recent, setRecent] = useState<string[]>([])

  useEffect(() => {
    setRecent(read())
  }, [])

  const remember = useCallback((query: string) => {
    const trimmed = query.trim()
    if (trimmed.length < 2) return

    setRecent((current) => {
      const next = [trimmed, ...current.filter((q) => q.toLowerCase() !== trimmed.toLowerCase())]
      const capped = next.slice(0, MAX_RECENT)
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(capped))
      } catch {
        // Nothing to do — the list still works for this session.
      }
      return capped
    })
  }, [])

  const clear = useCallback(() => {
    setRecent([])
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore.
    }
  }, [])

  return { recent, remember, clear }
}
