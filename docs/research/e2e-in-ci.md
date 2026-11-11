# E2E in CI Without GitHub Deployments

**Question:** How should the Playwright suite (`e2e/`, 95 tests) run in GitHub Actions now that the Vercel project `getgo-travel-blej` has `gitProviderOptions.createDeployments = "disabled"`?
**Researched:** 2026-11-09
**Confidence:** HIGH for B and C. MEDIUM for A, because one dependency is undocumented (see the open questions).

Primary sources only. Anything marked **verified locally** was run on this machine against a `git archive HEAD` copy in a scratch directory. No repo, Vercel, or GitHub setting was changed.

---

## Why the current job breaks

- `patrickedqvist/wait-for-vercel-preview@v1.3.3` lists GitHub Deployments (`octokit.rest.repos.listDeployments`, [action.js L245](https://github.com/patrickedqvist/wait-for-vercel-preview/blob/v1.3.3/action.js#L245)). If none exist, it fails with `no vercel deployment found, exiting...` ([L369](https://github.com/patrickedqvist/wait-for-vercel-preview/blob/v1.3.3/action.js#L369)). With `createDeployments` disabled, that list is always empty.
- The `Vercel` commit status cannot stand in for it. On PR #13 its `target_url` is the dashboard inspector (`https://vercel.com/teiger212s-projects/getgo-travel-blej/<id>`), not the preview URL. Observed via `gh api .../commits/<sha>/statuses`.
- **`post-deploy-smoke.yml` is dead too.** It runs `on: deployment_status`, and Vercel only emits that event through GitHub Deployments ([Vercel for GitHub › Silence deployment notifications](https://vercel.com/docs/git/vercel-for-github#silence-deployment-notifications-on-pull-requests)). It will never run again unless it is changed (see D).

### Repo facts that shape the answer

- **Correction (checked 2026-11-09):** only `getgo-travel-blej` is linked to this repo (GitHub repo id 1451069449). The old `getgo-travel` project (`prj_ki9V…`) is linked to `Teiger212/getgo-travel-legacy` (repo id 1181479538). Filtering dispatch events on `project.name` is still worthwhile.
- **Branch protection is unavailable.** `gh api .../branches/main/protection` and `/rulesets` both return 403 "Upgrade to GitHub Pro or make this repository public". The `ci.yml` header says "Branch protection requires the PR check", but that is not true today. A red E2E is advisory only.
- **Every PR so far is from Dependabot.** `gh pr list --state all` returns 5 PRs (#1–#4, #13), all opened by Dependabot. Per-PR E2E exists mostly to vet third-party dependency code.
- **The suite has never been green in CI.** It is also partly stale on its own, separate from any env problem (see B, test result).

---

## Option A: Vercel `repository_dispatch` events

**How it works.** "Vercel sends `repository_dispatch` events to GitHub when the status of your deployment changes" ([docs › Repository dispatch events](https://vercel.com/docs/git/vercel-for-github#repository-dispatch-events)).
- The docs list these types: `vercel.deployment.ready|success|error|canceled|ignored|skipped|pending|failed|promoted`.
- The source union in [`types.ts@v1`](https://github.com/vercel/repository-dispatch/blob/v1/packages/repository-dispatch/src/types.ts) does **not** include `ready`. Use `vercel.deployment.success`.
- Payload fields, from source ([`data/common.ts@v1`](https://github.com/vercel/repository-dispatch/blob/v1/packages/repository-dispatch/src/data/common.ts), [`data/deployment.ts@v1`](https://github.com/vercel/repository-dispatch/blob/v1/packages/repository-dispatch/src/data/deployment.ts)):
  - `project.{name,id}`
  - `environment`
  - `git.{ref,sha,shortSha}`
  - `url`, `id`, `alias[]`, `state.{type,detail}`
  - `error` on failures
- Vercel's own E2E example, a KB guide rather than /docs ([KB: E2E after preview](https://vercel.com/kb/guide/how-can-i-run-end-to-end-tests-after-my-vercel-preview-deployment)), checks out `client_payload.git.sha` and tests `client_payload.url`.

**Run context.**
- The workflow file must exist on the default branch. `GITHUB_SHA` is "Last commit on default branch" ([GitHub events › repository_dispatch](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows#repository_dispatch)), so the job has to check out `client_payload.git.sha` explicitly. [`vercel/repository-dispatch/actions/checkout@v1`](https://github.com/vercel/repository-dispatch/blob/v1/actions/checkout/action.yaml) does exactly that.
- A run started by `repository_dispatch` is not a `pull_request` run, so it does not appear under the PR's Checks tab.

**Reporting back to the PR.** [`vercel/repository-dispatch/actions/status@v1`](https://github.com/vercel/repository-dispatch/blob/v1/actions/status/src/utils/set-commit-status.ts) calls `repos.createCommitStatus` on `client_payload.git.sha`, which needs `permissions: statuses: write` (see the [example workflow](https://github.com/vercel/repository-dispatch/blob/v1/examples/ci-example/.github/workflows/smoke.yaml)). Commit statuses are "reflected in pull requests involving those commits" ([REST › commit statuses](https://docs.github.com/en/rest/commits/statuses#create-a-commit-status)).

**Enabling it.**
- The setting is `PATCH /v9/projects/{id}` with `gitProviderOptions.disableRepositoryDispatchEvents: false`. The API docs describe the field as "Whether Vercel should not automatically create GitHub repository-dispatch events on deployment events" ([update project](https://vercel.com/docs/rest-api/reference/endpoints/projects/update-an-existing-project)).
- No dashboard toggle is documented.
- **Whether dispatch events are sent while `createDeployments` is disabled is not documented.** Vercel presents dispatch as the replacement for `deployment_status` ([changelog 2025-04-07](https://vercel.com/changelog/trigger-github-actions-with-enriched-deployment-data-from-vercel)), which suggests the two are independent, but only a test will confirm it.

**Secrets.** No Vercel token is needed. The job needs `VERCEL_AUTOMATION_BYPASS_SECRET` as an **Actions** secret, which works on "all deployments in a project" ([Protection Bypass for Automation](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation)).

**Dependabot: this is the deal-breaker for using A as the per-PR gate.**
- GitHub's Dependabot restrictions (read-only token, Dependabot secrets only) apply to runs triggered by Dependabot on `push`, `pull_request`, `pull_request_review`, and `pull_request_review_comment` ([troubleshooting Dependabot on Actions](https://docs.github.com/en/code-security/dependabot/troubleshooting-dependabot/troubleshooting-dependabot-on-github-actions)). `repository_dispatch` is sent by Vercel's app and is not on that list.
- Vercel does deploy Dependabot branches (PR #13 has Vercel statuses).
- So the dispatch run would check out Dependabot's commit, run `pnpm install` plus the PR's own test code, and do it with full Actions secrets and a `statuses: write` token. That is the same exposure that was removed when the private key came out of CI.
- Mitigation: add `if: ${{ !startsWith(github.event.client_payload.git.ref, 'dependabot/') }}` and test Dependabot PRs with B.

**Failure modes.**
- Both projects fire events, so filter on `client_payload.project.name == 'getgo-travel-blej'` and `environment == 'preview'`.
- When `ignoreCommand` skips a build, the event is `ignored`/`skipped` and no E2E runs. That is correct behavior.
- Workflow edits only take effect after they merge to main.

**Complexity:** medium. One Vercel setting flip, a new workflow file, and a split rule for Dependabot.

---

## Option B: Local production build in the job (no Vercel at all)

**How it works.** Run `next build` and `next start` on the runner, then point Playwright at `localhost`. Proxy "works self-hosted with zero configuration when deploying using `next start`", and so does Image Optimization. ISR uses the local filesystem cache ([Next self-hosting](https://nextjs.org/docs/app/guides/self-hosting)). Proxy defaults to the Node.js runtime ([proxy.ts](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)).

**Behavior without the private key (verified locally, `@dotenvx/next-env` 2.5.6, `dotenvx` 1.65.0, `DOTENV_PRIVATE_KEY*` unset):**
- `@dotenvx/next-env`'s `loadEnvConfig` **does not throw**. It logs `☠ [DECRYPTION_FAILED] could not decrypt …` and leaves each value as its `encrypted:…` ciphertext string. That string is *truthy*.
- `dotenvx run -f .env.production -- <cmd>` (the `pnpm build`/`pnpm start` wrappers) logs `MISSING_PRIVATE_KEY` per key and **still runs the child**, which receives ciphertext. Docs: only `--strict` turns errors into exit 1 ([run --strict](https://dotenvx.com/docs/cli/run-strict/)).
- **Pre-set env wins, and an empty string counts as set.**
  - Verified: with `NEXT_PUBLIC_SANITY_PROJECT_ID` pre-set, the preset value was kept and that key was skipped for decryption.
  - Verified: `SANITY_API_TOKEN=""` and `RESEND_API_KEY=""` stayed empty.
  - Matching docs: dotenvx says "environment variables already present take precedence over .env files" ([precedence](https://dotenvx.com/docs/cli/run-environment-variable-precedence/)), and Next looks up `process.env` first ([env vars](https://nextjs.org/docs/app/guides/environment-variables)).

**What the build and the tests actually need** (from reading `src/`):

| Var | Why | CI value |
|---|---|---|
| `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET` | `src/sanity/env.ts`. If unset, `isSanityConfigured=false` and every page renders empty. Ciphertext would be passed to `createClient` as a project ID. | `d5dxb0ck`, `production`. Both are public and inlined into the client bundle anyway, so plain workflow `env:`. |
| `AUTH_SECRET` | `src/proxy.ts` wraps every request in Auth.js `auth()`. Auth.js requires `AUTH_SECRET` ([Auth.js deployment](https://authjs.dev/getting-started/deployment)). | Random per run (`openssl rand -hex 32`). |
| `AUTH_TRUST_HOST` | Auth.js only auto-trusts the host on Vercel and Cloudflare Pages (same doc). Locally, without it, `/api/auth/session` logged `UntrustedHost` (verified). | `"true"` |
| `SANITY_API_TOKEN`, `RESEND_API_KEY` | A truthy ciphertext builds `sanityWriteClient` with a junk token and makes the Resend paths look configured. | `""` to blank them. With these blank, CI can never send a real email. |
| Sentry (`SENTRY_AUTH_TOKEN`, DSN) | Optional. With no token the build prints "Will not upload source maps" and continues (verified). | unset |

**Local proof (verified locally, macOS, Apple Silicon, 7 build workers, *not* `ubuntu-latest` timings):**
- `pnpm install --frozen-lockfile` took 8s with a warm store.
- `next build` succeeded **cold in 41s wall**. It prerendered 878 static pages against the public Sanity dataset with no token.
- `next start` returned 200 for `/`, `/cruises`, `/tours`, `/vi`, `/staff/signin`, and `/sitemap.xml`.
- Full Playwright run (4 workers, CI retries) took 6 min wall: **50 passed, 9 flaky, 36 failed**.
- No failure traced back to the missing key. The dominant errors are strict-mode selector violations:
  - `locator('main')` resolved to 2 elements (41 hits).
  - `button[type='submit']` resolved to 2 elements (6 hits).
  - The live production HTML has the same structure: `/cruises` and `/tours` serve two `<main>` elements on www.getgotravel.com.vn as well. So this is test drift.
  - `getByLabel('View full gallery')` resolved to 4 elements, which is the same strict-mode drift.
  - The `hero-guided-selector` failures look for "Step 1 of 3" on `/`. The component now renders only on `/explore` (`src/app/[locale]/(site)/explore/page.tsx`). The failure snapshot shows a fully rendered homepage with Sanity content, so the page loaded and the selector is stale.
  - The remaining timeouts in `mobile` and `i18n` were not triaged one by one.

**Setup sketch** (replaces "Wait for Vercel preview"):

```yaml
e2e:
  permissions: { contents: read }      # no secrets referenced at all
  env:
    NEXT_PUBLIC_SANITY_PROJECT_ID: d5dxb0ck
    NEXT_PUBLIC_SANITY_DATASET: production
    AUTH_TRUST_HOST: "true"
    SANITY_API_TOKEN: ""
    RESEND_API_KEY: ""
  steps:
    # checkout, pnpm, node, install (unchanged)
    - uses: actions/cache@v5           # Next's CI cache guidance, pnpm lock instead of npm
      with:
        path: ${{ github.workspace }}/.next/cache
        key: ${{ runner.os }}-nextjs-${{ hashFiles('pnpm-lock.yaml') }}-${{ hashFiles('src/**', 'messages/**') }}
        restore-keys: ${{ runner.os }}-nextjs-${{ hashFiles('pnpm-lock.yaml') }}-
    - run: echo "AUTH_SECRET=$(openssl rand -hex 32)" >> "$GITHUB_ENV"
    - run: pnpm exec next build        # bypass `pnpm build` (dotenvx wrapper + prebuild)
    - run: pnpm exec playwright install --with-deps chromium
    - run: pnpm exec playwright test   # no PLAYWRIGHT_BASE_URL → webServer starts the app
```

- Cache key pattern from [Next CI build caching](https://nextjs.org/docs/app/guides/ci-build-caching).
- PR runs can restore caches created on the default branch, but caches written by PR runs are scoped to the merge ref ([GitHub dependency caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching)). For a warm cache, `playwright-cache-warm.yml` would also need to build on `main`.
- Under `CI`, `playwright.config.ts` starts the server with `webServer.command = "pnpm start"`. That runs `dotenvx run`, which continues without the key and keeps the pre-set env (verified above). Changing it to `pnpm exec next start` is cleaner but optional.
- `prebuild` (`gen:n8n-schemas`) is skipped by `next build`. Its output is committed, so nothing is lost.

**Dependabot.** Identical behavior: no secrets are referenced, so nothing differs or leaks. The `paths-ignore`/"Check if Vercel will deploy" gate can stay as a cost saver.

**What B does not cover compared with a real preview:**
- Vercel's build environment, which has the real decrypted env. A Vercel build failure still shows up as the `Vercel` commit status, as it did on #13.
- Vercel CDN and edge caching headers, and the Vercel image optimizer (local `sharp` is used instead).
- Code that checks `VERCEL_ENV`. `/staff` is open locally, while previews 404 it per `src/app/staff/layout.tsx`.
- Real email, Upstash, and n8n paths, which are blank in CI.

None of the current 95 tests target those surfaces.

**Complexity:** low. One job edited, no settings changes, no secrets.

---

## Option C: Vercel CLI or REST lookup with a token

- `vercel list --meta githubCommitSha=<sha>` ([CLI list](https://vercel.com/docs/cli/list)) and `GET /v7/deployments?projectId=…&sha=…` ([REST](https://vercel.com/docs/rest-api/reference/endpoints/deployments/list-deployments)) both find the preview for a commit. `vercel inspect <url> --wait` blocks until it is ready ([CLI inspect](https://vercel.com/docs/cli/inspect)).
- **All of them need a token.** "Vercel CLI requires you to log in and authenticate", and in CI that means `VERCEL_TOKEN` ([CLI](https://vercel.com/docs/cli)). The REST API uses bearer auth.
- **Narrowest scope available:** "Project: Limited to a single project within a team" ([access tokens](https://vercel.com/docs/accounts/access-tokens)). No read-only scope is documented.
- **No GitHub-to-Vercel OIDC.** Vercel's OIDC goes from Vercel to cloud providers ([OIDC](https://vercel.com/docs/oidc)). The KB says "Vercel doesn't currently support OIDC for authenticating the GitHub Actions deployment itself" ([KB: GitHub Actions](https://vercel.com/kb/guide/how-can-i-use-github-actions-with-vercel)).
- `vercel deploy --prebuilt` (deploying from CI) would also need the decrypted env, and "System Environment Variables will be missing at build time" ([CLI deploy](https://vercel.com/docs/cli/deploy)).
- **Dependabot:** for Dependabot PRs to get the token it would have to be a *Dependabot* secret, which hands a project-write token to runs that install third-party code.

**Verdict:** violates both the "no long-lived Vercel token" and the "keep secrets away from Dependabot" constraints.

---

## Option D: E2E/smoke against production after deploy

- Pushes to `main` deploy production, and almost all human changes land there directly. A post-deploy check covers what per-PR E2E cannot.
- **Trigger options without GitHub Deployments:**
  1. **`repository_dispatch` `vercel.deployment.success`, filtered on `environment == 'production'` and `project.name == 'getgo-travel-blej'`.** Use `vercel.deployment.promoted` instead if promotion is manual. `client_payload.url` gives the deployment URL. To test the custom domain, keep `https://www.getgotravel.com.vn` as `SITE_URL`. This tests code already on `main`, so a secret-bearing run has no third-party-code problem. Protection is `all_except_custom_domains`, which affects the choice of URL:
     - The custom domain is public and needs no bypass secret.
     - `client_payload.url` is a `*.vercel.app` URL. It sits behind Vercel Authentication and needs `VERCEL_AUTOMATION_BYPASS_SECRET`.
  2. `schedule:` cron against production. No Vercel coupling, but it cannot tell which commit it is testing.
  3. `push: main` plus polling until production serves the new commit. That requires adding an endpoint that exposes `VERCEL_GIT_COMMIT_SHA`, which is not exposed today (it only reaches Sentry `release`).
- **Caveats:** production runs touch real analytics. Specs that submit forms must not send real enquiries (current specs only check client-side validation, and the shortlist failure spec aborts the action). A failure arrives after the deploy, so it alerts rather than gates. Vercel's example pairs a dispatch status with a Promotion Requirement ([example](https://github.com/vercel/repository-dispatch/blob/v1/examples/ci-example/.github/workflows/smoke.yaml)), but that is a separate feature that was not researched here.
- **Complexity:** low. It reuses Option A's single setting flip, or nothing at all for cron.

---

## Option E: Predictable branch URL or the bot comment, with no token and no events

- **Branch URL** format: `<project-name>-git-<branch-name>-<scope-slug>.vercel.app`. It "always show[s] you the most recent changes for the branch". Vercel "shortens generated deployment URLs to keep each DNS label within the 63-character limit" but **does not document how** ([generated URLs](https://vercel.com/docs/deployments/generated-urls)). Handling of `/` in branch names is also undocumented.
  - Here, `getgo-travel-blej-git-` plus `-teiger212s-projects` uses 42 of the 63 characters, leaving 21 for the branch.
  - Every Dependabot branch is longer than that. For example, `dependabot/npm_and_yarn/dev-deps-ea66e60de9` produces an 85-character label, so it would be truncated by an undocumented rule.
  - It also points at the *latest* build on the branch, not necessarily the head SHA, so there is a race. It cannot tell "not deployed yet" from "deployed" without polling.
- **Vercel bot PR comment:** it is controlled separately from GitHub Deployments ([Silence GitHub comments](https://vercel.com/docs/git/vercel-for-github#silence-github-comments)). Observed, not documented: it embeds base64 JSON (`[vc]: #…`) with `previewUrl`, which was empty on failed builds. Parsing it means depending on an undocumented internal format.

**Verdict:** fragile. Don't build on it.

---

## Comparison

| | A: dispatch | B: local build | C: Vercel token | D: prod post-deploy | E: branch URL / comment |
|---|---|---|---|---|---|
| Tests the real Vercel deployment | Yes (preview) | No (`next start`) | Yes | Yes (prod) | Yes, but racy |
| Settings change | Flip `disableRepositoryDispatchEvents` | None | New token | Same flip as A, or none (cron) | None |
| Secrets in CI | Bypass secret (Actions) | **None** | Vercel token + bypass | None needed for prod | Bypass secret |
| Dependabot PRs | **Privileged run on 3rd-party code** unless excluded | Same as humans, safe | Needs a Dependabot secret | N/A (main only) | Truncated URLs |
| Gates the PR | Commit status (advisory: no branch protection) | PR check (advisory) | PR check | No, post-merge alert | PR check |
| Documented end to end | Mostly (one gap) | Yes, plus verified locally | Yes | Yes | No |
| Complexity | Medium | **Low** | Medium | Low | Low, brittle |

## Recommendation

1. **Per-PR gate: Option B.** Build and serve locally in the E2E job with the explicit env in the table above, and reference no secrets. This meets every owner constraint: no GitHub Deployments, no Vercel token, nothing secret reachable by Dependabot, and no setting changes. Remove the `wait-for-vercel-preview` step, the `deployments/statuses: read` permissions, and the `VERCEL_AUTOMATION_BYPASS_SECRET` reference from `ci.yml`.
2. **Production check: Option D.1.** Turn on repository dispatch, then rewrite `post-deploy-smoke.yml` to run `on: repository_dispatch: types: [vercel.deployment.success]`, filtered to `getgo-travel-blej` + `production`. This revives the curl smoke that has silently stopped. The Playwright smoke spec can be added later.
3. **Before either step means anything, fix the test drift.** 36 tests fail against the current app, mostly `main`/submit-button strict-mode selectors. That drift reproduces on production markup.
4. **Optional, later:** add Option A for human PRs only, excluding `dependabot/` refs, if preview-specific behavior ever matters.

## Open questions for the owner

1. **Enable repository dispatch events?** This means setting `disableRepositoryDispatchEvents` to `false` on `getgo-travel-blej`. It is needed for D.1 and A. Vercel does not document whether events fire while `createDeployments` is disabled, so confirm with one test deploy.
2. **Retire the second Vercel project `getgo-travel`?** It deploys the same repo, posts a second `Vercel` status, and doubles build minutes.
3. **Accept that B tests `next start` rather than the Vercel runtime?** That leaves Vercel-only behavior (`VERCEL_ENV`-gated `/staff`, CDN, image service) untested per PR.
4. **Fix or prune the 36 failing specs** before making E2E blocking. Making it blocking would also need GitHub Pro or a public repo, because branch protection returns 403 today.
5. **Should D.1 smoke the custom domain or `client_payload.url`?**
   - The custom domain is public, needs no secret, and catches DNS and domain-alias regressions.
   - The deployment URL tests that exact build, but it needs the bypass secret in a run on `main`.

---

## Decision (2026-11-09)

- **PR E2E:** Option B. CI builds with `next build`, serves with `next start`, and runs Playwright against `localhost`, with **no secrets**: the public Sanity id/dataset, a throwaway `AUTH_SECRET`, and empty email/Sanity tokens. Dependabot PRs get exactly the same run, and there's nothing for them to reach. The wait-for-vercel-preview step and the Vercel bypass secret are removed.
- **Production smoke:** `post-deploy-smoke.yml` runs on `repository_dispatch` `vercel.deployment.success`, filtered to `getgo-travel-blej` and `production`, against the public `https://www.getgotravel.com.vn`. Dispatch events were enabled with `disableRepositoryDispatchEvents: false`. GitHub Deployments stay **off**.
- **Stale specs:** the failing and flaky specs are quarantined (skipped with an issue reference) until they're fixed or pruned.
- **Gate:** CI is advisory. Branch protection isn't available on this private Free-plan repo.
- **Revisit when** #14 makes the dataset private. The CI build will then need a read-only viewer token, kept away from Dependabot runs.

## Update (2026-11-11)

- **Push runs:** CI now also runs on every push to `main`, with no path filters on that trigger (#22, ADR-0001). It stays advisory until Vercel Deployment Checks require `checks` (#23).
- **Open question 2, the second Vercel project `getgo-travel`:** it still builds this repo, though its dashboard shows `Teiger212/getgo-travel-legacy`.
  - **Cause:** the original repo was renamed `getgo-travel-legacy` (repo ID `1181479538`), and the new `Teiger212/getgo-travel` (ID `1451069449`) was created on 2026-11-09. The old project's Git link keeps the legacy repo ID but still carries the name `Teiger212/getgo-travel`. Vercel evidently routes pushes by that name: deployment `getgo-travel-npzxa7509` records repo ID `1451069449`.
  - **Effect:** every push and PR builds twice. The old project fails with `DECRYPTION_FAILED` (it has no dotenvx key) and posts a red `Vercel` status and PR comment. It serves no domain; `www` and the apex domain are on `getgo-travel-blej`.
  - **Recommended:** **Disconnect** its Git link. That's reversible: the project and its `getgo-travel.vercel.app` alias stay. Deleting the project is the one-way alternative. Owner decision pending.
- **Smoke trigger (#23):** Post-Deploy Smoke now runs on `vercel.deployment.promoted`, not `success`. With Deployment Checks on, a ready build waits for CI, so `success` fires while www still serves the previous deployment. This supersedes Option D's `success` recommendation. The `ignoreCommand` behavior in Option A no longer applies: the ignore script is removed.
