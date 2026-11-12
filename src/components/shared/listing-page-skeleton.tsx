import { Skeleton } from "@/components/ui/skeleton"

interface ListingPageSkeletonProps {
  /**
   * `banded` mirrors the parchment header + top filter toolbar catalogue layout.
   * `banner` adds the full-bleed photo header and the filter card that floats
   * up over it (/cruises, /tours).
   */
  variant?: "sidebar" | "banded" | "banner"
}

export function ListingPageSkeleton({ variant = "sidebar" }: ListingPageSkeletonProps) {
  if (variant === "banner") {
    return (
      <div className="pb-6 sm:pb-9">
        {/* Stands in for the photograph + parchment wash, at the banner's own height. */}
        <div className="relative isolate overflow-hidden bg-[#f5f0e8] lg:min-h-[540px]">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9 lg:px-8 lg:pb-28">
            <Skeleton className="mb-6 h-4 w-40 bg-black/5" />

            <div className="max-w-3xl lg:max-w-xl">
              <Skeleton className="h-3.5 w-44 bg-black/5" />
              <Skeleton className="mt-4 h-11 w-full max-w-sm bg-black/5" />
              <Skeleton className="mt-3 h-11 w-2/3 max-w-xs bg-black/5" />
              <Skeleton className="mt-5 h-5 w-full bg-black/5" />
              <Skeleton className="mt-2 h-5 w-full bg-black/5" />
              <Skeleton className="mt-2 h-5 w-2/3 bg-black/5" />
              {/* headerAction link */}
              <Skeleton className="mt-6 h-5 w-56 bg-black/5" />
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Floating filter card, pulled up over the banner exactly as the real toolbar is. */}
          <div className="mt-8 lg:-mt-20">
            <div className="relative z-10 hidden rounded-2xl border border-border/60 bg-background px-5 shadow-[0_1px_2px_rgba(19,78,74,0.08),0_8px_16px_-8px_rgba(19,78,74,0.20),0_24px_50px_-20px_rgba(19,78,74,0.45)] lg:mx-auto lg:block lg:w-3/4">
              <div className="flex flex-wrap items-center justify-center gap-4 py-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 min-w-36 flex-1 rounded-full" />
                ))}
                <Skeleton className="h-12 w-56 rounded-md" />
              </div>
            </div>

            <div className="flex gap-2 lg:hidden">
              <Skeleton className="h-11 flex-1 rounded-md" />
              <Skeleton className="h-11 flex-1 rounded-md" />
            </div>
          </div>

          <Skeleton className="mt-8 h-64 w-full rounded-xl lg:mt-10" />

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:mt-10 lg:grid-cols-3 lg:gap-7 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length skeleton, never reorders
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (variant === "banded") {
    return (
      <div className="pb-6 sm:pb-9">
        <div className="border-b border-border/60 bg-[#f5f0e8]">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
            <Skeleton className="mb-6 h-4 w-40 bg-black/5" />
            <Skeleton className="h-3.5 w-44 bg-black/5" />
            <Skeleton className="mt-4 h-11 w-80 bg-black/5" />
            <Skeleton className="mt-5 h-5 w-full max-w-xl bg-black/5" />
            <Skeleton className="mt-2 h-5 w-2/3 max-w-md bg-black/5" />
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mt-8 flex flex-wrap items-center gap-2 border-b border-border py-4 lg:mt-10">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-11 w-28 rounded-full" />
            ))}
            <Skeleton className="ml-auto h-11 w-52 rounded-md" />
          </div>

          <Skeleton className="mt-8 h-64 w-full rounded-xl lg:mt-10" />

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:mt-10 lg:grid-cols-3 lg:gap-7 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length skeleton, never reorders
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="py-6 sm:py-9">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Skeleton className="mb-6 h-4 w-40" />

        <Skeleton className="h-10 w-72" />
        <Skeleton className="mt-4 h-5 w-full max-w-xl" />
        <Skeleton className="mt-2 h-5 w-2/3 max-w-md" />

        <div className="mt-8 lg:grid lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8">
          <aside className="hidden space-y-6 lg:block">
            <Skeleton className="h-9 w-full rounded-md" />
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-2.5">
                <Skeleton className="h-5 w-28" />
                {[1, 2, 3].map((j) => (
                  <div key={j} className="flex items-center gap-2 pl-1">
                    <Skeleton className="h-4 w-4 rounded-sm" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                ))}
              </div>
            ))}
          </aside>

          <div className="space-y-6">
            <div className="flex gap-2 lg:hidden">
              <Skeleton className="h-9 flex-1 rounded-md" />
              <Skeleton className="h-9 w-28 rounded-md" />
            </div>

            <Skeleton className="h-52 w-full rounded-xl" />

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length skeleton, never reorders
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
