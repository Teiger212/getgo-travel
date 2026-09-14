"use client"

import { Minus, Plus } from "lucide-react"
import { cn } from "@/lib/utils"

interface TravelerStepperProps {
  id: string
  label: string
  hint: string
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  decreaseLabel: string
  increaseLabel: string
}

/**
 * Party-size stepper card. Unlike `GuestCounterField` (a 40px inline control
 * used inside the product sidebars) this one is a labelled card with 44px
 * touch targets — DESIGN.md §3 treats 44px as the floor, and the source
 * design's 26px buttons were the one thing the teardown flagged as failing.
 */
export function TravelerStepper({
  id,
  label,
  hint,
  value,
  onChange,
  min = 0,
  max = 30,
  decreaseLabel,
  increaseLabel,
}: TravelerStepperProps) {
  const buttonClass =
    "flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground transition-colors hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40"

  return (
    // A `<fieldset>` rather than a `role="group"` div: the two buttons and the
    // count belong together, and each button already names its own subject
    // ("One more adult"), so the legend is what ties them to this card.
    <fieldset
      id={id}
      className="flex min-h-[72px] items-center justify-between gap-3 rounded-xl border border-border/70 bg-card px-3 py-2.5"
    >
      <legend className="sr-only">{label}</legend>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground" aria-hidden>
          {label}
        </p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className={buttonClass}
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label={decreaseLabel}
        >
          <Minus className="size-4" />
        </button>
        <span
          className={cn("min-w-8 text-center text-base font-semibold tabular-nums")}
          aria-live="polite"
          aria-atomic="true"
        >
          {value}
        </span>
        <button
          type="button"
          className={buttonClass}
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={increaseLabel}
        >
          <Plus className="size-4" />
        </button>
      </div>
    </fieldset>
  )
}
