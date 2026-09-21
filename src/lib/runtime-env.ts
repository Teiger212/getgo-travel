/**
 * Read a server-only env var, rejecting values that never got decrypted.
 *
 * `.env.production` is committed in dotenvx-encrypted form. `pnpm start`
 * decrypts it, but Vercel serves the build output directly and Next.js loads
 * the file itself — so on a host where the plaintext value was not provided
 * through the platform's own env vars, `process.env.X` is the literal
 * `"encrypted:..."` ciphertext rather than the value.
 *
 * Returning undefined lets call sites take their existing "not configured"
 * path instead of handing ciphertext to a client constructor.
 */
export function serverEnv(name: string): string | undefined {
  const value = process.env[name]
  if (!value) return undefined
  if (value.startsWith("encrypted:")) {
    console.error(
      `[env] ${name} is still dotenvx-encrypted at runtime. Set the plaintext value in the hosting platform's environment variables.`,
    )
    return undefined
  }
  return value
}
