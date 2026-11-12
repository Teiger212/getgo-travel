import { BreadcrumbJsonLd } from "next-seo"
import { Fragment } from "react"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Link } from "@/i18n/navigation"
import { buildCanonicalUrl } from "@/lib/i18n-metadata"
import { cn } from "@/lib/utils"

export interface BreadcrumbEntry {
  label: string
  href?: string
}

interface BreadcrumbsProps {
  items: BreadcrumbEntry[]
  locale: string
  currentPath?: string
  className?: string
}

export function Breadcrumbs({ items, locale, currentPath, className }: BreadcrumbsProps) {
  const jsonLdItems = items
    .filter((item) => item.href || currentPath)
    .map((item) => {
      const path = item.href ?? currentPath ?? "/"
      const url = buildCanonicalUrl(path, locale)
      return { name: item.label, item: url }
    })

  return (
    <>
      <BreadcrumbJsonLd items={jsonLdItems} />
      <Breadcrumb className={cn("mb-4", className)}>
        {/* Darker than the shadcn default — breadcrumbs sit on white right under
            the gallery, where muted-foreground reads washed out. */}
        <BreadcrumbList className="text-foreground/70">
          {items.map((item, index) => (
            <Fragment key={item.href ?? item.label}>
              {index > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {index === items.length - 1 ? (
                  <BreadcrumbPage className="font-medium">{item.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link href={item.href ?? "/"}>{item.label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
    </>
  )
}
