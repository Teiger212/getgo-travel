import "../globals.css"
import type { Metadata, Viewport } from "next"
import { notFound } from "next/navigation"
import { auth, signOut } from "@/auth"

// Staff pages are per-request (session, VERCEL_ENV gate). Without this, a
// preview build prerenders /staff as a static 404, and rendering that 404 at
// runtime reads headers and crashes with a 500 (#29). Production hit the same
// error on routes without a page.
export const dynamic = "force-dynamic"

export const viewport: Viewport = { width: "device-width", initialScale: 1 }
export const metadata: Metadata = { robots: "noindex" }

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  // Preview deploys: /staff/* doesn't exist. Local dev (VERCEL_ENV undefined)
  // and production both proceed normally.
  if (process.env.VERCEL_ENV === "preview") {
    notFound()
  }

  const session = await auth()
  const userEmail = session?.user?.email

  return (
    // Browser extensions mutate <html>/<body> attributes before hydration (see [locale]/layout.tsx).
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3">
          <span className="text-sm font-medium text-neutral-900">Staff portal</span>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-neutral-600">{userEmail ?? "Local dev"}</span>
            {userEmail && (
              <form
                action={async () => {
                  "use server"
                  await signOut({ redirectTo: "/staff/signin" })
                }}
              >
                <button
                  type="submit"
                  className="rounded-md border border-neutral-200 px-3 py-1 text-neutral-700 hover:bg-neutral-50"
                >
                  Sign out
                </button>
              </form>
            )}
          </div>
        </header>
        {children}
      </body>
    </html>
  )
}
