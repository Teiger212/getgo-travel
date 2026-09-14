import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface SectionHeadingProps {
  icon: LucideIcon
  title: string
  subtitle: string
  /** Warm-sand chip instead of the default brand tint (optional section). */
  tone?: "brand" | "warm"
  className?: string
  children?: ReactNode
}

/**
 * Icon chip + title + subtitle. Chunking a ten-field form into three small
 * asks is what keeps perceived effort low, so each section carries the same
 * header shape and the sections are divided by hairlines — never nested cards.
 */
export function SectionHeading({
  icon: Icon,
  title,
  subtitle,
  tone = "brand",
  className,
  children,
}: SectionHeadingProps) {
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <span
        aria-hidden
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-[9px]",
          tone === "warm" ? "bg-warm-sand text-golden-hour" : "bg-primary/10 text-primary-strong",
        )}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold leading-tight text-foreground">{title}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{subtitle}</span>
      </span>
      {children}
    </div>
  )
}

/** One form section: hairline-separated band inside the single form card. */
export function FormSection({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("border-b border-border/50 px-5 py-5 sm:px-8", className)}>{children}</div>
  )
}
