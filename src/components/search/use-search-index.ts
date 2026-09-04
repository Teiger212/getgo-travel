"use client"

import { useLocale } from "next-intl"
import { useCallback, useEffect, useRef, useState } from "react"
import type { SearchDoc } from "@/lib/search"

/**
 * One in-flight promise per locale, kept at module scope so opening the palette
 * a second time — or on a second page — reuses the corpus already downloaded.
 */
const cache = new Map<string, Promise<SearchDoc[]>>()

function loadIndex(locale: string): Promise<SearchDoc[]> {
  const existing = cache.get(locale)
  if (existing) return existing

  const request = fetch(`/api/search-index/${locale}`)
    .then((response) => {
      if (!response.ok) throw new Error(`Search index request failed: ${response.status}`)
      return response.json() as Promise<{ docs: SearchDoc[] }>
    })
    .then((body) => body.docs ?? [])
    .catch((error) => {
      // Drop the rejected promise so the next open retries instead of
      // permanently serving an empty index.
      cache.delete(locale)
      throw error
    })

  cache.set(locale, request)
  return request
}

export type SearchIndexStatus = "idle" | "loading" | "ready" | "error"

/**
 * Fetches the search corpus once and holds it. `enabled` gates the request so
 * nothing is downloaded until the traveler actually opens the palette.
 */
export function useSearchIndex(enabled: boolean) {
  const locale = useLocale()
  const [docs, setDocs] = useState<SearchDoc[]>([])
  const [status, setStatus] = useState<SearchIndexStatus>("idle")
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const load = useCallback(() => {
    setStatus((current) => (current === "ready" ? current : "loading"))
    loadIndex(locale)
      .then((loaded) => {
        if (!mounted.current) return
        setDocs(loaded)
        setStatus("ready")
      })
      .catch(() => {
        if (!mounted.current) return
        setStatus("error")
      })
  }, [locale])

  useEffect(() => {
    if (!enabled) return
    load()
  }, [enabled, load])

  return { docs, status, retry: load }
}
