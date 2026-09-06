import { Compass } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { BRAND_NAME } from "@/lib/constants"

const brandName = BRAND_NAME

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: `Page Not Found | ${brandName}`,
    description: "The page you are looking for does not exist or has been moved.",
  }
}

/**
 * Root-level 404. Unlike every other page, this one renders under
 * `src/app/layout.tsx`, which only forwards `children` — the <html>/<body>
 * pair lives in `[locale]/layout.tsx` and is out of reach here. So this file
 * has to supply them itself, or any URL that misses the route tree throws
 * "Missing <html> and <body> tags in the root layout" instead of showing a 404.
 */
export default function NotFound() {
  return (
    <html lang="en">
      <body className="bg-background text-foreground antialiased">
        <main className="flex min-h-screen items-center justify-center px-4">
          <div className="mx-auto max-w-md text-center">
            <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-neutral-100">
              <Compass className="size-8 text-neutral-400" />
            </div>
            <h1 className="mt-6 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              You&apos;ve Drifted Off Course
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              The page you are looking for does not exist &mdash; it may have been moved or the link
              might be outdated. Let us help you find your way back to the bay.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" asChild>
                <Link href="/">Back to Homepage</Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href="/cruises">Browse Cruises</Link>
              </Button>
            </div>
          </div>
        </main>
      </body>
    </html>
  )
}
