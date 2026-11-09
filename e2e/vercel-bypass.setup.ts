import { request } from "@playwright/test"

/**
 * Protected Vercel previews: send the Protection Bypass for Automation secret
 * once, to the preview origin only, and ask Vercel to set its bypass cookie.
 * Tests then reuse that host-scoped cookie via storageState, so the secret is
 * never attached to third-party requests (Sanity CDN, fonts, analytics).
 */
export const BYPASS_STATE = "playwright/.auth/vercel-bypass.json"

export default async function globalSetup() {
  const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
  const baseURL = process.env.PLAYWRIGHT_BASE_URL
  if (!secret || !baseURL) return

  const ctx = await request.newContext({
    baseURL,
    extraHTTPHeaders: {
      "x-vercel-protection-bypass": secret,
      "x-vercel-set-bypass-cookie": "true",
    },
  })
  const res = await ctx.get("/")
  if (!res.ok()) throw new Error(`Vercel bypass failed: HTTP ${res.status()} for ${baseURL}`)
  await ctx.storageState({ path: BYPASS_STATE })
  await ctx.dispose()
}
