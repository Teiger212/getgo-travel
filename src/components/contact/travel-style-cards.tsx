"use client"

import { RadioGroup as RadioGroupPrimitive } from "radix-ui"
import type { TravelStyle } from "@/lib/schemas/contact"
import { cn } from "@/lib/utils"

export interface TravelStyleOption {
  value: TravelStyle
  title: string
  price: string
  description: string
}

interface TravelStyleCardsProps {
  id: string
  options: readonly TravelStyleOption[]
  value: TravelStyle | undefined
  onChange: (next: TravelStyle) => void
  onBlur?: () => void
  hasError?: boolean
  describedBy?: string
}

/**
 * Budget tier as a choice rather than a number: two priced cards qualify spend
 * and anchor pricing in one gesture, without asking a traveler to name a figure.
 */
export function TravelStyleCards({
  id,
  options,
  value,
  onChange,
  onBlur,
  hasError,
  describedBy,
}: TravelStyleCardsProps) {
  return (
    <RadioGroupPrimitive.Root
      id={id}
      value={value ?? ""}
      onValueChange={(next) => onChange(next as TravelStyle)}
      onBlur={onBlur}
      aria-invalid={hasError ? "true" : undefined}
      aria-describedby={describedBy}
      className="grid gap-3 sm:grid-cols-2"
    >
      {options.map((option) => (
        <RadioGroupPrimitive.Item
          key={option.value}
          value={option.value}
          className={cn(
            "group flex min-h-[88px] items-start gap-3 rounded-xl border bg-card p-3.5 text-left transition-colors",
            "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            "border-border/70 hover:border-primary/50 hover:bg-secondary/60",
            "data-[state=checked]:border-primary data-[state=checked]:bg-primary/[0.05]",
            hasError && "border-destructive",
          )}
        >
          <span
            aria-hidden
            className="mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full border border-border transition-colors group-data-[state=checked]:border-primary"
          >
            <span className="size-2.5 rounded-full bg-primary opacity-0 transition-opacity group-data-[state=checked]:opacity-100" />
          </span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-sm font-semibold text-foreground">{option.title}</span>
              <span className="text-xs font-medium text-primary-strong">{option.price}</span>
            </span>
            <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
              {option.description}
            </span>
          </span>
        </RadioGroupPrimitive.Item>
      ))}
    </RadioGroupPrimitive.Root>
  )
}
