"use client"

import { motion, useInView } from "framer-motion"
import { useLocale } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { toBcp47 } from "@/lib/constants"

interface CounterProps {
  target: number
  /** e.g. "+", "%". */
  suffix?: string
  /** e.g. "$". */
  prefix?: string
  /** Seconds. */
  duration?: number
  /** Seconds. */
  delay?: number
  /**
   * Fraction digits to keep, e.g. 1 for a "5.0" rating. Omit and the digits in
   * `target` decide — 4.9 counts to "4.9", 35 counts to "35".
   */
  decimals?: number
  className?: string
}

/**
 * Fraction digits actually present in a number. `toFixed` first, because
 * `String(0.1 + 0.2)` is "0.30000000000000004" — 17 digits of float noise that
 * would otherwise become the display precision. Capped at 4; beyond that the
 * value isn't a display figure.
 */
function fractionDigits(value: number): number {
  if (!Number.isFinite(value)) return 0
  const fixed = Math.abs(value).toFixed(4).replace(/0+$/, "")
  const fraction = fixed.split(".")[1]
  return fraction ? fraction.length : 0
}

export function Counter({
  target,
  suffix = "",
  prefix = "",
  duration = 2,
  delay = 0,
  decimals,
  className,
}: CounterProps) {
  const locale = useLocale()
  const precision = decimals ?? fractionDigits(target)
  const ref = useRef<HTMLSpanElement>(null)
  const isInView = useInView(ref, { once: true, margin: "-64px" })
  // SSR + first render use `target` so crawlers see the real value, not 0.
  // `mounted` flips to true after hydration, switching to the animated count.
  const [mounted, setMounted] = useState(false)
  const [count, setCount] = useState(0)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!isInView) return

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (prefersReducedMotion) {
      setCount(target)
      return
    }

    let rafId = 0
    const timeout = setTimeout(() => {
      const startTime = performance.now()

      function update(currentTime: number) {
        const elapsed = (currentTime - startTime) / 1000
        const progress = Math.min(elapsed / duration, 1)
        const eased = 1 - (1 - progress) ** 3
        // Land exactly on `target` at the end — the rounding below can leave a
        // fractional value a hair short (4.8999…) on the final frame.
        const factor = 10 ** precision
        setCount(progress < 1 ? Math.round(eased * target * factor) / factor : target)

        if (progress < 1) {
          rafId = requestAnimationFrame(update)
        }
      }

      rafId = requestAnimationFrame(update)
    }, delay * 1000)

    return () => {
      clearTimeout(timeout)
      cancelAnimationFrame(rafId)
    }
  }, [isInView, target, duration, delay, precision])

  return (
    <motion.span
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 12 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.4, delay }}
      suppressHydrationWarning
    >
      {prefix}
      {/* Page locale, not the browser's — otherwise the server renders "5.0"
          and a vi-VN browser hydrates "5,0". */}
      {(mounted ? count : target).toLocaleString(toBcp47(locale), {
        minimumFractionDigits: precision,
        maximumFractionDigits: precision,
      })}
      {suffix}
    </motion.span>
  )
}
