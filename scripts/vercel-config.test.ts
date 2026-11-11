/**
 * Guards vercel.json: git.deploymentEnabled (ADR-0002, issue #20) and the
 * absence of an ignoreCommand (#23).
 * Tests run with: pnpm exec vitest run scripts/vercel-config.test.ts
 *
 * Vercel must never build dependabot/** branches: dependency-update builds run
 * third-party code, and Vercel has no fork-style secret withholding. The glob
 * must be `**` — `dependabot/*` misses dependabot/npm_and_yarn/<name>.
 * node:path matchesGlob approximates Vercel's minimatch; the throwaway-branch
 * check in #20 is the real proof.
 */
import { readFileSync } from "node:fs"
import { matchesGlob } from "node:path"
import { describe, expect, it } from "vitest"

const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8")) as {
  ignoreCommand?: string
  git?: { deploymentEnabled?: Record<string, boolean> }
}
const rules = config.git?.deploymentEnabled ?? {}

// Vercel: a branch deploys if any matching rule is true; unmatched branches deploy.
const deploysBranch = (branch: string) => {
  const matched = Object.entries(rules).filter(([glob]) => matchesGlob(branch, glob))
  return matched.length === 0 || matched.some(([, enabled]) => enabled)
}

describe("vercel.json git.deploymentEnabled", () => {
  it.each([
    "dependabot/npm_and_yarn/prod-deps-8ac8e2d4ff",
    "dependabot/npm_and_yarn/types/node-26.6.6",
    "dependabot/github_actions/actions-c73989fc32",
  ])("skips %s", (branch) => {
    expect(deploysBranch(branch)).toBe(false)
  })

  it.each([
    "main",
    "feat/preview-isolation",
    "dependabot-not-a-bot-branch",
  ])("still deploys %s", (branch) => {
    expect(deploysBranch(branch)).toBe(true)
  })
})

// The old ignore script never skipped anything: its merge-base lookup failed in
// Vercel's shallow clone (#23). Branch-level skipping lives in deploymentEnabled.
describe("vercel.json ignoreCommand", () => {
  it("is not set", () => {
    expect(config.ignoreCommand).toBeUndefined()
  })
})
