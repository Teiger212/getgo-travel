import * as Sentry from "@sentry/nextjs"
import { productionOnly } from "./src/lib/env"

/**
 * Sentry edge runtime config.
 *
 * Loaded by instrumentation.ts when NEXT_RUNTIME === "edge" — runs for
 * middleware/proxy (next-intl's proxy.ts) and any edge route handlers.
 * Edge runtime is a subset of Node, so we keep this config minimal.
 */
// Production only: previews and CI read the undecrypted DSN.
const dsn = productionOnly(process.env.NEXT_PUBLIC_SENTRY_DSN, process.env.VERCEL_ENV)

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV,
    release: process.env.VERCEL_GIT_COMMIT_SHA,

    tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,
    sendDefaultPii: true,
    enableLogs: true,

    ignoreErrors: ["NEXT_NOT_FOUND", "NEXT_REDIRECT"],
  })
}
