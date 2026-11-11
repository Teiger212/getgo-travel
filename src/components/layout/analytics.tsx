import Script from "next/script"
import { productionOnly } from "@/lib/env"

// Production only: previews and CI read the undecrypted ID, and must not
// count visits against the production property anyway.
const GA_ID = productionOnly(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID, process.env.VERCEL_ENV)

export function GoogleAnalytics() {
  if (!GA_ID) return null

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_ID}', {
            page_path: window.location.pathname,
          });
        `}
      </Script>
    </>
  )
}
