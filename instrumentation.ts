import * as Sentry from "@sentry/nextjs"

/**
 * Next.js instrumentation hook — runs once per server / edge runtime boot.
 * Dispatches to runtime-specific Sentry config files so each can stay lean.
 *   https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config")

    // Fail loudly at boot rather than when a traveler submits a form: on a host
    // that serves the build output directly (Vercel), `pnpm start` never runs,
    // so nothing decrypts the committed `.env.production` and Next.js loads the
    // ciphertext verbatim. The plaintext must come from the platform's own
    // environment variables.
    const { findEncryptedEnvVars } = await import("./src/lib/runtime-env")
    const encrypted = findEncryptedEnvVars()
    if (encrypted.length > 0) {
      const message = `[env] ${encrypted.length} env var(s) are still dotenvx-encrypted at runtime: ${encrypted.join(", ")}. Set their plaintext values in the hosting platform's environment variables.`
      console.error(message)
      Sentry.captureMessage(message, "error")
    }
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config")
  }
}

// Automatically capture all unhandled server-side request errors (App Router
// route handlers, server actions, server components). Requires @sentry/nextjs
// >= 8.28.0.
export const onRequestError = Sentry.captureRequestError
