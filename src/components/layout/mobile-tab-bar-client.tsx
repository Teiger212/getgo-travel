"use client"

import { Compass, Heart, House, type LucideIcon, MessageCircle } from "lucide-react"
import dynamic from "next/dynamic"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { ShortlistCount, ShortlistDrawer } from "@/components/shortlist/shortlist-badge"
import { useHomeLink } from "@/hooks/use-home-link"
import { useShortlist } from "@/hooks/use-shortlist"
import { Link, usePathname } from "@/i18n/navigation"
import { activeTab, hidesTabBar } from "@/lib/mobile-shell"
import type { SiteContact } from "@/lib/site-contact"
import { cn } from "@/lib/utils"

/** Nothing to render until Contact is tapped — kept off the first paint. */
const MobileContactSheet = dynamic(
  () => import("@/components/layout/mobile-contact-sheet").then((mod) => mod.MobileContactSheet),
  { ssr: false },
)

const tabCls =
  "relative flex h-full min-w-11 cursor-pointer flex-col items-center justify-center gap-1 px-1 text-[11px] leading-tight transition-colors duration-150 ease-out [-webkit-tap-highlight-color:transparent] active:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"

function TabContent({
  icon: Icon,
  label,
  active,
}: {
  icon: LucideIcon
  label: string
  active?: boolean
}) {
  return (
    <>
      <Icon className="size-6 shrink-0" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
      <span className="max-w-full truncate">{label}</span>
    </>
  )
}

/**
 * Phone-only bottom tab bar (below `lg`). Home and Explore are links; Saved
 * opens the shortlist drawer and Contact a sheet of direct channels, both
 * mounted on first tap. Hidden on pages that own the bottom of the screen
 * (see `hidesTabBar`). The spacer in normal flow reserves the bar's height
 * plus the iOS safe area, so the footer's last line scrolls clear of it.
 */
export function MobileTabBarClient({ contact }: { contact: SiteContact }) {
  const t = useTranslations("tabBar")
  const tNav = useTranslations("nav")
  const tBadge = useTranslations("shortlist.badge")
  const pathname = usePathname()
  const onHomeClick = useHomeLink()
  const { count } = useShortlist()
  const [savedOpen, setSavedOpen] = useState(false)
  const [savedMounted, setSavedMounted] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const [contactMounted, setContactMounted] = useState(false)

  useEffect(() => {
    if (savedOpen) setSavedMounted(true)
  }, [savedOpen])

  useEffect(() => {
    if (contactOpen) setContactMounted(true)
  }, [contactOpen])

  if (hidesTabBar(pathname)) return null

  const current = activeTab(pathname)
  const tone = (active: boolean) =>
    active ? "font-semibold text-primary" : "font-medium text-secondary-foreground"

  return (
    <>
      <div
        aria-hidden="true"
        className="h-[calc(4rem+env(safe-area-inset-bottom,0px))] lg:hidden"
      />

      <nav
        aria-label={t("label")}
        data-testid="mobile-tab-bar"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background pb-safe lg:hidden"
      >
        <ul className="mx-auto grid h-16 max-w-xl grid-cols-4">
          <li>
            <Link
              href="/"
              onClick={onHomeClick}
              aria-current={current === "home" ? "page" : undefined}
              className={cn(tabCls, tone(current === "home"))}
            >
              <TabContent icon={House} label={tNav("home")} active={current === "home"} />
            </Link>
          </li>
          <li>
            <Link
              href="/explore"
              aria-current={current === "explore" ? "page" : undefined}
              className={cn(tabCls, tone(current === "explore"))}
            >
              <TabContent icon={Compass} label={tNav("explore")} active={current === "explore"} />
            </Link>
          </li>
          <li>
            <button
              type="button"
              onClick={() => setSavedOpen(true)}
              aria-label={tBadge("aria", { count })}
              className={cn(tabCls, "w-full", tone(false))}
            >
              <span className="relative">
                <Heart className="size-6" strokeWidth={1.75} aria-hidden="true" />
                <ShortlistCount className="-top-1.5 -right-2" />
              </span>
              <span className="max-w-full truncate">{t("saved")}</span>
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              aria-haspopup="dialog"
              className={cn(tabCls, "w-full", tone(false))}
            >
              <TabContent icon={MessageCircle} label={tNav("contact")} />
            </button>
          </li>
        </ul>
      </nav>

      {savedMounted && <ShortlistDrawer open={savedOpen} onOpenChange={setSavedOpen} />}
      {contactMounted && (
        <MobileContactSheet open={contactOpen} onOpenChange={setContactOpen} contact={contact} />
      )}
    </>
  )
}
