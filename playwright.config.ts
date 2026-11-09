import { defineConfig, devices } from "@playwright/test"
import { BYPASS_STATE } from "./e2e/vercel-bypass.setup"

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/vercel-bypass.setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 4 : undefined,
  reporter: "list",
  timeout: 30_000,

  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    // Protected Vercel previews: reuse the host-scoped bypass cookie from
    // e2e/vercel-bypass.setup.ts instead of sending the secret on every request.
    ...(process.env.VERCEL_AUTOMATION_BYPASS_SECRET ? { storageState: BYPASS_STATE } : {}),
    trace: "on-first-retry",
    contextOptions: {
      reducedMotion: "reduce",
    },
  },

  projects: [
    {
      name: "Desktop Chrome",
      use: { ...devices["Desktop Chrome"] },
    },
  ],

  // Only spin up a local server when not running against an external URL
  ...(process.env.PLAYWRIGHT_BASE_URL
    ? {}
    : {
        webServer: {
          command: process.env.CI ? "pnpm start" : "pnpm dev",
          port: 3000,
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
        },
      }),
})
