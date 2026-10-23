"use client"

import dynamic from "next/dynamic"
import config from "../../../../sanity.config"

// Studio touches `window` while building its auth store, so it must never
// render on the server — even a "use client" page is pre-rendered by Next.
const NextStudio = dynamic(() => import("next-sanity/studio").then((m) => m.NextStudio), {
  ssr: false,
})

export default function StudioPage() {
  return <NextStudio config={config} />
}
