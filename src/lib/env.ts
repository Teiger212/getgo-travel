// Reads config that lives encrypted in `.env.production`. Only Vercel
// Production holds the dotenvx key (ADR-0002); every other build (previews,
// CI, E2E) gets the literal "encrypted:…" string, which is truthy and would
// pass a plain `if (process.env.X)` check.
//
// Client code must pass literal `process.env.NEXT_PUBLIC_*` reads in: Next only
// inlines those, so a dynamic `process.env[name]` lookup is empty in the browser.

/** The value, or undefined when it is missing, empty or not decrypted in this build. */
export function decrypted(value: string | undefined): string | undefined {
  if (!value || value.startsWith("encrypted:")) return undefined
  return value
}

/**
 * The value on Vercel Production only. Pass `VERCEL_ENV` on the server and
 * `NEXT_PUBLIC_VERCEL_ENV` in client code.
 */
export function productionOnly(
  value: string | undefined,
  vercelEnv: string | undefined,
): string | undefined {
  return vercelEnv === "production" ? decrypted(value) : undefined
}
