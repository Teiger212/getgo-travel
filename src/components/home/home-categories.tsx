import { BookOpenText, Compass, MapPinned, Ship } from "lucide-react"
import { getTranslations } from "next-intl/server"
import { Link } from "@/i18n/navigation"

/**
 * Phone home: one row of four category tiles, real product lines only. Light
 * tile, brand-red icon, label underneath.
 */
export async function HomeCategories() {
  const [tNav, tHome] = await Promise.all([getTranslations("nav"), getTranslations("home")])

  const categories = [
    { href: "/tours", icon: MapPinned, label: tNav("tours") },
    { href: "/cruises", icon: Ship, label: tNav("cruises") },
    { href: "/guides", icon: BookOpenText, label: tHome("categoryTravelTips") },
    { href: "/explore", icon: Compass, label: tNav("explore") },
  ] as const

  return (
    <nav aria-label={tHome("categoriesLabel")}>
      <ul className="grid grid-cols-4 gap-2 sm:gap-3">
        {categories.map(({ href, icon: Icon, label }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex h-full min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-xl border border-border/60 bg-card px-1 py-3 text-center transition-colors duration-150 ease-out [-webkit-tap-highlight-color:transparent] hover:bg-secondary active:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Icon
                className="size-7 shrink-0 text-primary"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="line-clamp-2 text-[13px] font-medium leading-tight text-foreground">
                {label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
