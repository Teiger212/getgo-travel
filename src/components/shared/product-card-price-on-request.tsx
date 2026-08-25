"use client"

import { useTranslations } from "next-intl"

// Client subcomponent so the server-rendered ProductCard can stay server.
// Shown in the price slot when a product has no public price — the card still
// links to the detail page, where the booking rail carries the inquiry CTA.
export function ProductCardPriceOnRequest() {
  const t = useTranslations("common")
  return (
    <span className="min-w-0 text-pretty text-[13px] font-semibold leading-snug text-primary-strong">
      {t("priceOnRequest")}
    </span>
  )
}
