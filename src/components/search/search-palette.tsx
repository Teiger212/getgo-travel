"use client"

import { Command } from "cmdk"
import { ArrowLeft, ArrowRight, Clock, Loader2, Search as SearchIcon, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react"
import { GROUP_LABEL_KEY } from "@/components/search/group-labels"
import { HighlightedText } from "@/components/search/highlighted-text"
import { SearchResultMeta } from "@/components/search/search-result-meta"
import { useRecentSearches } from "@/components/search/use-recent-searches"
import { useSearchIndex } from "@/components/search/use-search-index"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useRouter } from "@/i18n/navigation"
import {
  groupHits,
  MIN_QUERY_LENGTH,
  PALETTE_GROUP_LIMIT,
  type SearchKind,
  searchHref,
  searchIndex,
} from "@/lib/search"
import { cn } from "@/lib/utils"

interface SearchPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Section shortcuts shown when the field is empty. */
const JUMP_TO = [
  { href: "/cruises", key: "jumpCruises" },
  { href: "/tours", key: "jumpTours" },
  { href: "/guides", key: "jumpGuides" },
  { href: "/contact", key: "jumpContact" },
] as const

export function SearchPalette({ open, onOpenChange }: SearchPaletteProps) {
  const t = useTranslations("search")
  const router = useRouter()
  const [query, setQuery] = useState("")
  const { docs, status, retry } = useSearchIndex(open)
  const { recent, remember, clear } = useRecentSearches()

  // Matching is synchronous over an in-memory array; deferring keeps the field
  // responsive on a slow device without introducing a debounce the traveler
  // would feel as lag.
  const deferredQuery = useDeferredValue(query)

  const groups = useMemo(() => {
    if (deferredQuery.trim().length < MIN_QUERY_LENGTH) return []
    return groupHits(searchIndex(docs, deferredQuery), PALETTE_GROUP_LIMIT)
  }, [docs, deferredQuery])

  const totalResults = groups.reduce((sum, group) => sum + group.total, 0)
  const hasQuery = query.trim().length >= MIN_QUERY_LENGTH
  const isLoading = status === "loading" && docs.length === 0

  useEffect(() => {
    if (!open) setQuery("")
  }, [open])

  const go = useCallback(
    (href: string) => {
      if (hasQuery) remember(query.trim())
      onOpenChange(false)
      router.push(href)
    },
    [hasQuery, onOpenChange, query, remember, router],
  )

  const seeAll = useCallback(
    (kind?: SearchKind) => {
      const params = new URLSearchParams({ q: query.trim() })
      if (kind) params.set("type", kind)
      go(`/search?${params.toString()}`)
    },
    [go, query],
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          // Full-height sheet on phones — 60% of travelers arrive on one, and a
          // centred box wastes the screen they are typing into.
          "top-0 left-0 h-[100dvh] max-w-none translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none border-0 p-0",
          "sm:top-[12vh] sm:left-[50%] sm:h-auto sm:max-h-[70vh] sm:max-w-2xl sm:translate-x-[-50%] sm:rounded-2xl sm:border",
        )}
      >
        <DialogTitle className="sr-only">{t("dialogTitle")}</DialogTitle>
        <DialogDescription className="sr-only">{t("dialogDescription")}</DialogDescription>

        <Command
          // Scoring lives in src/lib/search.ts, not in cmdk's own matcher.
          shouldFilter={false}
          loop
          // `min-w-0` matters: as a grid item this would otherwise size to its
          // widest result title and overflow the dialog on a narrow screen.
          className="flex h-full w-full min-w-0 flex-col"
        >
          <div className="flex flex-none items-center gap-3 border-b px-4 py-3 max-sm:gap-1 max-sm:pl-2 sm:px-5">
            {/* Phones: the palette fills the screen, so there is no backdrop to
                tap and no Esc key — the back arrow is the only way out. */}
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label={t("close")}
              data-testid="search-close"
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-foreground transition-colors [-webkit-tap-highlight-color:transparent] active:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:hidden"
            >
              <ArrowLeft className="size-5" aria-hidden />
            </button>
            <SearchIcon className="size-5 shrink-0 text-primary max-sm:hidden" aria-hidden />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder={t("placeholder")}
              autoFocus
              className="h-11 flex-1 bg-transparent text-base font-medium text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t("clear")}
                className="grid size-7 place-items-center rounded-full bg-secondary text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <X className="size-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="hidden rounded-md border border-b-2 bg-secondary px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:inline-block"
            >
              esc
            </button>
          </div>

          <Command.List className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-2">
            {!hasQuery && (
              <>
                {recent.length > 0 && (
                  <Command.Group
                    heading={
                      <span className="flex items-center justify-between">
                        {t("recentHeading")}
                        <button
                          type="button"
                          onClick={clear}
                          className="text-[11px] font-medium text-primary normal-case hover:underline"
                        >
                          {t("recentClear")}
                        </button>
                      </span>
                    }
                    className={GROUP_CLASS}
                  >
                    {recent.map((item) => (
                      <Command.Item
                        key={item}
                        value={`recent-${item}`}
                        onSelect={() => setQuery(item)}
                        className={ITEM_CLASS}
                      >
                        <Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                        <span className="truncate text-sm">{item}</span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                <Command.Group heading={t("popularHeading")} className={GROUP_CLASS}>
                  <div className="flex flex-wrap gap-2 px-4 pb-1 sm:px-5">
                    {t.raw("popularQueries").map((suggestion: string) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => setQuery(suggestion)}
                        className="rounded-full border bg-secondary px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </Command.Group>

                <Command.Group heading={t("jumpHeading")} className={GROUP_CLASS}>
                  {JUMP_TO.map((entry) => (
                    <Command.Item
                      key={entry.href}
                      value={`jump-${entry.href}`}
                      onSelect={() => go(entry.href)}
                      className={ITEM_CLASS}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          {t(`${entry.key}Title`)}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {t(`${entry.key}Description`)}
                        </span>
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden />
                    </Command.Item>
                  ))}
                </Command.Group>
              </>
            )}

            {hasQuery && isLoading && (
              <div className="flex items-center justify-center gap-2 px-5 py-10 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
                {t("loading")}
              </div>
            )}

            {hasQuery && status === "error" && (
              <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
                <p className="text-sm text-muted-foreground">{t("errorBody")}</p>
                <button
                  type="button"
                  onClick={retry}
                  className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {t("errorRetry")}
                </button>
              </div>
            )}

            {hasQuery &&
              !isLoading &&
              status !== "error" &&
              groups.map((group) => (
                <Command.Group
                  key={group.kind}
                  heading={
                    <span className="flex items-center justify-between">
                      {t(GROUP_LABEL_KEY[group.kind])}
                      <span className="tabular-nums">{group.total}</span>
                    </span>
                  }
                  className={GROUP_CLASS}
                >
                  {group.hits.map((hit) => (
                    <Command.Item
                      key={hit.doc.id}
                      value={`${hit.doc.kind}-${hit.doc.id}`}
                      onSelect={() => go(searchHref(hit.doc))}
                      className={ITEM_CLASS}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          <HighlightedText text={hit.doc.title} query={deferredQuery} />
                        </span>
                        <SearchResultMeta doc={hit.doc} />
                      </span>
                      {typeof hit.doc.price === "number" && hit.doc.price > 0 && (
                        <span className="shrink-0 text-right">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            {t("from")}
                          </span>
                          <span className="block text-sm font-bold tabular-nums text-foreground">
                            ${hit.doc.price}
                          </span>
                        </span>
                      )}
                    </Command.Item>
                  ))}

                  {group.total > group.hits.length && (
                    <Command.Item
                      value={`more-${group.kind}`}
                      onSelect={() => seeAll(group.kind)}
                      className={ITEM_CLASS}
                    >
                      <span className="flex-1 truncate text-sm font-semibold text-primary">
                        {t("seeAllInGroup", {
                          count: group.total,
                          group: t(GROUP_LABEL_KEY[group.kind]),
                        })}
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden />
                    </Command.Item>
                  )}
                </Command.Group>
              ))}

            {hasQuery && !isLoading && status === "ready" && totalResults === 0 && (
              <div className="flex flex-col items-center px-6 pt-8 pb-6 text-center">
                <p className="text-[15px] font-bold text-foreground">
                  {t("emptyTitle", { query: query.trim() })}
                </p>
                <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
                  {t("emptyBody")}
                </p>
                <Command.Item
                  value="empty-contact"
                  onSelect={() => go("/contact")}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground data-[selected=true]:bg-primary/90"
                >
                  {t("emptyCta")}
                  <ArrowRight className="size-3.5" aria-hidden />
                </Command.Item>
              </div>
            )}
          </Command.List>

          {/* Keyboard hints are for keyboards: the ⌘K tip shows at `lg` and up
              only, and on the phone sheet the footer appears only once there
              is a query, for its "see all results" link. */}
          <div
            className={cn(
              "flex flex-none items-center justify-between gap-3 border-t bg-secondary/60 px-4 py-2.5 text-[11px] text-muted-foreground sm:px-5",
              !hasQuery && "max-sm:hidden",
            )}
          >
            <ul className="hidden items-center gap-4 sm:flex">
              <li className="flex items-center gap-1.5">
                <kbd className={KBD_CLASS}>↑</kbd>
                <kbd className={KBD_CLASS}>↓</kbd>
                {t("hintBrowse")}
              </li>
              <li className="flex items-center gap-1.5">
                <kbd className={KBD_CLASS}>↵</kbd>
                {t("hintOpen")}
              </li>
              <li className="flex items-center gap-1.5">
                <kbd className={KBD_CLASS}>esc</kbd>
                {t("hintClose")}
              </li>
            </ul>
            {hasQuery ? (
              <button
                type="button"
                onClick={() => seeAll()}
                className="ml-auto font-semibold text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {t("seeAllResults", { query: query.trim() })}
              </button>
            ) : (
              <span className="ml-auto max-lg:hidden">{t("hintTip")}</span>
            )}
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  )
}

const GROUP_CLASS =
  "px-0 pb-1 [&_[cmdk-group-heading]]:px-4 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.1em] [&_[cmdk-group-heading]]:text-muted-foreground sm:[&_[cmdk-group-heading]]:px-5"

const ITEM_CLASS =
  "flex cursor-pointer items-center gap-3.5 border-l-[3px] border-transparent px-4 py-2.5 outline-none data-[selected=true]:border-l-primary data-[selected=true]:bg-secondary sm:px-5 sm:py-2"

const KBD_CLASS = "rounded-md border bg-background px-1.5 py-0.5 text-[10.5px] font-bold"
