"use client"

import heroPoster from "@public/images/hero-poster.webp"
import { getImageProps } from "next/image"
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

/** Below Tailwind `lg` the home page has no hero at all (see `HeroSection`). */
const HERO_MIN_WIDTH_QUERY = "(min-width: 1024px)"

/*
 * First frame of the loop, painted while the video is still arriving. Three
 * layers, each covering the one below as it lands:
 *
 *   1. its 8px blur (inlined in the HTML by the static import), so the first
 *      paint is already the photograph, softly out of focus;
 *   2. the poster itself, through next/image (AVIF/WebP at the viewport's
 *      width) and preloaded at high priority from the <head>;
 *   3. the video, faded in once it is actually playing.
 *
 * Phones never show the hero, so the poster is art-directed out for them: a
 * <picture> whose only <source> is desktop-only, over a 1x1 transparent GIF, and
 * a preload with the same media query. Neither the preload nor the <img> fetches
 * a byte below `lg` (an <img> under display:none still downloads its src).
 */
const { props: poster } = getImageProps({
  src: heroPoster,
  alt: "",
  sizes: "100vw",
  quality: 65,
})
const TRANSPARENT_PIXEL =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"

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
  /** Estimated Mbps, rounded and capped at 10 by the spec (Chromium only). */
  downlink?: number
}

/*
 * Average bitrate of each rendition (bytes x 8 / the 20 s loop). A loop that
 * needs more than the connection delivers stalls on its frozen frame every few
 * seconds, which reads worse than a smaller, steady one. The 1440 file needs
 * the full reported 10 Mbps; the others want ~40% headroom.
 */
const MIN_MBPS_1440 = 10
const MIN_MBPS_1080 = 9

function readNetwork(): NetworkInfo {
  return (navigator as Navigator & { connection?: NetworkInfo }).connection ?? {}
}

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
 * Then capped by the connection's estimated speed, so the loop never needs
 * more bandwidth than it gets.
 */
function pickSource(): string {
  const { effectiveType, downlink } = readNetwork()
  if (effectiveType === "3g") return SOURCE_720

  const heroPx = window.innerWidth * Math.min(window.devicePixelRatio || 1, MAX_DPR)
  const bySize =
    heroPx < SMALL_HERO_PX ? SOURCE_720 : heroPx >= LARGE_HERO_PX ? SOURCE_1440 : SOURCE_1080

  // Without an estimate (Safari, Firefox) the panel size decides alone.
  if (downlink === undefined) return bySize
  if (bySize === SOURCE_1440 && downlink >= MIN_MBPS_1440) return SOURCE_1440
  if (bySize !== SOURCE_720 && downlink >= MIN_MBPS_1080) return SOURCE_1080
  return SOURCE_720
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
  const [playing, setPlaying] = useState(false)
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
      className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block"
      aria-hidden="true"
      data-testid="hero-video-background"
    >
      <link
        rel="preload"
        as="image"
        imageSrcSet={poster.srcSet}
        imageSizes="100vw"
        media={HERO_MIN_WIDTH_QUERY}
        fetchPriority="high"
      />
      {/* The 8px blur, scaled past the edges so the blur has no soft border. */}
      <div
        className="absolute inset-0 scale-110 bg-cover bg-center blur-2xl"
        style={{ backgroundImage: `url(${heroPoster.blurDataURL})` }}
      />
      <picture>
        <source media={HERO_MIN_WIDTH_QUERY} srcSet={poster.srcSet} sizes="100vw" />
        <img
          src={TRANSPARENT_PIXEL}
          alt=""
          width={poster.width}
          height={poster.height}
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </picture>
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
        onPlaying={() => setPlaying(true)}
        // Invisible until frames are actually moving, then a crossfade over the
        // poster (its first frame), so the hand-off has no cut.
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-out ${playing ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  )
}
