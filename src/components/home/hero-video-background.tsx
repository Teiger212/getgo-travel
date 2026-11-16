"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Renditions of `assets/video/hero-master.mov` (3812x2160 HEVC), re-encoded to
 * H.264 at visually-transparent quality — see the ffmpeg block in the component
 * doc. Each step down is roughly half the bytes, which is what phones on
 * cellular are actually paying for.
 */
const SOURCE_1440 = "/videos/hero-1440.mp4"
const SOURCE_1080 = "/videos/hero-1080.mp4"
const SOURCE_720 = "/videos/hero-720.mp4"

/*
 * First frame of the loop (`/images/hero-poster.webp`), painted while the video
 * is still arriving. It is the wrapper's background, set under `lg:` only,
 * rather than the video's `poster` attribute: browsers fetch a poster even
 * when the video is display:none, and phones never show the hero.
 */

/**
 * Device pixels of hero width at which each rendition stops resolving. The hero
 * is full-bleed, so the painted width *is* the viewport width — below 1100
 * device pixels the 720 rendition already outresolves the panel, and past 1900
 * the 1080 one is being upscaled by the browser.
 */
const SMALL_HERO_PX = 1100
const LARGE_HERO_PX = 1900

/**
 * DPR is capped before it multiplies: past 2x the hero sits behind a scrim and
 * nobody can see the difference, but the bytes are real.
 */
const MAX_DPR = 2

/** How long the video waits for the main thread to go idle before loading. */
const IDLE_TIMEOUT = 1500

interface NetworkInfo {
  saveData?: boolean
  effectiveType?: string
}

function readNetwork(): NetworkInfo {
  return (navigator as Navigator & { connection?: NetworkInfo }).connection ?? {}
}

/** Below Tailwind `lg` the home page has no hero at all (see `HeroSection`). */
const HERO_MIN_WIDTH_QUERY = "(min-width: 1024px)"

/**
 * A background loop is the first thing worth dropping when bytes are scarce:
 * the poster alone still carries the hero. Phones never show the hero, so
 * they never load the video — hiding it with CSS would not stop the download.
 */
function shouldSkipVideo(): boolean {
  if (!window.matchMedia(HERO_MIN_WIDTH_QUERY).matches) return true
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true
  const { saveData, effectiveType } = readNetwork()
  if (saveData) return true
  return effectiveType === "2g" || effectiveType === "slow-2g"
}

/**
 * The rendition to pull, chosen by how many device pixels of hero the panel is
 * actually painting — CSS width alone would starve a 2x laptop and overfeed a
 * 1x ultrawide, and DPR alone knows nothing about the crop. A phone crops so
 * hard that the extra lines are thrown away, so it lands on 720 either way.
 */
function pickSource(): string {
  const { effectiveType } = readNetwork()
  if (effectiveType === "3g") return SOURCE_720

  const heroPx = window.innerWidth * Math.min(window.devicePixelRatio || 1, MAX_DPR)
  if (heroPx < SMALL_HERO_PX) return SOURCE_720
  if (heroPx >= LARGE_HERO_PX) return SOURCE_1440
  return SOURCE_1080
}

/**
 * Full-bleed hero video. Self-hosted rather than a YouTube embed: the embed
 * paints its own chrome over the hero — the centred play overlay before
 * playback, and a "bezel" play/pause glyph on every command the postMessage
 * bridge accepts — none of which `controls=0` removes. It also cost a
 * third-party iframe, a player bundle, and a hand-rolled seek-to-zero loop that
 * still flashed YouTube's ENDED frame. A `<video>` element has none of that:
 * `loop` is seamless, there is no chrome to clip away with an oversized frame,
 * and `object-fit: cover` fits every viewport with no geometry maths at all.
 *
 * Loading: the poster paints immediately and the video itself is only attached
 * once the main thread goes idle, so it never competes with the hero's own text
 * and fonts — the reason these renditions can afford to be large. Travelers on
 * `prefers-reduced-motion`, Save-Data, or a 2g connection keep the poster and
 * download no video at all.
 *
 * Re-encode the renditions from the master with:
 *   ffmpeg -i assets/video/hero-master.mov -an -vf scale=-2:1440:flags=lanczos \
 *     -c:v libx264 -profile:v high -crf 21 -maxrate 9000k -bufsize 18000k \
 *     -preset slow -pix_fmt yuv420p -g 60 -movflags +faststart \
 *     public/videos/hero-1440.mp4
 * (`-vf scale=-2:1080 -crf 21 -maxrate 6000k -bufsize 12000k` and
 * `-vf scale=-2:720 -crf 22 -maxrate 3000k -bufsize 6000k` for the smaller
 * two). `-an` matters: a hero loop is muted, so the audio track is dead weight.
 */
export function HeroVideoBackground() {
  const [source, setSource] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    if (shouldSkipVideo()) return

    const start = () => setSource(pickSource())

    // Let the hero's own text, fonts and CSS finish before the video starts
    // pulling; the timeout keeps a busy main thread from deferring it forever.
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(start, { timeout: IDLE_TIMEOUT })
      return () => window.cancelIdleCallback(id)
    }
    const id = window.setTimeout(start, 300)
    return () => window.clearTimeout(id)
  }, [])

  // Stop decoding video nobody can see. A hero scrolled past, or a backgrounded
  // tab, keeps streaming otherwise — the single biggest ongoing cost here.
  useEffect(() => {
    const video = videoRef.current
    if (!source || !video) return

    let onScreen = true

    const sync = () => {
      if (onScreen && !document.hidden) {
        // Autoplay can still be refused (iOS Low Power Mode); the poster stays.
        video.play().catch(() => undefined)
      } else {
        video.pause()
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting
        sync()
      },
      { threshold: 0 },
    )
    observer.observe(video)
    document.addEventListener("visibilitychange", sync)

    return () => {
      observer.disconnect()
      document.removeEventListener("visibilitychange", sync)
    }
  }, [source])

  return (
    <div
      className="pointer-events-none absolute inset-0 hidden overflow-hidden bg-cover bg-center lg:block lg:bg-[url(/images/hero-poster.webp)]"
      aria-hidden="true"
      data-testid="hero-video-background"
    >
      <video
        ref={videoRef}
        src={source ?? undefined}
        autoPlay
        muted
        loop
        playsInline
        // The poster is the hero's first paint, so it must not wait on idle
        // like the video does; the video itself has no src until then.
        preload="none"
        tabIndex={-1}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  )
}
