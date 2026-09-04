"use client"

import { useEffect, useState } from "react"

const YOUTUBE_ID = "lGUHjI_aAI8"

const EMBED_SRC =
  `https://www.youtube-nocookie.com/embed/${YOUTUBE_ID}` +
  `?autoplay=1&mute=1&loop=1&playlist=${YOUTUBE_ID}` +
  "&controls=0&rel=0&modestbranding=1&playsinline=1&disablekb=1&iv_load_policy=3&fs=0"

/**
 * Decorative YouTube background. Mounted client-side only, after the poster
 * image has already painted, so the iframe never competes with the hero LCP.
 *
 * Travelers who set `prefers-reduced-motion` keep the still poster — the iframe
 * is never inserted, so no video is downloaded at all.
 *
 * Sizing: YouTube embeds keep a 16:9 box, so `object-cover` is unavailable.
 * The 177.78vh / 56.25vw pair (16/9 and 9/16) sizes the frame off whichever
 * axis overflows and centers it, which is the cover behaviour by hand.
 */
export function HeroVideoBackground() {
  const [enabled, setEnabled] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    if (reduceMotion.matches) return

    const timer = window.setTimeout(() => setEnabled(true), 0)
    return () => window.clearTimeout(timer)
  }, [])

  if (!enabled) return null

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
      data-testid="hero-video-background"
    >
      <iframe
        title="Vietnam travel background video"
        src={EMBED_SRC}
        tabIndex={-1}
        allow="autoplay; encrypted-media"
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={() => setLoaded(true)}
        className={`absolute top-1/2 left-1/2 h-[56.25vw] min-h-full w-[177.78vh] min-w-full -translate-x-1/2 -translate-y-1/2 border-0 transition-opacity duration-700 ease-out ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  )
}
