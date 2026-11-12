/**
 * Quarantined E2E tests, excluded from runs until fixed or deleted. Emptied
 * 2026-11-12 (#15). A test that flakes twice within a week goes here with an
 * issue (second-strike policy, #19); remove its entry once it passes again.
 * playwright.config.ts turns this list into a grepInvert pattern.
 */
export const QUARANTINED: ReadonlyArray<{ file: string; title: string }> = []
