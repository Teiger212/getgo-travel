"use client"

import { Headset, ShieldCheck, Star, Users } from "lucide-react"
import { useTranslations } from "next-intl"
import { Counter } from "@/components/animations/counter"

interface Stat {
  value?: string | null
  label?: string | null
}

interface TrustStripeProps {
  /** Sanity `siteSettings.stats`. Falls back to the translated defaults below. */
  stats?: Stat[]
}

const ICONS = [Users, Star, ShieldCheck, Headset]

/**
 * Splits "5,000+" into { number: 5000, prefix: "", suffix: "+", decimals: 0 }
 * so the value can count up. Returns null for non-numeric values like
 * "Local Support", which render as plain text.
 */
function parseStatValue(
  value: string,
): { number: number; prefix: string; suffix: string; decimals: number } | null {
  const match = value.match(/^([^0-9]*)([0-9,.]+)(.*)$/)
  if (!match) return null

  const digits = match[2].replace(/,/g, "")
  const number = Number.parseFloat(digits)
  if (Number.isNaN(number)) return null

  return {
    number,
    prefix: match[1],
    suffix: match[3],
    decimals: digits.split(".")[1]?.length ?? 0,
  }
}

/**
 * Proof strip directly under the hero: four concrete numbers travelers can
 * check, not marketing adjectives. Sanity stats win when present so the team
 * can keep the figures honest without a deploy.
 */
export function TrustStripe({ stats }: TrustStripeProps) {
  const t = useTranslations("trust")

  const fallback: Stat[] = [
    { value: "5,000+", label: t("travelersLabel") },
    { value: "5.0", label: t("ratingLabel") },
    { value: "35+", label: t("vettedLabel") },
    { value: t("supportValue"), label: t("supportLabel") },
  ]

  const items = (stats?.length ? stats : fallback).slice(0, 4)
  console.log("items", items)

  return (
    <section className="border-b border-border/60 bg-background" aria-label={t("ariaLabel")}>
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-6 px-4 py-6 sm:px-6 lg:grid-cols-4 lg:px-8">
        {items.map((item, index) => {
          const Icon = ICONS[index] ?? ShieldCheck
          const parsed = parseStatValue(item.value ?? "")

          return (
            <div key={item.label ?? index} className="flex items-center justify-center gap-3">
              <Icon className="size-7 shrink-0 text-foreground/70" strokeWidth={1.5} />
              <div className="min-w-0">
                <p className="text-base font-bold leading-tight text-foreground sm:text-lg">
                  {parsed ? (
                    <Counter
                      target={parsed.number}
                      prefix={parsed.prefix}
                      suffix={parsed.suffix}
                      decimals={parsed.decimals}
                      duration={1.6}
                      delay={index * 0.12}
                    />
                  ) : (
                    item.value
                  )}
                </p>
                <p className="truncate text-xs text-muted-foreground">{item.label}</p>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
