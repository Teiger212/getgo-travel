"use client"

import { Menu } from "lucide-react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { useCallback, useEffect, useState } from "react"
import { ContactCtaButton } from "@/components/analytics/contact-cta-button"
import { LanguageSwitcher } from "@/components/layout/language-switcher"
import { MobileNav } from "@/components/layout/mobile-nav"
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
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/constants"
import { cn } from "@/lib/utils"

export function Header({ topBar }: { topBar?: React.ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const t = useTranslations("nav")
  const pathname = usePathname()
  const onHomeClick = useHomeLink()
  const brandName = BRAND_NAME

  const links = navLinks.map((link) => ({ href: link.href, label: t(link.labelKey) }))

  const handleMobileNavChange = useCallback((open: boolean) => {
    setMobileNavOpen(open)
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
    <header className="fixed top-0 right-0 left-0 z-50 bg-background shadow-sm">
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
          className="group flex shrink-0 items-center gap-2.5 transition-[gap] duration-200 ease-out hover:gap-2"
        >
          <Image
            src="/images/logo.svg"
            alt=""
            width={56}
            height={56}
            priority
            className="h-14 w-auto object-contain"
          />
          <span className="flex flex-col items-start leading-none">
            <span className="whitespace-nowrap font-serif text-lg font-bold tracking-wide text-primary transition-colors duration-200 ease-out group-hover:text-primary-strong sm:text-xl">
              {brandName}
            </span>
            <span className="hidden whitespace-nowrap font-serif text-xs font-semibold text-primary -mt-0.5 sm:block">
              {BRAND_TAGLINE}
            </span>
          </span>
        </Link>

        <NavigationMenu className="hidden min-w-0 xl:flex" viewport={false}>
          <NavigationMenuList className="gap-1">
            {links.map((link) => {
              const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href)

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

        <div className="flex items-center gap-2">
          <ShortlistBadge />
          <LanguageSwitcher />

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
            onClick={() => setMobileNavOpen(true)}
            aria-label={t("openMenu")}
          >
            <Menu className="size-5" />
          </Button>
        </div>

        <MobileNav open={mobileNavOpen} onOpenChange={handleMobileNavChange} />
      </div>
    </header>
  )
}
