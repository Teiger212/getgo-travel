"use client"

import { Search as SearchIcon, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useRouter } from "@/i18n/navigation"

interface SearchPageFormProps {
  initialQuery: string
  /** Carried across a new search so the traveler keeps their filter. */
  type?: string
  sort?: string
}

export function SearchPageForm({ initialQuery, type, sort }: SearchPageFormProps) {
  const t = useTranslations("search")
  const router = useRouter()
  const [value, setValue] = useState(initialQuery)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const params = new URLSearchParams()
    const trimmed = value.trim()
    if (trimmed) params.set("q", trimmed)
    if (type) params.set("type", type)
    if (sort) params.set("sort", sort)
    router.push(`/search?${params.toString()}`)
  }

  return (
    <search className="mt-7 block max-w-2xl">
      <form onSubmit={submit} className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full border bg-background px-4 py-2.5 focus-within:ring-2 focus-within:ring-ring">
          <SearchIcon className="size-4 shrink-0 text-primary" aria-hidden />
          <input
            type="search"
            name="q"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={t("placeholder")}
            aria-label={t("dialogTitle")}
            className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
          />
          {value && (
            <button
              type="button"
              onClick={() => setValue("")}
              aria-label={t("clear")}
              className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <X className="size-3" />
            </button>
          )}
        </div>
        <Button type="submit" className="h-11 rounded-full px-6">
          {t("submit")}
        </Button>
      </form>
    </search>
  )
}
