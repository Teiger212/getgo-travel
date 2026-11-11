/**
 * Deliberately failing test for #23: proves Vercel Deployment Checks holds a
 * production deploy whose `Lint, Typecheck, Test` check fails. The Vercel
 * build itself still succeeds. Removed by the next push.
 */
import { expect, it } from "vitest"

it("fails on purpose to prove the Deployment Checks gate (#23)", () => {
  expect("held").toBe("promoted")
})
