# Keeping Production Secrets Out of Vercel Preview Builds

**Question:** How do we stop Vercel preview builds, especially Dependabot previews that install new third-party versions, from decrypting the production secrets in `.env.production` (dotenvx)?
**Researched:** 2026-11-09
**Confidence:** HIGH on the mechanics. Each one is backed by a primary doc, by source in `node_modules`, or by a local test. MEDIUM on the staging design, which has not been built yet.

Primary sources only. **Verified locally** means it was run on this machine, against a dummy dotenvx file in the scratchpad (no real secret was decrypted) or against read-only Vercel and Sanity APIs. No setting was changed.

---

## Current exposure (verified)

- **Vercel env:** the only project variable is `DOTENV_PRIVATE_KEY_PRODUCTION`. It is stored twice, both `type: sensitive`, with one entry targeting `production` and one targeting `preview` (`vercel api /v10/projects/getgo-travel-blej/env`). No custom environments exist yet. The team is on **Pro**.
- **Dependabot previews decrypt everything.** Build log of `dpl_DGeeuFXdWJzXbsDbooASCjASvXhA`, branch `dependabot/npm_and_yarn/prod-deps-…`:
  - `Running "bash scripts/vercel-ignore-build.sh"` runs first. Then pnpm 10.32.1 installs. Then `pnpm run build` → `⟐ injected env (14) from .env.production · dotenvx@1.65.0`.
  - All 14 values are therefore in `process.env` of the `next build` process: `AUTH_SECRET`, `AUTH_GOOGLE_ID/SECRET`, `RESEND_API_KEY`, `SANITY_API_TOKEN`, `SANITY_REVALIDATE_SECRET`, `N8N_WALKIN_SECRET`, the contact/from addresses and the Sanity id/dataset.
  - **Correction to the brief:** `.env.production` has **no** Twenty, n8n webhook URL or Upstash keys. Those exist only in `.env.development` or `.env.example`.
