import { Suspense } from "react"
import { MotionProvider } from "@/components/animations/motion-provider"
import { Footer } from "@/components/layout/footer"
import { Header } from "@/components/layout/header"
import { MobileTabBar } from "@/components/layout/mobile-tab-bar"
import { TopBar } from "@/components/layout/top-bar"
import { ShortlistLandingTracker } from "@/components/shortlist/shortlist-landing-tracker"

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <MotionProvider>
      <Header topBar={<TopBar />} />
      {/* Offset = nav (64px) + contact strip (36px, sm and up only). */}
      <div className="pt-16 sm:pt-25">{children}</div>
      <Footer />
      <MobileTabBar />
      {/* Fires `shortlist_email_click` when landing URL carries utm_source=shortlist. */}
      <Suspense fallback={null}>
        <ShortlistLandingTracker />
      </Suspense>
    </MotionProvider>
  )
}
