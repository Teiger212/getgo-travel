import { defineConfig, devices } from "@playwright/test"
import { QUARANTINED } from "./e2e/quarantine"

export default defineConfig({
  testDir: "./e2e",
  // Stale specs tracked in #15 — see e2e/quarantine.ts.
  grepInvert: QUARANTINED.length
    ? new RegExp(QUARANTINED.map((q) => q.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"))
    : undefined,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // One worker per core: GitHub's private-repo runners have 2 vCPUs, which the
  // workers share with `next start`. At 4, slow runners starved the server and
  // hydration, and those runs flaked (#46).
  workers: process.env.CI ? 2 : undefined,
  reporter: "list",
  timeout: 30_000,

  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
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
