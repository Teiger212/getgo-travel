# CI/CD Best-Practice Gap Analysis

**Question:** Where does this repo's CI/CD fall short of best practice, and what is proportionate for a solo-run marketing site on Vercel Pro and the GitHub Free plan?
**Researched:** 2026-11-09
**Confidence:** HIGH on current state, which was observed through `gh`, `vercel api` and local commands. HIGH on vendor facts, which come from primary docs. MEDIUM where it says **verify**: the docs don't cover that point and nothing was tested.

Primary sources only. Everything was read-only: no setting, secret value or repo file was touched apart from this doc. It builds on the decisions already made in `e2e-in-ci.md` (secretless local-build E2E on PRs, dispatch-triggered prod smoke) and on `preview-secret-isolation.md` (Steps 1–3), and does not reopen them.

---

## Snapshot (verified 2026-11-09)

| Area | Observed | Evidence |
|---|---|---|
| CI trigger | `ci.yml` runs on **`pull_request` only**. Direct pushes to `main`, which are how almost all human changes land, get **no CI at all**. The only gate is the `pre-push` hook (`tsc` + biome errors), and `--no-verify` skips it. | `.github/workflows/ci.yml`, `.husky/pre-push` |
| CI health | **Red.** PR #2 (prod-deps, still on Playwright 1.60) fails at `playwright install` with "Playwright does not support chromium on ubuntu26.04-x64". PR #13 (dev-deps, which includes Playwright 1.60→1.65) gets past install, then has 2 failed and 2 flaky tests *outside* quarantine (55 passed). That could be drift or a regression from the bump; it has not been triaged. The `ubuntu-24.04` pin went in as `234cbc5` and was reverted in `a202785`; the revert gives no reason. | `gh run view 42653918028` (#2), `42652093893` (#13) |
| Quarantine | 36 entries in `e2e/quarantine.ts`, tracked in #15. | file |
| Prod smoke | **Works.** The dispatch-triggered runs at 16:33 and 16:35 executed every step and passed. This settles e2e-in-ci open question 1: dispatch fires while `createDeployments` is disabled. | `gh run view` |
| Dead cache job | `playwright-cache-warm.yml` warms `~/.cache/ms-playwright`, but `ci.yml` never restores it. Nothing builds Next on `main`, so the `.next/cache` restore-keys in PRs never hit. | both workflows |
| Node | CI runs 22, Vercel runs `24.x`, local is 24.14. There is no `engines`, `.nvmrc` or `node-version-file`. Dependabot proposes `@types/node` 26 (PR #4). | `ci.yml`, `vercel api /v9/projects` |
| GitHub security | Dependabot **alerts are disabled** and security updates are off. Secret scanning is disabled. Branch protection and rulesets return 403 ("Upgrade to GitHub Pro or make this repository public"). The Actions token defaults to `read`. `allowed_actions: all`, `sha_pinning_required: false`. Actions are pinned by tag. *(Fixed 2026-11-11, #24: see the update below.)* A leftover GitHub `Preview` environment exists. | `gh api` |
| Known vulns | `pnpm audit --prod` reports 10 critical and 74 high advisories, including `next`, `next-auth`/`@auth/core`, `@sentry/nextjs` and `tar`. These are advisory × path counts, not reachability. The grouped prod-deps PR #2 bumps `next` 16.2.6→16.4.5. Its body does not visibly include `next-auth`, `@auth/core`, `@sentry/nextjs` or `tar`, which is what security updates are for. | local `pnpm audit`, `gh pr view 2` |
| pnpm build allowlist | There are two lists. `package.json` `pnpm.onlyBuiltDependencies` has 4 entries; `pnpm-workspace.yaml` has 6. **Likely** the package.json list wins, but the evidence conflicts. For: `node_modules/.modules.yaml` (written after the workspace file) still lists `msw` under `ignoredBuilds`, and the `ignored-builds` hint points at `package.json`. Against: `pnpm config get` returns the 6-entry list, and `@biomejs/biome` isn't ignored. This is the probable cause of the "msw ignored" puzzle in preview-secret-isolation.md. | local `pnpm ignored-builds`, `.modules.yaml` |
| Vercel | Production branch `main`. `autoAssignCustomDomains: true`. Protection `all_except_custom_domains`. No rolling release. Retention is 30 days, keep 10. 0 of 1 custom environments used. Team env policy is `default`, so "Require Separate Values" is off. The prod dotenvx key still targets **Preview** too. | `vercel api` |
| Observability | Sentry is **inert in production**: no DSN or `SENTRY_*` anywhere (#10). The smoke workflow comment says OG rendering is "covered by Sentry", which is not true today. Web Analytics is off. | `.env.production` key names, `sentry.*.config.ts`, #10 |
| People | Every commit since 2026-11-09 is the owner's. Through 2026-10-23, Nhu Canh/nupagachi merged PRs #33–#43, from before the migration. | `git log` |

---

## 1. Branching and release flow

**Best practice.**
- DORA trunk-based development: "three or fewer active branches", "merge branches to trunk at least once a day", "don't have code freezes" ([DORA TBD](https://dora.dev/capabilities/trunk-based-development/)).
- DORA finds heavyweight approval hurts delivery performance. "Change approvals are best implemented through peer review during the development process" ([DORA change approval](https://dora.dev/capabilities/streamlining-change-approval/)).
- OWASP CICD-SEC-1: "Configure branch protection rules on branches hosting code which is used in production" ([OWASP SEC-1](https://owasp.github.io/www-project-top-10-ci-cd-security-risks/CICD-SEC-01-Insufficient-Flow-Control-Mechanisms)).

**Gap.** The flow is already trunk-based, which is good. What's missing is any automated check between a push and production.

**Vercel levers** (all on Pro):
- **Deployment Checks:** "Vercel will hold each production deployment until all required checks pass before assigning it to your custom production domains". It reads GitHub check runs and commit statuses ([Deployment Checks](https://vercel.com/docs/deployment-checks)). This is the only merge-independent "required check" available to a private repo on GitHub Free.
- **Instant Rollback:** on Pro, "all deployments previously aliased to a production domain are eligible". After a rollback, "new pushes to your production branch won't replace the rolled-back deployment" until you promote again ([Instant Rollback](https://vercel.com/docs/instant-rollback)).
- **Rolling Releases:** Pro, one project, a % traffic split ([Rolling Releases](https://vercel.com/docs/rolling-releases)). **Overkill** for a low-traffic marketing site.
- **Custom environment:** Pro allows 1. It has its own branch tracking, domain and variables ([Environments](https://vercel.com/docs/deployments/environments#custom-environments)).
- **Promotion is not artifact promotion.** Promoting a preview or custom-environment deployment means "Vercel rebuilds the deployment with your Production environment variables" (same page, FAQ). Testing on `staging` therefore does not certify the exact bytes that ship.

| Option | Cost | Benefit | Verdict |
|---|---|---|---|
| A. Keep direct push to `main`, add CI on `push: main`, and require it via Deployment Checks | ~1 h. Every prod deploy waits for CI (~3–10 min). | A gate on every change, including `--no-verify` pushes. No PR ceremony. | **Recommended** |
| B. PR-only to `main` + GitHub Pro branch protection | GitHub Pro (not priced on github.com/pricing, check billing). A PR per change. | A real merge gate. | Overhead for a solo dev. A and B combine if contributors return. |
| C. Long-lived `staging` branch → promote to `main` | Branch drift and a double deploy. Promotion rebuilds anyway. | Pre-prod soak. | Conflicts with DORA TBD. **Not** as the mandatory path. |
| D. `staging` custom env as an *optional pre-flight* (push a branch to `staging` for risky work, then fast-forward `main`) | ~2 h, plus the preview-doc Step 3 env work. | Real Vercel runtime, the staging Sanity dataset, a place for schema migrations. | **Recommended, later.** |

**Recommend A now and D later.** Keep Dependabot on PRs. **Verify** with one test push that Deployment Checks behaves with `createDeployments: disabled`; the docs only require the GitHub link. If a check is stuck, the escape hatch is "Force Promote".

## 2. Quality gates and pipeline design

| Stage | Today | Recommended | Budget |
|---|---|---|---|
| pre-commit | lint-staged → `biome check --write` | unchanged | <5 s |
| pre-push | `tsc` + biome errors | add `pnpm test` (34 vitest files) | <60 s |
| PR (Dependabot) | checks + secretless E2E | unchanged | checks ≤2 min, E2E ≤10 min |
| push `main` | nothing | **same `ci.yml` jobs**. These become the Deployment Checks. | ≤10 min |
| post-deploy | curl smoke via dispatch (works) | add notification on failure (§7) | ≤2 min |

**Enforcement without branch protection.**
- Protected branches on private repos are a Pro-or-higher feature ([GitHub plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)).
- Making the repo public would unlock protection, free runner minutes and Scorecard. It would also publish 12 commits of `.env.production` ciphertext history (safe only while the key never leaks) plus all business code. **Not recommended.**
- Deployment Checks (§1) is the proportionate gate.

**Path filters.** GitHub's rule: a workflow skipped by a path filter leaves its check "Pending" and blocks ([troubleshooting required checks](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)). Vercel will wait the same way. `vercel-ignore-build.sh` *always* builds `main`, so a docs-only push would produce a prod deploy whose check never arrives.
- On `push: main`, **drop `paths-ignore`**.
- Alternatively, skip *steps* inside a job that always runs. A job skipped inside a workflow that does run reports success.

**Ignore-script drift.**
- `vercel-ignore-build.sh` never skips: merge-base fails in Vercel's shallow clone (preview-secret-isolation.md, side finding).
- Its header says it must match `ci.yml`, but `ci.yml` uses `paths-ignore`, not this path list.
- Fix the fetch (`--deepen`/`--unshallow`), or delete the script. Once Dependabot previews are off (`git.deploymentEnabled`), it saves almost nothing.

**Caching.**
- Playwright: "Caching browser binaries is not recommended" ([Playwright CI](https://playwright.dev/docs/ci#caching-browsers)). Delete `playwright-cache-warm.yml`.
- Next: PR runs can restore caches from the base branch, while PR-written caches stay on the merge ref ([GitHub caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching)). CI on `push: main` seeds `.next/cache` for free ([Next CI caching](https://nextjs.org/docs/app/guides/ci-build-caching)).
- Keep the checks/E2E split. The `needs:` ordering is right.

## 3. Test strategy

**Best practice.**
- DORA: "test failures should indicate a real defect", "don't tolerate flaky tests", "don't be afraid to prune" ([DORA test automation](https://dora.dev/capabilities/test-automation/)).
- Playwright classifies a test that fails then passes on retry as flaky ([retries](https://playwright.dev/docs/test-retries)). `--fail-on-flaky-tests` exists ([CLI](https://playwright.dev/docs/test-cli)).

**Runner break.**
- Ubuntu 26.04 support arrived in Playwright **1.61**, and the current release is 1.65 ([system requirements](https://playwright.dev/docs/intro), [releases](https://github.com/microsoft/playwright/releases)).
- `ubuntu-latest` finishes moving to 26.04 by 2026-11-19, and `ubuntu-24.04` stays selectable ([runner-images#14748](https://github.com/actions/runner-images/issues/14748)).
- PR #13 already bumps `@playwright/test` to 1.65.0.
- **Fix:** take the Playwright bump *and* pin `ubuntu-24.04`. The pin moves OS migrations onto your schedule.
- Alternative: the `mcr.microsoft.com/playwright:vX-noble` container ([Playwright CI › containers](https://playwright.dev/docs/ci#via-containers)). It couples browser deps to the version, but its tag must track `@playwright/test`. More moving parts.

**Flaky and quarantine policy** (proposed):
1. A test that goes flaky or fails outside quarantine twice in a week is quarantined the same day, with an issue reference.
2. #15 sets a burn-down date. Entries older than it get fixed or **deleted**.
3. ~~No net growth: the list may not get longer than 36.~~ Dropped 2026-11-11: no cap, the quarantine is being cleared this week instead.
4. Keep `retries: 2` for now. Switch on `--fail-on-flaky-tests` once quarantine is below 10.

PR #13's 2 failures and 2 flaky tests (`cruise-filters` sort, `shortlist-flow` vi, `i18n` disabled-locale, `mobile` nav) need triage before any gate means anything. Re-run them on `main`'s code with 1.65 first, to separate drift from bump regressions.

**E2E against staging.** Only for human pre-flight work (D in §1). Two blockers:
- The dispatch `client_payload.environment` value for a custom environment is undocumented. **Verify** that it says `staging` and not `preview`.
- A staging URL behind Vercel Authentication needs `VERCEL_AUTOMATION_BYPASS_SECRET` as an Actions secret. Exclude `dependabot/**` refs, per e2e-in-ci option A.

Keep the secretless per-PR local build as the Dependabot gate. Dependabot is the only PR author, and it never reaches staging.

**Out of scope or overkill now:** Lighthouse CI, visual regression, axe sweeps. Biome's a11y rules plus SEO meta specs already cover the SEO-relevant part. The existing `size-limit` script is a cheap bundle budget to add to `checks` later.

## 4. Environments and secrets

| Env | Code | Secrets source | Should hold |
|---|---|---|---|
| dev | local | `.env.development` + `.env.keys` (laptop) | dev keys only |
| CI | `ci.yml` | none (plain `env:`) | nothing, as now |
| preview | Vercel Preview | **prod key today** | 3 plain vars, no key (preview doc Step 1) |
| staging | Vercel custom env | none yet | `DOTENV_PRIVATE_KEY_STAGING` only (preview doc Step 3) |
| prod | Vercel Production | `DOTENV_PRIVATE_KEY_PRODUCTION` | prod key only |

**Best practice.**
- OWASP SEC-6: least privilege and "avoid sharing the same set of credentials across multiple contexts" (cited in preview-secret-isolation.md).
- Vercel "Require Separate Values" makes "each Secret … use a different value in Production" ([Vercel secrets policy](https://vercel.com/docs/environment-variables/sensitive-environment-variables#environments-variables-policy)). The older "Enforce Sensitive" policy is deprecated.
- dotenvx: "Do not commit `.env.keys`", and keep the keys somewhere safe such as a password manager ([dotenvx env-keys](https://dotenvx.com/docs/env-keys-file/)).

**Gaps.**
1. The preview key: already decided in preview doc Step 1. **Do it first.** It also unblocks the separate-values policy, which would otherwise conflict with today's shared entry.
2. **Key custody.** The production private key exists only in Vercel (write-only Secret) and in `.env.keys` on one laptop. If the laptop is lost, nobody can add a production secret without re-keying. Back it up in a password manager.
3. **Rotation runbook missing.** Rotating the keypair alone is useless because git history still decrypts (preview doc, decision 1). The runbook has to rotate the *service* credentials, then `dotenvx rotate`, then update the Vercel Secret, then redeploy, then check old preview deployments are gone.
4. #10 will add `SENTRY_AUTH_TOKEN` to `.env.production`. Do Step 1 first, or every preview decrypts it too.

## 5. Supply chain

| Item | Best practice (source) | Today | Recommend |
|---|---|---|---|
| Vulnerability alerts | Dependabot alerts are included on GitHub Free ([plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)); OWASP SEC-3 | **Off.** 10 critical locally. | **Enable alerts + security updates now** (free) |
| Cooldown | 3-day default, version updates only ([options ref](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference#cooldown--)) | implicit 3d | `cooldown: {default-days: 7}`; security updates bypass it |
| Security grouping | `groups.*.applies-to: security-updates` (same ref) | none | one security group so fixes arrive as a single PR |
| `@types/node` | `ignore` + `version-update:semver-major` (same ref) | PR #4 proposes 26 against a Node 24 runtime | ignore majors and bump with the runtime |
| Auto-merge | Auto-merge needs required checks; the option shows "only on pull requests that cannot be merged immediately" ([auto-merge](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-auto-merge-for-pull-requests-in-your-repository)) | n/a | **Don't.** See the trap below. |
| Action pinning | "Pin actions to a full-length commit SHA" ([secure use](https://docs.github.com/en/actions/reference/security/secure-use#using-shas)). There's a repo-level "require SHA pinning" policy ([changelog](https://github.blog/changelog/2025-08-15-github-actions-policy-now-supports-blocking-and-sha-pinning-actions/)). Scorecard Pinned-Dependencies is Medium risk ([checks](https://github.com/ossf/scorecard/blob/main/docs/checks.md)). | tags | pin SHAs with `# vX` comments (Dependabot keeps them current), then flip `sha_pinning_required` |
| Allowed actions | "Allow or block specified actions" (same changelog); OWASP SEC-8 | `all` | allow-list: `actions/*`, `pnpm/action-setup` |
| pnpm build scripts | pnpm 10: `strictDepBuilds` (10.3, default false), `minimumReleaseAge` (10.16, minutes, default 0), `trustPolicy: no-downgrade` (10.21) ([pnpm 10 settings](https://pnpm.io/10.x/settings)). pnpm 11 sets release age to 1 day, makes `strictDepBuilds` true, renames the list to `allowBuilds`, and **stops reading `package.json` `pnpm`** ([v11.0.0](https://github.com/pnpm/pnpm/releases/tag/v11.0.0)). | split list; nothing strict | move everything into `pnpm-workspace.yaml`, delete the `package.json` block, then do preview doc Step 2 |
| Lockfile | frozen in CI by default ([pnpm install](https://pnpm.io/cli/install#--frozen-lockfile)) | explicit `--frozen-lockfile` | fine |
| Scorecard / SLSA | The Scorecard action needs GHAS on private repos ([scorecard-action](https://github.com/ossf/scorecard-action)). SLSA Build L2+ needs signed provenance from a hosted builder ([SLSA levels](https://slsa.dev/spec/v1.0/levels)). | n/a | **Overkill.** Use the Scorecard check list as a checklist only. |

**The auto-merge trap.**
- A workflow that merges with `GITHUB_TOKEN` does not trigger `push` workflows: "events triggered by the `GITHUB_TOKEN` … will not create a new workflow run" ([triggering a workflow](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow#triggering-a-workflow-from-a-workflow)).
- So under §1-A, a bot-merged Dependabot commit never gets its Deployment Check, and production holds forever.
- Making it work needs a PAT or App token, which means a new secret.
- Two weekly grouped PRs are a one-click manual merge. Keep it manual.

## 6. GitHub Actions hardening

| Control | Source | Today | Gap |
|---|---|---|---|
| Top-level `permissions:` read-only | "set at the top level" is what Scorecard Token-Permissions checks (High) ([checks](https://github.com/ossf/scorecard/blob/main/docs/checks.md)); [workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions) | repo default `read`; `post-deploy-smoke` sets it; `ci.yml` and `cache-warm` don't | add `permissions: contents: read` at the top of `ci.yml` (defence if the repo default ever flips) |
| No `pull_request_target` | "Avoid using this event if you need to build or run code from the pull request" ([events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request_target)); OWASP SEC-4 | not used | none. Keep it that way. |
| Dispatch payload hygiene | OWASP SEC-4 | payload only used in `if:` | none |
| `timeout-minutes` | default 360 ([syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idtimeout-minutes)) | `checks` has none | `timeout-minutes: 10` |
| Concurrency | `cancel-in-progress` (same page) | set | fine on `push: main` too: a cancelled run only holds a superseded deploy, and the newer commit gates itself |
| Runner pin | runner-images keeps 2 GA images ([#14748](https://github.com/actions/runner-images/issues/14748)) | `ubuntu-latest` | `ubuntu-24.04` (§3) |
| Leftover `Preview` GitHub environment | OWASP SEC-8 "remove those no longer in use" ([SEC-8](https://owasp.github.io/www-project-top-10-ci-cd-security-risks/CICD-SEC-08-Ungoverned-Usage-of-3rd-Party-Services)) | exists | delete it |

## 7. Deploy and observability

**Best practice.**
- OWASP SEC-10: "Creating alerts to detect anomalies" ([SEC-10](https://owasp.github.io/www-project-top-10-ci-cd-security-risks/CICD-SEC-10-Insufficient-Logging-And-Visibility)).
- DORA tracks failed-deployment recovery time ([DORA metrics](https://dora.dev/guides/dora-metrics/)). For a solo site, that means a rehearsed rollback, not a dashboard.

**Gaps and options.**
1. **Sentry is inert.** The Sentry Vercel integration "will generate environment variables in the selected Vercel project" (DSN, org, project, auth token) ([Sentry × Vercel](https://docs.sentry.io/organization/integrations/deployment/vercel/)). Source maps upload at `next build` when `SENTRY_AUTH_TOKEN` is set ([Sentry source maps](https://docs.sentry.io/platforms/javascript/guides/nextjs/sourcemaps/)). `release: VERCEL_GIT_COMMIT_SHA` is already wired.
   - **Scope the auth token to Production only.** Don't put it in `.env.production`, which previews decrypt today.
2. **Uptime.** Vercel has no built-in uptime check. Its Alerts need Observability Plus, which costs extra ([Vercel Alerts](https://vercel.com/docs/alerts)).
   - "All Sentry plans include one cron monitor and one uptime monitor" ([Sentry quotas](https://docs.sentry.io/pricing/quotas/manage-cron-monitors/)). Point it at `/`. **Recommended:** free and in the same tool.
   - A GitHub `schedule` cron also works, but runs "can be delayed" ([events › schedule](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)), and it spends minutes.
3. **Smoke failure alerting.** **Verify** that a failed `repository_dispatch` run emails you; the run is started by Vercel's app, not by you. If it doesn't, add a failure step: a Sentry check-in, or `gh issue create` with `issues: write`.
4. **Rollback runbook** (missing):
   - Run `vercel rollback` or use the dashboard.
   - Rolling back turns auto-assign **off**, so the next fix must be **promoted**, or `main` silently stops going live.
   - Retention is 30 days / keep 10, so anything older returns 410 until restored ([retention](https://vercel.com/docs/deployment-retention)).
   - Sanity content is not rolled back. Bad content is reverted in Studio history.
5. **Deploy notifications.** GitHub Deployments are off by choice, so the Vercel dashboard and the smoke run are the record. That's fine. Don't re-enable Deployments just for this.

## 8. Developer workflow

- **Keep main green.** DORA CI: "when the build breaks, fixing it should take priority over any other work" ([DORA CI](https://dora.dev/capabilities/continuous-integration/)). As a solo "Build Cop" rule: a red `main` check means stop and fix or revert before the next feature. Deployment Checks enforces this mechanically.
- **Hooks are advisory.** Hooks are skippable with `--no-verify` or `HUSKY=0` ([husky](https://typicode.github.io/husky/how-to.html#skipping-git-hooks)). CI on `push: main` is the real backstop. Adding `pnpm test` to pre-push keeps the feedback loop local.
- **Local parity.** Add `"engines": {"node": "24.x"}`, which overrides the Vercel project setting ([Vercel Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)). Add an `.nvmrc` and `actions/setup-node` `node-version-file`. One source of truth, and CI stops testing 22.
- **Docs drift.**
  - AGENTS.md says the pre-commit hook runs `tsc`. It doesn't; `tsc` is in pre-push.
  - CLAUDE.md still prescribes the GSD workflow, while AGENTS.md and `0215c3f` moved to the Matt Pocock skills.
  - Neither file says that CI is PR-only and advisory, or explains how prod is gated.
  - #10 still lists a `VERCEL_DEPLOY_PAT` CI step that e2e-in-ci's decision superseded.
  - The `vercel-ignore-build.sh` header refers to a CI pre-check that no longer exists.
  - Add a 5-line "CI/CD" section to CLAUDE.md once the decisions below land.

---

## Roadmap

**Now (≈ half a day; it unblocks everything else)**
1. Enable Dependabot alerts and security updates (2 min, UI).
2. Pin `ubuntu-24.04` on all jobs. That alone unblocks PR #2 at install. Then take the Playwright 1.65 bump from #13 (30 min).
3. Triage #13's 4 failing or flaky specs: drift vs bump regression, then fix or quarantine (1–2 h).
4. Merge prod-deps PR #2 (`next` 16.4.5) once CI is green. The remaining criticals (`next-auth`, `@auth/core`, `@sentry/nextjs`, `tar`) come via security updates from step 1 (30 min plus review).
5. Preview-secret-isolation Step 1: drop the Preview key and turn off Dependabot previews (30 min). Back up the prod key in a password manager (10 min).

**Next (≈ 1 day)**
6. `ci.yml`: add `push: main` with no path filter there, top-level `permissions`, `timeout-minutes`, and non-cancelling concurrency on `main`. Delete `playwright-cache-warm.yml` (1 h).
7. Configure Vercel Deployment Checks on the `checks` and `E2E` jobs. Verify on one push, then write the rollback runbook (1 h).
8. Dependabot: 7-day cooldown, a security group, an `@types/node` major ignore. pnpm: a single allowlist in `pnpm-workspace.yaml`, then preview doc Step 2 (1–2 h).
9. Pin actions to SHAs, allow-list actions, and turn on `sha_pinning_required` (1 h).
10. Node parity (`engines`, `.nvmrc`, `node-version-file`) and the docs-drift fixes (1 h).
11. Sentry via the Vercel integration with a Production-only token, plus the Sentry uptime monitor. Verify the smoke-failure email (1–2 h).

**Later (only when a trigger fires)**
12. `staging` custom environment (preview doc Step 3) and pre-flight E2E via dispatch. Trigger: the first Sanity schema migration, or #14 making the dataset private (½–1 day).
13. Burn down the #15 quarantine, then `--fail-on-flaky-tests`.
14. `size-limit` in `checks`. Lighthouse, visual and a11y budgets only if regressions actually happen.
15. GitHub Pro and branch protection, but only if a second committer appears. Scorecard, SLSA, Rolling Releases: no.

---

## Decision tree for grilling

Ask in rounds. Each decision lists its options, the recommended answer **in bold**, and what it unblocks (→).

### Round 0: facts that change every answer
- **D0. Who commits to this repo in the next 6 months?** Owner only / owner + Nhu Canh or contractors / agents opening PRs. **Owner only, plus agents working through the owner.** → D2, D3, D16
- **D1. Spending appetite for CI/CD tooling.** $0 / GitHub Pro / Vercel Observability Plus. **$0 beyond the current Vercel Pro.** → D2, D13

### Round 1: gate and flow
- **D2. What gates production?** Nothing (today) / Vercel Deployment Checks on push-CI / GitHub Pro branch protection / make the repo public. **Deployment Checks.** Depends on D0, D1. → D3, D5, D8
- **D3. Direct pushes to `main` allowed?** Yes / PRs only. **Yes. Deployment Checks gates them after the fact.** Depends on D0, D2. → D4
- **D4. Role of `staging`.** None / optional pre-flight / mandatory promotion step. **Optional pre-flight, built when a trigger fires.** Mandatory conflicts with trunk-based development, and promotion rebuilds anyway. Depends on D3. → D7, D11
- **D5. Runner and Playwright fix.** Pin 24.04 / bump Playwright / container image. **Bump plus pin.** Ask why `a202785` reverted the pin. → D6

### Round 2: what runs where
- **D6. Flaky policy.** Tolerate retries / quarantine-on-second-strike with a cap / fail on flaky now. **Quarantine on the second strike, burn-down date on #15.** (Cap dropped 2026-11-11.) Depends on D5. → D8
- **D7. Where E2E runs.** PR only / PR + push `main` / staging only. **PR (Dependabot) + push `main`. Staging only for pre-flight.** Depends on D2, D4.
- **D8. Which jobs are Deployment Checks?** `checks` only / `checks` + `E2E`. **`checks` only** (amended 2026-11-12, #28 not planned; was "both, once D6 has made E2E trustworthy"). E2E reads the *production* Sanity dataset, so a content edit could block a code deploy. Depends on D2, D6.
- **D9. Path filtering on `main`.** Keep `paths-ignore` / none. **None on `push: main`.** A skipped check holds prod forever. Fix or delete the Vercel ignore script. Depends on D2.

### Round 3: dependencies
- **D10. Dependabot merge policy.** Auto-merge via PAT/App / manual. **Manual.** Auto-merge needs a token secret because of the `GITHUB_TOKEN` no-trigger rule. Depends on D2.
- **D11. Cooldown and release age.** 3 / 7 days; pnpm `minimumReleaseAge` on/off. **7 days for Dependabot, 3 days in pnpm. Security updates bypass both.** Depends on D4 (staging soak, if any).
- **D12. Action pinning strictness.** Tags / SHAs / SHAs + enforced policy + allow-list. **SHAs + policy + allow-list.**

### Round 4: secrets
- **D13. Rotate production service credentials** (preview doc decision 1). **Yes for `AUTH_SECRET` and Resend at least**, after Step 1. Depends on D1 for time only.
- **D14. Key custody.** Laptop only / plus a password manager / plus a second person. **Password manager.** → D13 runbook
- **D15. Enable "Require Separate Values".** **Yes, right after preview Step 1.** Depends on that step.

### Round 5: operate
- **D16. Error tracking and uptime.** None / Sentry + its free uptime monitor / Vercel Observability Plus. **Sentry, with the token scoped to Production.** Depends on D1, D13.
- **D17. Smoke-failure alerting.** Rely on GitHub email / explicit notify step. **Verify the email first, add a step if it's missing.** Depends on D16.
- **D18. Rollback ownership.** Ad hoc / written runbook incl. "promote to re-enable auto-assign". **Runbook in CLAUDE.md.** Depends on D2.

---

## Decisions (grilled with the owner, 2026-11-11)

| # | Decision |
|---|---|
| D0 | Committers: owner + agents on the owner's behalf. Agents open PRs for anything big (for `/code-review`). |
| D1 | Budget: $0 beyond Vercel Pro. |
| D2 | Production gate: **Vercel Deployment Checks** on CI that runs on `push: main` ([ADR-0001](../adr/0001-trunk-based-delivery-gated-by-vercel-deployment-checks.md)). Verify it works with GitHub Deployments disabled, using one test push. |
| D3 | Direct pushes to `main` stay allowed. |
| D4 | `staging` = optional pre-flight, built when a risky change first needs it. Not a promotion step. |
| D5 | Pin runners to `ubuntu-24.04` and take Playwright 1.65 (#13). |
| D6 | Flaky policy: quarantine on the second strike, no cap (dropped 2026-11-11), #15 burn-down by **2026-11-30**. |
| D7 | E2E runs on `push: main` and on Dependabot PRs. **No browser cache** (amended 2026-11-11, #19): Playwright advises against it, the download is ~10s, and the old 3 min was apt deps on 26.04; the 24.04 pin brought the install step to 22s. PR path filters skip docs/CI-only changes. |
| D8 | Deployment Checks wait on `checks` only. E2E stays advisory (amended 2026-11-12, #28): it reads the live Sanity data, and at one-person scale smoke tests plus instant rollback cover the gap. |
| D9 | No path filters on `push: main`. Fix or delete `scripts/vercel-ignore-build.sh` (its merge-base lookup fails on Vercel, so it never skips). |
| D10 | Dependabot PRs are merged manually; no auto-merge ([ADR-0002](../adr/0002-no-production-secrets-in-github-or-non-production-builds.md)). |
| D11 | Dependabot cooldown 7 days; pnpm `minimumReleaseAge` 3 days. Security updates bypass both. Verify pnpm doesn't block security PRs. |
| D12 | GitHub Actions pinned to commit SHAs (Dependabot-maintained) + an allowed-actions policy. |
| D13 | After preview isolation: rotate `AUTH_SECRET`, and replace the full-access Resend key with a sending-only one. |
| D14 | dotenvx private keys backed up in a password manager. |
| D15 | Turn on Vercel "Require separate values" right after preview isolation. |
| D16 | Sentry + its free uptime monitor; Sentry token scoped to Production (#10). |
| D17 | First verify that smoke-test failure emails reach the owner. Add a notify step only if they don't. |
| D18 | Rollback runbook in `CLAUDE.md` (Instant Rollback, then **Promote** to re-enable auto-assign). |
| — | Enable Dependabot alerts + security updates now (10 critical / 74 high in `pnpm audit --prod`). |
| — | Preview isolation (Step 1 of `preview-secret-isolation.md`): drop the prod key from Preview, add public Sanity vars + a preview-only `AUTH_SECRET`, `git.deploymentEnabled` `dependabot/**: false`, delete old previews. |
| — | pnpm `strictDepBuilds: true`, with `@google/genai`, `@sentry/cli`, `protobufjs` and `msw` ignored for now. |

## Update (2026-11-11, #23)

- **D9, ignore script: removed.** `scripts/vercel-ignore-build.sh` and `ignoreCommand` are gone. The project has no dashboard ignore command either (`commandForIgnoringBuildStep: null`). Branch-level skipping lives in `git.deploymentEnabled` (`dependabot/**`). Docs-only branches now get a preview build, which costs a few build minutes and nothing else.
- **D2, Deployment Checks:** the setting isn't exposed through the project API, so it's set in the dashboard: Project Settings → Deployment Checks → the GitHub check **`Lint, Typecheck, Test`**. Vercel lists checks by the job's display name, not its id `checks`, so renaming that job holds production until the setting is updated (comment in `ci.yml`). Don't pick the legacy project's `Vercel` status.
- **Post-deploy smoke** now triggers on `vercel.deployment.promoted` instead of `success`. With the gate, `success` fires while www still serves the previous deployment.
- **Adding the check:** the dashboard's SHA lookup reports "No configured checks found" for push-triggered checks, even with the full SHA. They only appear with **Show All Checks** on. The default list only holds checks that report through `vercel/repository-dispatch/actions/status`, which push-triggered CI doesn't need.
- **Verification, failing push:** `216e7de` added a deliberately failing test. Vercel built it (`READY`, substate `STAGED`), recorded `Lint, Typecheck, Test` as failed, and www kept serving `4efd38f`. **No setting beyond disabled GitHub Deployments was needed**, apart from picking the check under Show All.
- **Verification, green push:** `37705fc` passed `checks` and was promoted automatically (www moved to `dpl_7xt4SdJFTDQmUCbPV2wr9JD14PoW`). Post-Deploy Smoke fired on `vercel.deployment.promoted`, and its `environment`/`project.name` filter matched: the job ran and passed.

## Update (2026-11-11, #27)

- **D17, smoke-failure alerting: the default email doesn't reach the owner.** Every Post-Deploy Smoke run has actor and triggering actor `vercel[bot]` (`gh api …/runs`). GitHub's Actions notifications go to the user who triggered a run, so a failure has no human recipient. The job now ends with an `if: failure()` step. It opens a **"Production smoke test failed"** issue assigned to the repo owner, or comments on the open one, using the automatic `GITHUB_TOKEN` with job-level `issues: write`. No stored secret is involved (ADR-0002). It only reuses issues authored by `app/github-actions` with the exact title. It doesn't fire on cancel, because a newer promotion cancels the run and smokes again.
- **Drill:** setting the repo variable `SMOKE_DRILL=true` fails the next promoted run on purpose. Verified with `bf077bf`: CI passed, www auto-promoted to `dpl_Gx1z8qLVpsM3E1BTKgiev3WmDCss`, smoke run `43046993937` failed at the drill step, and the alert step opened #34 assigned to `Teiger212`. **The owner confirmed receipt** of both emails, "created an issue" and "Assigned #34 to @Teiger212", at 17:18 local, one minute after the failure. The variable was deleted afterwards, and #34 was closed so the next real failure opens a fresh issue (the comment-on-open-issue path is untested).
- **D18, rollback dry run** (following the CLAUDE.md runbook, all via CLI):
  1. Production was `dpl_4Ep6eZ4jtuuvHHTCAUAf7uLB8hsG` (`5788110`).
  2. `vercel rollback` to `dpl_6mBxuN4J1bq4PCr7BgFTP8Rjsv9q` (previous production build, CI/docs-only diff) took 3 s. www served it, `/` returned 200, and the project's `autoAssignCustomDomains` flipped to **`false`**. **No smoke run fired**, so a rollback emits no `vercel.deployment.promoted`.
  3. `vercel promote dpl_4Ep6…` took 3 s and set `autoAssignCustomDomains` back to **`true`**. It **did** fire a smoke run (`43046597686`, 15:15:50Z).
  4. The next push (`bf077bf`) was auto-promoted after `Lint, Typecheck, Test` passed, which confirms that Promote restores auto-assignment.
  - The site was rolled back for about 25 s.

## Update (2026-11-11, #24)

- **D12, action pinning: done.** Every `uses:` in `ci.yml` is a full commit SHA with an exact-version comment (`# v7.0.1`). Each pin is the commit its floating major tag pointed to on the day, so nothing CI runs changed. `post-deploy-smoke.yml` uses no actions. Dependabot's `github-actions` ecosystem rewrites SHA and comment together.
- **Policy:** `allowed_actions: selected`, `sha_pinning_required: true`, `github_owned_allowed: false`, `verified_allowed: false`, and `patterns_allowed` lists only the five actions in use as `owner/repo@*`. That is stricter than §4's `actions/*` suggestion: #24 asks for only the actions in use. SHAs don't go in the patterns, or every Dependabot bump would be rejected and hold production.
- **Gotcha:** a `PUT …/actions/permissions` (here, the one that turned on `sha_pinning_required`) **silently reset `github_owned_allowed` to `true`**, re-allowing all of `actions/*`. After any change to that endpoint, `PUT …/selected-actions` again and re-read both.
- **Verification** (throwaway branch `probe/actions-allowlist`, deleted afterwards): a SHA-pinned `actions/github-script` (not listed) → `startup_failure` (run `43064035407`); a listed action by tag, `actions/checkout@v7` → `startup_failure` (`43063898614`); the same action SHA-pinned → success (`43064082483`). Before the reset was caught, `github-script` ran (`43063853381`), which is how it was found. CI on `e12f468` passed and its promotion's Post-Deploy Smoke passed (`43063983889`). Dependabot's own runs still start under the policy (`43063748322` reached the updater); the npm security-update jobs were already failing before the change. A `github-actions` bump hasn't fired yet, so SHA-pin maintenance is configured but unobserved.

## Update (2026-11-11, #25, #26)

- **#25, credential rotation: done** (`fbef9eb`). `AUTH_SECRET` was regenerated and encrypted into `.env.production` without being printed. Rotating it signed out existing staff sessions. `RESEND_API_KEY` is now a sending-only key restricted to getgotravel.com.vn. A live enquiry from www/contact returned `delivered: true` on the new key. The full-access `Website_new` key was then revoked, and a second live enquiry also returned `delivered: true`.
- **D15, Require Separate Values: on.** Team field `disjunctiveProductionSecretPolicy: on` (`sensitiveEnvironmentVariablePolicy` stays `default`; that is the deprecated legacy policy). Before enabling it, the project held no Production secret shared with Preview: `DOTENV_PRIVATE_KEY_PRODUCTION` is Production-only, and Preview has its own `AUTH_SECRET` plus the public Sanity id and dataset.
- **D14, key custody: done.** The whole `.env.keys` file (production, development and local keys) is a secure note in the owner's password manager. Each stored key was tested against a copy of its env file in an empty temp dir, so the laptop's `.env.keys` couldn't be used: the production key decrypted `AUTH_SECRET` and the development key decrypted `SANITY_API_TOKEN`.
- **#25 follow-up, dotenvx production re-key: done** (`51599d2`). After `fbef9eb`, the dotenvx production private key itself was found exposed, so every value encrypted under it counted as leaked, including the new Resend key. The file was re-encrypted under a new keypair. `RESEND_API_KEY` is a second sending-only key (`website-sending-2`). Vercel's `DOTENV_PRIVATE_KEY_PRODUCTION` was replaced before the push, so the build got the new key and the new file together. The password-manager copy was replaced and tested against the file in an empty temp dir. CI and Post-Deploy Smoke passed. A live enquiry from www/contact returned `delivered: true`. The `website-sending` key was then revoked, and a second live enquiry also returned `delivered: true`. The local backup of the old keys was deleted.