- **What the key reaches beyond the build:** the key also lives in the runtime env of every existing preview deployment. Vercel says env changes "only apply to new deployments" ([Env vars](https://vercel.com/docs/environment-variables)). Retention is 30 days, keeping 10.
- **Fork protection does not help here.** Git Fork Protection only gates PRs "from a fork", "to protect from leaking … environment variables and the OIDC Token" ([Security settings › Git fork protection](https://vercel.com/docs/project-configuration/security-settings#git-fork-protection)). Dependabot pushes same-repo `dependabot/*` branches, so they are ordinary previews.
  - GitHub, by contrast, treats Dependabot-triggered workflows "as if they were opened from a repository fork". They get "a read-only `GITHUB_TOKEN`" and no normal secrets ([Troubleshooting Dependabot on Actions](https://docs.github.com/en/code-security/dependabot/troubleshooting-dependabot/troubleshooting-dependabot-on-github-actions)).
  - That is why removing Actions secrets was enough on GitHub. Vercel has no equivalent default.
- **Side finding:** in the same log the ignore script printed `could not resolve merge-base with origin/main — proceeding with build`. The path filter in `scripts/vercel-ignore-build.sh` therefore never skips a preview on Vercel.

## 1. What Vercel offers

| Control | What it does | Helps here? |
|---|---|---|
| **Per-environment targeting** | Preview variables apply to "any Git branch that does not match the Production Branch". Docs FAQ: "Do preview deployments use production environment variables? No" ([Environments FAQ](https://vercel.com/docs/deployments/environments#do-preview-deployments-use-production-environment-variables)). | **Yes, and it is the root fix.** Isolation is the default. This project broke it by also targeting the prod key at `preview`. |
| **Branch-specific Preview vars** | "Any branch-specific variables will override other preview environment variables with the same name" ([Env vars › Preview](https://vercel.com/docs/environment-variables#preview-environment-variables)). | Partly. They override per branch but cannot *remove* a variable for `dependabot/**`. |
| **Secret ("Sensitive") type** | "Write-only after saving". Values are redacted from build logs if ≥32 chars ([Config and Secret](https://vercel.com/docs/environment-variables/sensitive-environment-variables)). | No. It hides the value from people, not from code running in the build. |
| **Separate Production Secret Values** (team policy, owner-only) | "Each Secret must use a different value in Production than in Preview, Development, and custom environments" (same page). | Yes, as a guardrail that stops the shared key from coming back. |
| **Custom Environments** | Pro gets 1 per project. Each has its own branch tracking, domain and variables. `VERCEL_ENV` is `preview` inside one; `VERCEL_TARGET_ENV` returns its name ([Environments](https://vercel.com/docs/deployments/environments#custom-environments), [System env vars](https://vercel.com/docs/environment-variables/system-environment-variables)). | Yes, for the planned `staging`. |
| **`git.deploymentEnabled`** | Branch → boolean map using minimatch. "If a branch matches multiple rules and at least one rule is `true`, a deployment will occur" ([Git configuration](https://vercel.com/docs/project-configuration/git-configuration#git.deploymentenabled)). | Yes. No deployment is created, so no build runs and no key is read. |
| **Ignored Build Step** (`ignoreCommand`) | Runs "when your deployment enters the `BUILDING` state". Exit 0 → `CANCELED`. Canceled builds "count towards your deployment quotas and concurrent build slots" ([Project settings › Ignored Build Step](https://vercel.com/docs/project-configuration/project-settings#ignored-build-step)). The log shows it runs **before** install. | It works, but it is second-best: it still creates a deployment. It runs in the build container, and the docs only promise *system* env vars there, so whether project vars are also present is undocumented. |
| **Deployment Protection** (here `all_except_custom_domains` = Standard) | Controls "who can access your preview and production URLs" ([Deployment Protection](https://vercel.com/docs/deployment-protection)). | No. It gates viewers, not the code that runs during the build. |

**Glob trap (verified locally with minimatch):** `dependabot/*` does **not** match `dependabot/npm_and_yarn/prod-deps-8ac8e2d4ff`, because `*` stops at `/`. Use `dependabot/**`, which matches both the npm and the github_actions branches.

**What skipping Dependabot previews costs:** you lose Vercel's own build of the bump: the adapter, Node 24.x and function bundling. Very little is lost, because `ci.yml`'s `e2e` job already does a full `next build` + `next start` + Playwright run on every PR with **no secrets** (see `docs/research/e2e-in-ci.md`, Decision). A Vercel-only build break would surface on the `main` production build. That build would fail, and the last good deployment stays live.

## 2. dotenvx and `@dotenvx/next-env`

- **dotenvx convention:** one file per environment, each with its own keypair. "Note the `DOTENV_PRIVATE_KEY_CI` ends with `_CI`. This instructs `dotenvx run` to load the `.env.ci` file" (dotenvx README › Multiple Environments, in `node_modules/@dotenvx/dotenvx/README.md`).
  - This only applies when `-f` is omitted. Our build passes `-f .env.production` explicitly.
  - `--convention nextjs|flow` picks files from `DOTENV_ENV || NODE_ENV` (`src/lib/helpers/conventions.js`). `nextjs` only accepts development, test or production. `flow` would load `.env.preview` if `DOTENV_ENV=preview`.
- **Env precedence:** "environment variables already present take precedence over `.env` files" (README › Environment Variable Precedence). Next.js documents the same order, with `process.env` first ([Next.js env load order](https://nextjs.org/docs/app/guides/environment-variables#environment-variable-load-order)).
- **Missing key behavior:** without `--strict`, decryption failure is non-fatal (README › `run --strict`).
- **How `@dotenvx/next-env@2.5.6` picks files** (`dist/index.cjs`, `loadEnvConfig`, the `bm` function):
  - It uses `NODE_ENV==="test" ? "test" : dev ? "development" : "production"` and loads `.env.{mode}.local`, `.env.local`, `.env.{mode}`, `.env`.
  - It **never reads `VERCEL_ENV`** and never loads `.env.preview` or `.env.staging`. On Vercel it always reads `.env.production`, at build and at runtime. Issue #11 is what made us add it.
  - Keys come from every `DOTENV_PRIVATE_KEY*` in `process.env` and are matched to a file **by derived public key, not by variable name**.
  - A variable already in `process.env` is never overwritten.
- **Verified locally** (dummy `.env.production`, fresh keypair, scratchpad):

| Run | Result |
|---|---|
| No key | Logs `☠ [DECRYPTION_FAILED] could not decrypt …` and continues. The values stay as `encrypted:…` **strings**. |
| Same private key exported as `DOTENV_PRIVATE_KEY_PREVIEW` | Decrypts `.env.production` fine, so the variable name is irrelevant. |
| No key, plus `AUTH_SECRET=override RESEND_API_KEY=` in env | Env wins: `override` and `""`. |
| File renamed to `.env.preview` | Not loaded at all (`loadedEnvFiles: []`). |
| **CLI** `DOTENV_PRIVATE_KEY_STAGING=<key> dotenvx run -f .env.production` | **Injects ciphertext.** The CLI picks the key by a name derived from the filename, not by public key. Because env wins, next-env can't repair it afterwards. |
| CLI `dotenvx run -f .env.missing -- true` | Exits 0. A missing file is non-fatal. |

**Consequence:** a preview without the prod key builds fine, as `ci.yml` already proves. But every key we don't override is a non-empty ciphertext string, not `undefined`. Keeping separate `.env.preview`/`.env.staging` files only works if the build **copies the chosen file over `.env.production`** (Step 3).

## 3. Threat model

- **The classic vector is install scripts.** OWASP CICD-SEC-3: malicious packages are "immediately executed after download" via "pre-install scripts", leading to "credentials theft". Its advice: "Run install scripts in a separate context without access to secrets" ([OWASP CICD-SEC-3](https://owasp.github.io/www-project-top-10-ci-cd-security-risks/CICD-SEC-03-Dependency-Chain-Abuse)).
  - Vercel cannot separate install from build. The install command runs "during the build step" ([Configure a build](https://vercel.com/docs/builds/configure-a-build#install-command)), with the project's env vars.
- **pnpm blocks most dependency install scripts, but not all.** "Since v10, pnpm doesn't run the lifecycle scripts of dependencies unless they are listed in `onlyBuiltDependencies`" ([pnpm 10 settings](https://pnpm.io/10.x/settings)).
  - Our allowlist is `sharp`, `@biomejs/biome`, `esbuild`, `@parcel/watcher`, `@swc/core` and `msw`. Those six still run their scripts, and they are frequent Dependabot bumps.
  - Vercel log: `Ignored build scripts: @google/genai, @sentry/cli, msw, protobufjs`. `msw` shows as ignored even though it is allowlisted; that is observed but not explained.
  - The root project's own `prepare` (husky) also ran.
- **The bigger hole is build-time code.** Everything `next build` evaluates runs inside `dotenvx run` with the 14 decrypted values in `process.env`:
  - `next.config.ts` and its plugins (Sentry)
  - PostCSS/Tailwind
  - `tsx` in `prebuild`
  - every server module imported during static generation

  Script blocking does nothing against this. **The only real control is that a build never receives the key unless it needs it.** Cooldown, release age and script blocking reduce risk; they do not isolate secrets.
- **Delay helps.** Dependabot already applies "a default cooldown of 3 days to version updates". Cooldown does not apply to security updates ([Dependabot options › cooldown](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference#cooldown--)). pnpm `minimumReleaseAge` defaults to 0 in 10.x (added in 10.16.0); `strictDepBuilds` defaults to `false` (added in 10.3.0) ([pnpm 10 settings](https://pnpm.io/10.x/settings)).
- **Least privilege:** OWASP CICD-SEC-6: "each set of credentials follows the principle of least privilege". "Avoid sharing the same set of credentials across multiple contexts" ([OWASP CICD-SEC-6](https://owasp.github.io/www-project-top-10-ci-cd-security-risks/CICD-SEC-06-Insufficient-Credential-Hygiene)).
- **Residual risk even after the fix:** new dependency code first meets production secrets in the `main` production build, after a human merges. Isolation buys a review window (CI + cooldown), not immunity.
- **AUTH_SECRET is the sharpest exposure.** Auth.js derives the session-JWT key from it (`@auth/core@0.41.2` `jwt.js`: `encode` → `getDerivedEncryptionKey` → `hkdf("sha256", secret, salt, …)`). Anyone holding it can mint a valid production `/staff` session.

## 4. What a preview actually needs (`process.env` grep of `src/` plus root config)

| Variable | Used at | Preview needs? |
|---|---|---|
| `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET` | Build: inlined, and the queries run (`src/sanity/env.ts`) | **Required, plaintext.** Both datasets are publicly readable without a token (verified with an unauthenticated `curl` to `/data/query/production` and `/staging`). Sanity: "unauthenticated users have read access to published documents" ([HTTP auth](https://www.sanity.io/docs/content-lake/http-auth)). |
| `AUTH_SECRET` | Runtime: `src/proxy.ts` wraps every page request in `auth()` | **Required: its own random value**, never prod's. `ci.yml` uses a throwaway. |
| `SANITY_API_TOKEN` | Runtime, draft mode only (`src/sanity/lib/fetch.ts:81`). `sanityWriteClient` (`client.ts:21`) has no caller. | No. Draft mode needs `SANITY_PREVIEW_SECRET`, which is unset everywhere. If #14 makes the dataset private, use a **Viewer** token ("Read-only access to all datasets", [Roles](https://www.sanity.io/docs/user-guides/roles)). |
| `RESEND_API_KEY`, `RESEND_FROM_*`, `CONTACT_*` | Runtime: contact form (`src/lib/contact-email.ts:62`) and shortlist (`src/app/actions/shortlist.ts:224`) | Optional. With none, forms fail on previews. If wanted, use a separate **`sending_access`** key restricted to a domain: "Can only send emails" ([Resend › Create API key](https://resend.com/docs/api-reference/api-keys/create-api-key)). Never the full-access key. |
| `AUTH_GOOGLE_ID/SECRET` | Runtime: `/staff` sign-in | No. `/staff` is `notFound()` on previews (`src/app/staff/layout.tsx:12`). |
| `N8N_WALKIN_SECRET` | Runtime: walk-in action | No. It returns `unauthorized` when `VERCEL_ENV==="preview"` (`walk-in.ts:23`). |
| `SANITY_REVALIDATE_SECRET` | Runtime: webhook route | No. The webhook targets production. |
| Sentry, GA, Upstash, Twenty | Not in `.env.production` | Not applicable. |

---

## Recommendation (ranked by effort)

### Step 1: quick win today (dashboard, plus one line in `vercel.json`)

1. **Delete the Preview-targeted `DOTENV_PRIVATE_KEY_PRODUCTION`** entry and keep the Production one.
2. **Add Preview-scoped variables** that mirror the `ci.yml` `e2e` env:
   - `NEXT_PUBLIC_SANITY_PROJECT_ID=d5dxb0ck` (Config)
   - `NEXT_PUBLIC_SANITY_DATASET=production` (Config; `staging` is an option)
   - `AUTH_SECRET=<fresh random>` (Secret)

   Env beats file, so these replace the undecryptable ciphertext (verified above).
3. **`vercel.json`:** add `"git": { "deploymentEnabled": { "dependabot/**": false } }`. Dependabot gets no Vercel build, and CI's secretless E2E stays its gate.
4. **Delete existing preview deployments.** They still hold the key in their runtime env. Then push a trivial branch to confirm a keyless preview builds and renders.
5. **Rotation:** see open decision 1.

**What breaks or degrades on previews:**
- The contact form and shortlist email fail. With ciphertext values, Resend rejects the call. If a var were set to `""`, `new Resend("")` would throw "Missing API key" at `shortlist.ts:224`.
- Build logs show one `DECRYPTION_FAILED` line.
- Nothing else changes, since `/staff` and walk-in are already off on previews.

### Step 2: hardening (small repo PR)

- `.github/dependabot.yml`: an explicit `cooldown: { default-days: 7 }` (the default is 3).
- `pnpm-workspace.yaml`:
  - `strictDepBuilds: true`, so a new dependency with an install script fails the install instead of being silently skipped.
    - **Only after** you add `ignoredBuiltDependencies: [@google/genai, @sentry/cli, protobufjs]` and resolve why `msw` is ignored despite being allowlisted. Otherwise every install fails on today's 4 unreviewed packages.
    - Run `pnpm install` locally before pushing.
  - `minimumReleaseAge: 4320` (3 days). **Verify first** that it doesn't block frozen-lockfile installs of Dependabot *security* PRs, which bypass cooldown.
  - Re-check whether `msw` and `@parcel/watcher` really need to build on Vercel.
- **Team policy "Require Separate Values"**, so Production secrets can never be shared with Preview again.
- **Fix the ignore script's merge-base fetch, or drop it.** Today it never skips.

### Step 3: fuller fix, alongside the `staging` custom environment

1. Commit `.env.staging`, encrypted with its **own** keypair (`dotenvx encrypt -f .env.staging` → `DOTENV_PRIVATE_KEY_STAGING`). It holds:
   - Sanity `staging` dataset
   - a Viewer token, if needed
   - a staging `AUTH_SECRET`
   - a domain-restricted `sending_access` Resend key
   - a staging-only Google OAuth client, if `/staff` must work there

   Optionally commit `.env.preview` too, if previews ever need more than the 3 plain vars.
2. Put only `DOTENV_PRIVATE_KEY_STAGING` on the `staging` custom environment (Secret type). Production keeps only its own key.
   - When you create the environment, do **not** use "Import variables" from Production. That copies the prod key in.
3. Point `vercel.json` `buildCommand` at a script that switches on `VERCEL_TARGET_ENV`:
   - `production` → `pnpm build` (unchanged).
   - `staging` → `cp .env.staging .env.production && pnpm gen:n8n-schemas && next build`.
     - Skip `dotenvx run` here: the CLI would inject ciphertext (verified).
     - next-env decrypts the copied file with the staging key, at build and at runtime, because it matches keys by public key (verified).
   - Anything else → `rm -f .env.production && pnpm build`. The missing file is non-fatal (verified), and no ciphertext ships with previews at all.
4. Code: `/staff` (`layout.tsx`, `proxy.ts`) and `walk-in.ts` key off `VERCEL_ENV`, which is `preview` on staging. If staging should behave like prod, switch those checks to `VERCEL_TARGET_ENV`.

## Open decisions for the owner

1. **Rotate the production service credentials?** Every Dependabot preview so far ran third-party build code with all 14 values in memory.
   - Rotating the dotenvx keypair alone does nothing: the old key plus git history still decrypts every past value.
   - If you rotate, do the services themselves: AUTH_SECRET (this logs out staff), the Resend key (and downgrade it to `sending_access`), the Sanity token (use a Viewer token, or drop it), the Google OAuth secret, the N8N and revalidate secrets.
   - Conservative answer: yes for AUTH_SECRET and Resend at minimum.
2. **Dataset for previews:** `production` (realistic) or `staging` (safe if #14 makes production private)?
3. **Should previews send email at all?** None, or a separate domain-restricted `sending_access` key that delivers to a test inbox.
4. **Skip Dependabot previews entirely** (recommended), or keep them keyless as a Vercel-runtime signal?
5. **Vercel empty values:** not verified whether Vercel stores `""`. Step 1 avoids depending on it.
