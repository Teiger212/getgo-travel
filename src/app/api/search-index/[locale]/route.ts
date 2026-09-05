import { NextResponse } from "next/server"
import { locales } from "@/i18n/config"
import { getSearchIndex, SEARCH_INDEX_REVALIDATE, toPaletteDoc } from "@/lib/search-index"

export const revalidate = 3600

/**
 * The search corpus for one locale, fetched once by the palette on first open
 * and matched in the browser from then on. Public, cacheable, no user input
 * beyond the locale segment — which is checked against the known list so this
 * cannot be used to fan out arbitrary Sanity queries.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params

  if (!(locales as readonly string[]).includes(locale)) {
    return NextResponse.json({ error: "Unknown locale" }, { status: 404 })
  }

  const docs = (await getSearchIndex(locale)).map(toPaletteDoc)

  return NextResponse.json(
    { docs },
    {
      headers: {
        "Cache-Control": `public, max-age=300, s-maxage=${SEARCH_INDEX_REVALIDATE}, stale-while-revalidate=86400`,
      },
    },
  )
}
