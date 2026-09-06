"use client"

import { domAnimation, LazyMotion } from "framer-motion"
import type { ReactNode } from "react"

/**
 * Ships the ~5KB `domAnimation` feature bundle instead of the ~34KB full
 * `motion` runtime. Every animation primitive under this provider imports `m`
 * rather than `motion`; `strict` makes a stray `motion.*` import throw in dev
 * instead of silently pulling the full bundle back in.
 *
 * Mounted once in the site layout so the features are loaded once per document,
 * not per animated component.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      {children}
    </LazyMotion>
  )
}
