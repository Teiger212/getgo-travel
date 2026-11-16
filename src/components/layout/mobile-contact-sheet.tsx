"use client"

import { ChevronRight, Mail, Phone, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { WhatsAppIcon } from "@/components/layout/contact-icons"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { usePathname } from "@/i18n/navigation"
import { readAttributionState } from "@/lib/analytics/attribution"
import { trackContactCtaClick } from "@/lib/analytics/events"
import type { SiteContact } from "@/lib/site-contact"

interface MobileContactSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  contact: SiteContact
}

/** Bottom sheet behind the tab bar's Contact tab: WhatsApp, email and call. */
export function MobileContactSheet({ open, onOpenChange, contact }: MobileContactSheetProps) {
  const t = useTranslations("tabBar")
  const locale = useLocale()
  const pathname = usePathname()

  const channels = [
    {
      key: "whatsapp",
      href: contact.whatsappHref,
      icon: WhatsAppIcon,
      label: t("whatsapp"),
      detail: contact.phone,
      external: true,
    },
    {
      key: "email",
      href: contact.mailtoHref,
      icon: Mail,
      label: t("email"),
      detail: contact.email,
    },
    { key: "call", href: contact.telHref, icon: Phone, label: t("call"), detail: contact.phone },
  ]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="gap-0 rounded-t-2xl border-t-0 pb-safe lg:hidden"
      >
        <div aria-hidden="true" className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-border" />
        <SheetHeader className="flex-row items-start justify-between gap-3 px-5 pt-3 pb-2">
          <div className="min-w-0 pt-1.5">
            <SheetTitle className="font-serif text-xl font-semibold">
              {t("contactTitle")}
            </SheetTitle>
            <SheetDescription className="mt-1">{t("contactDescription")}</SheetDescription>
          </div>
          <SheetClose
            className="-mr-2 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary active:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t("close")}
          >
            <X className="size-5" aria-hidden="true" />
          </SheetClose>
        </SheetHeader>

        <ul className="px-3 pt-1 pb-4">
          {channels.map(({ key, href, icon: Icon, label, detail, external }) => (
            <li key={key}>
              <a
                href={href}
                data-testid={`contact-sheet-${key}`}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                onClick={() =>
                  trackContactCtaClick({
                    attribution: readAttributionState(),
                    destinationPath: href,
                    locale,
                    pagePath: pathname,
                    surface: `tab_bar_contact_${key}`,
                  })
                }
                className="flex min-h-16 items-center gap-4 rounded-xl px-2 py-2 transition-colors [-webkit-tap-highlight-color:transparent] hover:bg-secondary active:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-foreground">{label}</span>
                  <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                    {detail}
                  </span>
                </span>
                <ChevronRight
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </a>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  )
}
