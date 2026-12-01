"use client"

import { Menu } from "lucide-react"
import dynamic from "next/dynamic"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { useCallback, useEffect, useState } from "react"
import { ContactCtaButton } from "@/components/analytics/contact-cta-button"
import { LanguageSwitcher } from "@/components/layout/language-switcher"
import { SearchField } from "@/components/search/search-field"
import { SearchTrigger } from "@/components/search/search-trigger"
import { ShortlistBadge } from "@/components/shortlist/shortlist-badge"
import { Button } from "@/components/ui/button"
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuList,
} from "@/components/ui/navigation-menu"
import { navLinks } from "@/data/navigation"
import { useHomeLink } from "@/hooks/use-home-link"
import { Link, usePathname } from "@/i18n/navigation"
import { BRAND_NAME } from "@/lib/constants"
import { showsHeaderIcons } from "@/lib/mobile-shell"
import { cn } from "@/lib/utils"

/** Breakpoint above which the burger is hidden and the drawer unreachable (Tailwind `xl`). */
const MOBILE_NAV_MAX_WIDTH = 1280

/**
 * The drawer is a Radix sheet plus its motion variants, and it only ever opens
 * below xl. Splitting it out keeps it off the critical path on desktop, where
 * it can never be opened at all, and off the first paint on mobile, where it
 * is mounted during the first idle window instead — early enough that the
 * closed → open transition still plays when the burger is tapped.
 */
const MobileNav = dynamic(
  () => import("@/components/layout/mobile-nav").then((mod) => mod.MobileNav),
  { ssr: false },
)

export function Header({ topBar }: { topBar?: React.ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [mobileNavMounted, setMobileNavMounted] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const t = useTranslations("nav")
  const pathname = usePathname()
  const onHomeClick = useHomeLink()
  const brandName = BRAND_NAME
  // Phones: pages without the tab bar (detail pages, /contact) keep the search
  // and saved icons in the nav row; every other page gets the search field row.
  const headerIcons = showsHeaderIcons(pathname)

  const links = navLinks.map((link) => ({ href: link.href, label: t(link.labelKey) }))

  const handleMobileNavChange = useCallback((open: boolean) => {
    if (open) setMobileNavMounted(true)
    setMobileNavOpen(open)
  }, [])

  useEffect(() => {
    if (window.innerWidth >= MOBILE_NAV_MAX_WIDTH) return

    const mount = () => setMobileNavMounted(true)
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(mount, { timeout: 2000 })
      return () => window.cancelIdleCallback(id)
    }
    const id = window.setTimeout(mount, 1000)
    return () => window.clearTimeout(id)
  }, [])

  // Contact strip only shows at the very top of the page; it collapses away as
  // soon as the traveler starts scrolling so the nav stays compact.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <>
      <header
        className={cn(
          // Phones: the bar sits flush on the page until the traveler scrolls, as
          // in the mobile mockup. `lg` and up keeps its shadow at all times.
          "fixed top-0 right-0 left-0 z-50 bg-background transition-shadow duration-200 ease-out lg:shadow-sm",
          scrolled ? "shadow-sm" : "shadow-none",
        )}
      >
        {topBar && (
          <div
            inert={scrolled}
            className={cn(
              "hidden overflow-hidden bg-primary transition-[height,opacity] duration-300 ease-out motion-reduce:transition-none sm:block",
              scrolled ? "h-0 opacity-0" : "h-9 opacity-100",
            )}
          >
            {topBar}
          </div>
        )}

        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            onClick={onHomeClick}
            aria-label={`${brandName} — home`}
            className="flex h-11 min-w-0 items-center transition-opacity duration-200 ease-out hover:opacity-80 lg:shrink-0"
          >
            <Image
              src="/images/logo-full.png"
              alt=""
              width={2061}
              height={479}
              priority
              sizes="(min-width: 1024px) 189px, (min-width: 640px) 172px, 155px"
              className="h-9 w-auto min-w-0 max-w-full object-contain object-left sm:h-10 lg:h-11"
            />
          </Link>

          <NavigationMenu className="hidden min-w-0 xl:flex" viewport={false}>
            <NavigationMenuList className="gap-1">
              {links.map((link) => {
                const isActive =
                  link.href === "/" ? pathname === "/" : pathname.startsWith(link.href)

                return (
                  <NavigationMenuItem key={link.href}>
                    <Link
                      href={link.href}
                      onClick={link.href === "/" ? onHomeClick : undefined}
                      className={cn(
                        "inline-flex h-9 items-center justify-center whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                        isActive
                          ? "bg-primary text-primary-foreground transition-colors hover:bg-primary/90"
                          : "text-foreground transition-[color,background-color,transform] hover:-translate-y-px hover:bg-secondary hover:text-primary motion-reduce:hover:translate-y-0",
                      )}
                      aria-current={isActive ? "page" : undefined}
                    >
                      {link.label}
                    </Link>
                  </NavigationMenuItem>
                )
              })}
            </NavigationMenuList>
          </NavigationMenu>

          <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
            {/* Below lg the search field and the tab bar's Saved tab take over,
              except on pages without the tab bar, which keep both icons. */}
            <SearchTrigger className={cn(!headerIcons && "hidden lg:inline-flex")} />
            <ShortlistBadge className={cn(!headerIcons && "hidden lg:inline-flex")} />
            <LanguageSwitcher className="h-11 min-w-11 justify-center max-lg:px-2 lg:h-9 lg:min-w-0" />

            <ContactCtaButton
              href="/contact"
              label={t("planMyTrip")}
              surface="header_contact"
              buttonProps={{
                className: "hidden h-9 whitespace-nowrap rounded-full px-5 xl:inline-flex",
                size: "sm",
              }}
            />

            <Button
              variant="ghost"
              size="icon"
              className="size-11 text-foreground xl:hidden"
              onClick={() => handleMobileNavChange(true)}
              aria-label={t("openMenu")}
            >
              <Menu className="size-5" />
            </Button>
          </div>

          {mobileNavMounted && (
            <MobileNav open={mobileNavOpen} onOpenChange={handleMobileNavChange} />
          )}
        </div>

        {/* Phones: the search field sits under the nav row, home included. */}
        {!headerIcons && (
          <div className="mx-auto max-w-7xl px-4 pb-3 sm:px-6 lg:hidden">
            <SearchField />
          </div>
        )}
      </header>

      {/* Pushes the page below the fixed header: nav row (64px), plus the phone
          search row (56px, below lg) where it shows, plus the contact strip
          (36px, sm and up). */}
      <div aria-hidden="true" className={headerIcons ? "h-16 sm:h-25" : "h-30 sm:h-39 lg:h-25"} />
    </>
  )
}
