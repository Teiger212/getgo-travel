import { Suspense } from "react"
import { MotionProvider } from "@/components/animations/motion-provider"
import { Footer } from "@/components/layout/footer"
import { Header } from "@/components/layout/header"
import { MobileTabBar } from "@/components/layout/mobile-tab-bar"
import { TopBar } from "@/components/layout/top-bar"
import { SearchProvider } from "@/components/search/search-provider"
import { ShortlistLandingTracker } from "@/components/shortlist/shortlist-landing-tracker"

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <MotionProvider>
      {/* One search palette for the header icon, the phone search fields and ⌘K. */}
      <SearchProvider>
        <Header topBar={<TopBar />} />
        {/* The offset for the fixed header is a spacer rendered by `Header` itself. */}
        {children}
        <Footer />
        <MobileTabBar />
      </SearchProvider>
      {/* Fires `shortlist_email_click` when landing URL carries utm_source=shortlist. */}
      <Suspense fallback={null}>
        <ShortlistLandingTracker />
      </Suspense>
    </MotionProvider>
  )
}
