# GetGo Travel

Vietnam travel agency website. Ha Long Bay cruises, guided tours, and curated travel experiences across Vietnam.

**Core value:** Travelers discover, compare, and confidently choose the right Vietnam travel experience — positioned as a knowledgeable local friend, not a faceless booking engine.

@docs/DESIGN.md

## Stack (authoritative source: package.json)

Next.js 16 · React 19 · TypeScript 5 (strict) · Tailwind 4 · shadcn/ui · Sanity v5 · next-intl (5 locales) · Biome v2 · pnpm · dotenvx (encrypted env)

See `docs/ARCHITECTURE.md` for the full request flow, routing map, and component hierarchy.

## Commands

- `pnpm dev` — dev server (port 3000)
- `pnpm build` — production build (types + static pages)
- `pnpm exec tsc --noEmit` — type check only
- `pnpm typegen` — regenerate Sanity types (run after schema or query changes)
- `pnpm exec playwright test` — E2E tests
- `pnpm exec biome check --write` — safe autofix (never `--unsafe`)

## Hard rules — breaking these breaks the build or ships bugs

1. **Navigation:** import `Link`, `useRouter`, `usePathname` from `@/i18n/navigation`, never from `next/link` / `next/navigation`.
2. **Pages:** `setRequestLocale(locale)` before rendering, and use `export async function generateMetadata()` (never `export const metadata`).
3. **Routing:** the proxy is `src/proxy.ts`. Do NOT create `middleware.ts` — Next.js 16 renamed it.
4. **Dynamic routes:** `generateStaticParams()` must cross-product locales × slugs.
5. **Sanity fetch:** always `sanityFetch<T>()` from `src/sanity/lib/fetch.ts`, never raw `client.fetch`.
6. **Sanity queries:** use `coalesce()` translation fallback — no N+1 subqueries in lists.
7. **Sanity images:** `urlFor(asset).width(N).auto("format").quality(80)`. Cast LQIP as `string`.
8. **Sanity types:** prefix `Sanity*`, use `import type`. Run `pnpm typegen` after schema/query changes.
9. **Translations:** every key used with `useTranslations`/`getTranslations` must exist in all 5 `messages/{en,vi,zh,ko,ja}.json`.
10. **Dark mode:** forbidden. No `dark:` variants, no theme toggles in UI.

## CI/CD — how a push reaches travelers

Trunk-based, gated by Vercel ([ADR-0001](docs/adr/0001-trunk-based-delivery-gated-by-vercel-deployment-checks.md)). No secrets in GitHub or in non-production builds ([ADR-0002](docs/adr/0002-no-production-secrets-in-github-or-non-production-builds.md)). Detail and verification record: `docs/research/cicd-best-practice.md`.

