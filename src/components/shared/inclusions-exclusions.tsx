import { CircleCheck, CircleX, Info } from "lucide-react"
import { contentLines } from "@/lib/product-content"
import { cn } from "@/lib/utils"

interface InclusionsExclusionsProps {
  includes?: string[] | null
  excludes?: string[] | null
  includesLabel: string
  excludesLabel: string
  /** Short practical lines shown after "Not included". Hidden when empty. */
  importantInfo?: (string | null)[] | null
  importantInfoLabel?: string
  /** Section title above the panel. Omit to render the panel on its own. */
  heading?: string
  /** One-line reassurance under the heading. */
  description?: string
}

function ItemList({
  items,
  label,
  tone,
}: {
  items: string[]
  label: string
  tone: "included" | "excluded"
}) {
  const Icon = tone === "included" ? CircleCheck : CircleX
  const iconClass = tone === "included" ? "text-emerald-600" : "text-red-500"

  return (
    <div>
      <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
        <Icon className={cn("size-6 shrink-0", iconClass)} strokeWidth={1.75} aria-hidden="true" />
        {label}
      </h3>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2.5 text-sm text-foreground">
            <Icon
              className={cn("mt-px size-4 shrink-0", iconClass)}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function InclusionsExclusions({
  includes,
  excludes,
  includesLabel,
  excludesLabel,
  importantInfo,
  importantInfoLabel,
  heading,
  description,
}: InclusionsExclusionsProps) {
  const included = contentLines(includes)
  const excluded = contentLines(excludes)
  const important = contentLines(importantInfo)
  const hasLists = included.length > 0 || excluded.length > 0

  if (!hasLists && important.length === 0) return null

  return (
    <div>
      {heading && (
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">{heading}</h2>
      )}
      {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}

      {hasLists && (
        <div
          className={cn("grid gap-8 sm:grid-cols-2 sm:gap-12", (heading || description) && "mt-6")}
        >
          {included.length > 0 && (
            <ItemList items={included} label={includesLabel} tone="included" />
          )}
          {excluded.length > 0 && (
            // Rule between the columns only once they sit side by side.
            <div className={cn(included.length > 0 && "sm:border-l sm:border-border/60 sm:pl-12")}>
              <ItemList items={excluded} label={excludesLabel} tone="excluded" />
            </div>
          )}
        </div>
      )}

      {important.length > 0 && (
        <div
          className={cn(
            hasLists ? "mt-8 border-t border-border/60 pt-7" : (heading || description) && "mt-6",
          )}
        >
          <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <Info className="size-6 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
            {importantInfoLabel}
          </h3>
          <ul className="mt-4 space-y-3">
            {important.map((line) => (
              <li key={line} className="flex items-start gap-2.5 text-sm text-foreground">
                <span
                  className="mt-[7px] size-1.5 shrink-0 rounded-full bg-primary/50"
                  aria-hidden="true"
                />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
