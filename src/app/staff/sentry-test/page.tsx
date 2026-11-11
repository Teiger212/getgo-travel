import type { Metadata } from "next"
import { ThrowButton } from "./throw-button"

export const metadata: Metadata = {
  robots: "noindex",
  title: "Sentry test",
}

// Staff-only check that production errors reach Sentry with source-mapped
// stack traces (#21). Lives under /staff so the proxy's auth gate covers it.
export default function SentryTestPage() {
  return (
    <main className="min-h-screen bg-neutral-50 px-4 py-10">
      <div className="mx-auto max-w-lg">
        <h1 className="text-2xl font-semibold text-neutral-900">Sentry test</h1>
        <p className="mt-1 mb-8 text-sm text-neutral-500">
          Throws an error in the browser. It should appear in Sentry within a minute, with a stack
          trace pointing at <code>throw-button.tsx</code>.
        </p>
        <ThrowButton />
      </div>
    </main>
  )
}
