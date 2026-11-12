import { Fragment, type ReactNode } from "react"

interface SkeletonGridProps {
  /** How many placeholder items to render. */
  count: number
  /** The grid's own classes: columns and gaps differ per page. */
  className: string
  /** One placeholder item, repeated `count` times. */
  children: ReactNode
}

/** A loading grid: the same placeholder item, `count` times. */
export function SkeletonGrid({ count, className, children }: SkeletonGridProps) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: identical placeholders in a fixed-length list
        <Fragment key={i}>{children}</Fragment>
      ))}
    </div>
  )
}
