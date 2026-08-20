"use client"

import { Check, Share2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { useCallback, useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

interface ShareButtonProps {
  /** Title passed to the native share sheet when the browser supports it. */
  title: string
  text?: string
  className?: string
}

export function ShareButton({ title, text, className }: ShareButtonProps) {
  const t = useTranslations("common")
  const [copied, setCopied] = useState(false)
  const timeoutRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
    }
  }, [])

  const flashCopied = useCallback(() => {
    setCopied(true)
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
    timeoutRef.current = window.setTimeout(() => setCopied(false), 2000)
  }, [])

  const onClick = useCallback(async () => {
    const url = window.location.href
    // Native sheet on mobile; clipboard everywhere else. Both can reject
    // (user dismissal, insecure context) — never surface a thrown promise.
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url })
        return
      } catch {
        // fall through to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      flashCopied()
    } catch {
      // Clipboard unavailable — nothing useful to show the traveler.
    }
  }, [flashCopied, text, title])

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t("shareAria", { name: title })}
      className={cn(
        "inline-flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium",
        "text-muted-foreground transition-colors duration-200",
        "hover:bg-muted hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40",
        className,
      )}
    >
      {copied ? (
        <Check className="size-4 text-primary" strokeWidth={2} />
      ) : (
        <Share2 className="size-4" strokeWidth={2} />
      )}
      {copied ? t("linkCopied") : t("share")}
    </button>
  )
}