- **Small changes push straight to `main`; larger ones go through a PR** so `/code-review` has a diff. PR CI is advisory (no branch protection on this plan), so check it's green before merging.
- **CI** (`.github/workflows/ci.yml`) runs on every push to `main` with **no path filters** — a skipped check would hold production forever. PRs that only touch markdown, `docs/` or `.claude/` skip it (workflow changes still run).
- **Gate:** Vercel builds every `main` push, then **Deployment Checks** hold it until the GitHub check **`Lint, Typecheck, Test`** passes. A red push stays staged and www keeps serving the previous deployment. Vercel matches the check by display name: renaming that job holds every deploy until the dashboard setting is updated. E2E runs on push but stays advisory, outside the gate: it reads live Sanity data, so a content edit could hold a code deploy (#28, not planned).
- **After promotion**, `post-deploy-smoke.yml` curls key pages on www (Vercel's `vercel.deployment.promoted` dispatch; Vercel→GitHub Deployments stay off). On failure it opens or comments on a **"Production smoke test failed"** issue assigned to the owner → rollback runbook below.
- **Secrets:** GitHub Actions holds none; CI builds with public values and a throwaway `AUTH_SECRET`. Previews don't get the production dotenvx key, so contact/shortlist email and Studio draft mode don't work there. Vercel doesn't build `dependabot/**` branches.
- **Install scripts are allow-listed.** `strictDepBuilds` fails any install where a dependency has an install script not listed in `allowBuilds` (`pnpm-workspace.yaml`). After `pnpm add`, review the script and list the package as `true` or `false`. pnpm refuses to resolve versions under 3 days old (`minimumReleaseAge`), including a manual `pnpm add` of a fresh security fix, which needs a `minimumReleaseAgeExclude` entry. Dependabot security PRs aren't delayed.
- **Actions are SHA-pinned and allow-listed** (#24). Every `uses:` is a full commit SHA with a `# vX.Y.Z` comment; the repo enforces it (`sha_pinning_required`) and only allows the five actions in use (`gh api repos/Teiger212/getgo-travel/actions/permissions/selected-actions`). Before adding a **new** action, add `owner/repo@*` to that list, or `Lint, Typecheck, Test` fails at startup and every production deploy stays held. Dependabot bumps of listed actions need nothing.
- **Dependabot PRs are merged by hand** once CI is green. No auto-merge: a `GITHUB_TOKEN` merge doesn't trigger CI, and a merge token would be a secret.
- **Staging** is an optional pre-flight for risky changes (ADR-0001), not a step every change takes.
  - **Use:** `git push -f origin <branch>:staging`, check https://getgo-travel-staging.vercel.app (behind Vercel login), then merge to `main`. A push that brings no new commit (e.g. `main`'s HEAD on a fresh `staging` branch) produced no build, so push the branch before it lands on `main`.
  - **Setup:** Vercel custom environment `staging` (tracks branch `staging`) with three variables: public Sanity id, dataset `staging`, and its own `AUTH_SECRET`. No production key, so contact/shortlist email, `/staff`, Sentry and GA are all off there (`VERCEL_ENV` is `preview`).
  - Use that domain, not the automatic `getgo-travel-env-staging-…` alias: the alias returns 502 `DNS_HOSTNAME_NOT_FOUND` on every page next-intl rewrites (`/`, `/cruises`). Custom environments get no `git-<branch>` alias.
- Git hooks (pre-commit: Biome autofix on staged files; pre-push: `tsc` + Biome errors) are advisory — `--no-verify` skips them. CI is the backstop.

### Rollback runbook

Production broken (smoke-failure issue, error reports, a traveler)? Roll back first, fix second. Team scope: `teiger212s-projects`, project `getgo-travel` (`prj_ysA4I39TvySCbQQjSqeHd9d8sRWj`; named `getgo-travel-blej` until 2026-11-11).

1. **Find the last good deployment:** `vercel ls getgo-travel --environment production --scope teiger212s-projects`.
2. **Roll back** (instant, no rebuild): `vercel rollback <last-good-url> --scope teiger212s-projects`, or dashboard → Deployments → ⋯ → Instant Rollback. Any deployment that was previously live in production is eligible, within retention (30 days, last 10 kept; older ones return 410 until restored).
3. **Verify** www serves it: `vercel rollback status getgo-travel --scope teiger212s-projects`, then load the broken page. A rollback does not trigger Post-Deploy Smoke, so check the pages yourself.
4. **Fix forward on `main`** (revert or fix). CI runs and Vercel builds it, but **it will not go live**: a rollback turns off auto-assignment of the production domains.
5. **Promote the fix** once `Lint, Typecheck, Test` is green: `vercel promote <fixed-deployment-url> --scope teiger212s-projects`. This turns auto-assignment back on. **Skip it and every later push to `main` silently stays staged.**
6. Close the smoke-failure issue.

- Sanity content isn't rolled back by any of this — revert bad content in Studio's document history.
- A check stuck pending (not failing) on a fix you need live: dashboard → the deployment → **Force Promote**.

## Content rules

- "Ha Long" (two words, both capitalized) — never "Halong" or "Ha long"
- "travelers" or "guests" — never "tourists" or "customers"
- No "avoid scams" / "scam-free" framing — clean design + concrete proof instead
- No claims founders personally answer inquiries — use "our team"
- **Never mention or link competitors** — no other agency, tour operator, OTA or cruise-booking site by name, brand or URL, in site copy, translations or Sanity content. **One exception:** a product we resell that a competitor operates (e.g. the Escape Sails day cruise, run by Vietnam Escape Tours) may name that operator and its boat, as plain facts on that product only — never a link, never praise or "book with them", never on other pages. List such products in `OPERATED_BY_COMPETITOR` in `scripts/audit-competitor-mentions.ts`. Imported or scraped copy must be rewritten, not pasted. Check Sanity with `pnpm exec tsx scripts/audit-competitor-mentions.ts`; add newly found competitors to its list.
- Homepage H1 is `hero.tagline` ("Discover Vietnam Your Way"), rendered once at every width — any rebrand requires rewriting it in all 5 locales

## Asset rules

- Production images go under `/public/images/`. Never drop images at repo root (`.gitignore` enforces `/*.png`, `/*.jpg` as a safety net — the convention comes first).
- Full-bleed photography needs a master at 2x the widest CSS width it is painted at — **2560px for listing banners, 2880px for the hero**. `next/image` only scales *down*, so a small source caps the whole srcset and no component tuning can recover the sharpness. Export the master at that width before dropping it in `/public/images/`.
- Import banners statically (`import banner from "@public/images/x.jpg"`) rather than passing a URL string — that is what gives next/image the intrinsic size and a generated `blurDataURL`.
- Never run `git add -A` or `git add .` blindly. Use explicit file paths.

## Project capabilities — what's already built, don't rediscover

### Custom agents (`.claude/agents/`)

- **`sanity-query-writer`** — writes/reviews GROQ queries and mappers; enforces coalesce, image pipeline, typegen.
- **`i18n-enforcer`** — scans for forbidden imports, missing `setRequestLocale`, wrong metadata, translation key parity.
- **`content-linter`** — terminology ("Ha Long", "travelers"), dark-mode bans, AI-slop tells.
- **`ceo`** / **`cmo`** / **`cto`** — strategic/marketing/technical judgment (advisors, not doers).

Claude auto-routes to these based on their descriptions; invoke explicitly when needed.

### Custom skills (`.claude/skills/`)

- **`getgo-review`** — project-specific review checklist. Run alongside `/review` / `/qa` / before `/ship`.
- **`next-best-practices`**, **`sanity-best-practices`**, **`seo-aeo-best-practices`** — domain references, loaded progressively via description match.

### Brand and contact values

Brand name and default email are constants in `src/lib/constants.ts` (`BRAND_NAME`, `BRAND_EMAIL`) — import them, don't retype the strings. Contact phone and email come from Sanity site settings (`contactPhone` / `contactEmail`), falling back to those defaults via `resolveSiteContact()` in `src/lib/site-contact.ts` (top contact strip and phone tab bar).

### Staff routes + Auth.js

`/staff/*` is gated by Auth.js (`src/proxy.ts` enforces session in production, 404 in preview, open locally). Sign-in flow lives at `/staff/signin`. Not part of the locale tree — never wrap in `[locale]`.

### Directories

- `reports/` — gitignored. Safe landing zone for audit output, daily UI reports, scratch analysis.
- `docs/agents/` — config the Matt Pocock skills read (issue tracker, labels, domain docs).
- `.claude/worktrees/agent-*/` — parallel feature branches (verify CWD before git/file commands).

## Agent skills

### Issue tracker

GitHub Issues on `Teiger212/getgo-travel`, via `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at repo root. See `docs/agents/domain.md`.

## Workflow (Matt Pocock skills)

Work flows through the `mattpocock-skills` plugin. Issues live on GitHub (see Agent skills above).

- `/grill-with-docs` — start here for any idea or change; sharpens it and records terms in `GLOSSARY.md` / decisions in `docs/adr/`
- `/to-spec` → `/to-tickets` — multi-session work: spec, then tracer-bullet GitHub issues with blocking edges
- `/implement` (one ticket, `/clear` between) or `/implement-spec` (whole spec) — builds via `/tdd`, closes with `/code-review`
- `/diagnosing-bugs` — hard bugs; `/triage` — incoming issues you didn't write
- `/pr` — PR bodies; `/wizard` — steps only a human can do (dashboards, secrets)
- `/retro` — after a build, especially one that went sideways
- Not sure which? `/ask-matt`

## Git worktrees

Feature branches may run under `.claude/worktrees/agent-*/`. When working in one:
- Verify CWD — default is main repo, not worktree
- Use absolute paths for file operations
- Dev server must start from the worktree directory
- Restart dev server after changing module-level constants (Turbopack caches them)

## Failure meta-prompt (compound improvement)

**When you make a mistake and I correct it, before moving on propose one of:**
- (a) a memory entry to save,
- (b) an edit to this `CLAUDE.md`,
- (c) an update to the relevant agent (`.claude/agents/*.md`) or skill (`.claude/skills/*/SKILL.md`).

Don't just fix — codify so the trap doesn't recur. Skip this if the fix is a one-off (e.g. a typo).
