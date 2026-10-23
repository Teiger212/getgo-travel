import type { Metadata } from "next"

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
  title: "GetGo Studio",
}

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    // Browser extensions mutate <html>/<body> attributes before hydration (see [locale]/layout.tsx).
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}
