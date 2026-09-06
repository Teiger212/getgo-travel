"use client"

import { Play } from "lucide-react"
import Image from "next/image"
import { useState } from "react"
import { cn } from "@/lib/utils"

interface YouTubeEmbedProps {
  videoId: string
  /** Accessible name of the player, and the caption painted over the poster. */
  title: string
  /** aria-label for the play affordance, e.g. "Play video: Welcome to Vietnam". */
  playLabel: string
  /** Paint the title over the poster. Off for embeds sitting inside body copy. */
  showTitle?: boolean
  /** Small line above the overlay title, e.g. "Welcome to". */
  overlayKicker?: string
  /** Overlay wording, when the poster should read shorter than the iframe title. */
  overlayTitle?: string
  /**
   * How the still fills the frame. "contain" letterboxes it — use that when the
   * frame is not 16:9 and the thumbnail carries text that a crop would clip.
   */
  posterFit?: "cover" | "contain"
  className?: string
  sizes?: string
  /** Set on above-the-fold embeds so the poster is not lazy-loaded. */
  priority?: boolean
  /**
   * Override the still painted before playback. Point this at a local asset
   * when the upload's own thumbnail is a title card rather than a frame worth
   * looking at. Falls back to YouTube's thumbnail when omitted.
   */
  poster?: string
}

/**
 * Facade embed. A YouTube iframe drags in ~1MB of third-party player before a
 * traveler has decided to watch anything, and on the About page the video is
 * below the fold of intent — most visitors read the copy and scroll on. So we
 * paint YouTube's own thumbnail plus a play affordance, and only mount the
 * iframe on click, with `autoplay=1` so that click still starts playback.
 *
 * `youtube-nocookie.com` is the host: it is the one already allowed by the
 * `frame-src` CSP directive in `next.config.ts`, and it defers YouTube's
 * profiling cookies until playback actually starts.
 */
export function YouTubeEmbed({
  videoId,
  title,
  playLabel,
  showTitle = false,
  overlayKicker,
  overlayTitle,
  posterFit = "cover",
  className,
  sizes = "(min-width: 1024px) 52vw, 100vw",
  priority = false,
  poster: posterOverride,
}: YouTubeEmbedProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  // Not every upload has a 1280x720 still; fall back once to the 480x360 one
  // rather than leaving a black panel.
  const [poster, setPoster] = useState(
    posterOverride ?? `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
  )
  // Resolve DNS + TLS while the pointer is on its way to the button, so the
  // iframe request does not pay for the handshake after the click.
  const [isWarm, setIsWarm] = useState(false)

  const warm = () => setIsWarm(true)

  return (
    <div
      className={cn(
        "relative aspect-video overflow-hidden rounded-2xl bg-neutral-900 shadow-lg ring-1 ring-black/5",
        className,
      )}
    >
      {isWarm && !isPlaying && (
        <>
          <link rel="preconnect" href="https://www.youtube-nocookie.com" />
          <link rel="preconnect" href="https://i.ytimg.com" />
        </>
      )}

      {isPlaying ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : (
        <button
          type="button"
          onClick={() => setIsPlaying(true)}
          onMouseEnter={warm}
          onFocus={warm}
          onTouchStart={warm}
          aria-label={playLabel}
          className="group absolute inset-0 h-full w-full cursor-pointer"
        >
          <Image
            src={poster}
            alt=""
            fill
            sizes={sizes}
            quality={80}
            priority={priority}
            className={cn(
              "transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100",
              posterFit === "contain" ? "object-contain" : "object-cover",
            )}
            onError={() => {
              if (!posterOverride) setPoster(`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`)
            }}
          />
          {/* Scrim: the play glyph and caption need AA contrast over an
              arbitrary video frame. */}
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/25"
          />
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center sm:gap-6">
            {showTitle && (
              <span className="flex flex-col items-center gap-1">
                {overlayKicker && (
                  <span className="text-xs font-medium tracking-[0.22em] text-white/90 uppercase sm:text-sm">
                    {overlayKicker}
                  </span>
                )}
                <span className="text-3xl leading-none font-bold tracking-wide text-white uppercase drop-shadow-md sm:text-5xl">
                  {overlayTitle ?? title}
                </span>
              </span>
            )}
            <span className="flex size-14 items-center justify-center rounded-full bg-neutral-900/70 text-white shadow-xl transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 sm:size-16">
              <Play
                className="size-5 translate-x-0.5 sm:size-6"
                fill="currentColor"
                strokeWidth={0}
              />
            </span>
          </span>
        </button>
      )}
    </div>
  )
}
