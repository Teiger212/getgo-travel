import { Compass } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"

/**
 * The locale comes from the request scope that `[locale]/layout.tsx` primes
 * with `setRequestLocale`, never from `headers()`.
 *
 * This file is part of every route's tree in this segment, so a dynamic API
 * read here is a dynamic API read on every page under `[locale]` — reading the
 * `X-NEXT-INTL-LOCALE` header, as this used to, opted the entire localized site
 * out of static rendering and made every page render per request.
 */
export default async function NotFound() {
  const locale = await getLocale()
  const t = await getTranslations({ locale, namespace: "notFound" })

  return (
    <main className="flex min-h-[calc(70svh/var(--page-zoom))] items-center justify-center px-4">
      <div className="mx-auto max-w-md text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-neutral-100">
          <Compass className="size-8 text-neutral-400" />
        </div>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {t("heading")}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{t("description")}</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button size="lg" asChild>
            <Link href="/">{t("backHome")}</Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href="/cruises">{t("browseCruises")}</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
