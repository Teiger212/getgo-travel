/**
 * Guards against dotenvx ciphertext reaching runtime consumers.
 *
 * `.env.production` is committed in dotenvx-encrypted form. `pnpm start`
 * decrypts it, but Vercel serves the build output directly and Next.js loads
 * the file itself — so unless the plaintext value is provided through the
 * hosting platform's own environment variables, `process.env.X` holds the
 * literal `"encrypted:..."` ciphertext rather than the value.
 *
 * Treating ciphertext as absent lets call sites take their existing
 * "not configured" path instead of handing it to Resend, Upstash or Sanity.
 */

const ENCRYPTED_PREFIX = "encrypted:"

type EnvLike = Record<string, string | undefined>

/** Server-only env vars that must never be ciphertext in a running deployment. */
const REQUIRED_PLAINTEXT = [
  "SANITY_API_TOKEN",
  "SANITY_REVALIDATE_SECRET",
  "RESEND_API_KEY",
  "RESEND_FROM_EMAIL",
  "RESEND_FROM_NAME",
  "CONTACT_TO_EMAIL",
  "CONTACT_INBOX_EMAIL",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "AUTH_SECRET",
] as const

export function isEncrypted(value: string | undefined): boolean {
  return typeof value === "string" && value.startsWith(ENCRYPTED_PREFIX)
}

/** Read `name` from an env-like object, treating ciphertext as unset. */
export function readEnv(env: EnvLike, name: string): string | undefined {
  const value = env[name]
  if (!value) return undefined
  if (isEncrypted(value)) {
    console.error(
      `[env] ${name} is still dotenvx-encrypted at runtime. Set the plaintext value in the hosting platform's environment variables.`,
    )
    return undefined
  }
  return value
}

/** `readEnv` bound to `process.env`. */
export function serverEnv(name: string): string | undefined {
  return readEnv(process.env, name)
}

/**
 * Names of vars that are present but still encrypted. Empty and unset vars are
 * not reported — a deployment may legitimately leave optional integrations off.
 */
export function findEncryptedEnvVars(env: EnvLike = process.env): string[] {
  return REQUIRED_PLAINTEXT.filter((name) => isEncrypted(env[name]))
}
