# Agents & Workflows

AI-assisted development setup for this project. Read this before using Claude Code or any AI tooling here.

## Workflow: Matt Pocock skills

Default workflow for all non-trivial work, via the `mattpocock-skills` plugin. Issues live in GitHub Issues on `Teiger212/getgo-travel`; skill config is in `docs/agents/`.

| Command | When to use |
|---------|-------------|
| `/grill-with-docs` | **Start here.** Interview that sharpens an idea and records terms in `GLOSSARY.md`, decisions in `docs/adr/` |
| `/prototype` | A question that needs runnable code to answer (state model, UI) |
| `/to-spec` → `/to-tickets` | Multi-session work: spec, then tracer-bullet issues with blocking edges |
| `/implement` | One ticket (or small work in-context). Drives `/tdd`, closes with `/code-review` |
| `/implement-spec` | Whole spec in one run, parallel implementers on an integration branch |
| `/diagnosing-bugs` | Hard bugs: tight feedback loop first, then fix + regression test |
| `/triage` | Incoming issues/requests you didn't write |
| `/pr` | PR bodies |
| `/wizard` | Steps only a human can take (dashboards, credentials, cutovers) |
| `/retro` | After a build — improves the environment, not the code |

Keep grill → spec → tickets in one context window; `/clear` between `/implement` runs. Unsure which skill? `/ask-matt`.

Quality gates: `/code-review` per ticket → `getgo-review` skill before merge → `/cso` + `/benchmark` before launch.

## Custom Claude agents (`.claude/agents/`)

Auto-routed by description. Invoke explicitly when needed.

| Agent | Purpose |
|-------|---------|
| **`sanity-query-writer`** | Writes/reviews GROQ queries and mappers. Enforces parent-doc + `*Translation` child pattern with `coalesce()` fallback, image pipeline (`urlFor + auto("format").quality(80)`), LQIP typing, typegen discipline |
| **`i18n-enforcer`** | Verifies next-intl correctness across 5 locales. Forbids `next/link` / `next/navigation` imports, checks `setRequestLocale`, validates metadata exports, cross-product `generateStaticParams`, key parity across `messages/*.json` |
| **`content-linter`** | Terminology ("Ha Long" two words, "travelers" not "tourists"), no scam-anxiety framing, no `dark:` classes, anti-AI-slop checks |
| **`ceo`** | Strategic decisions, launch sequencing, business-model tradeoffs. Refuses generic MBA advice |
| **`cmo`** | Marketing strategy, brand positioning, SEO/content direction. Owns anti-slop principles |
| **`cto`** | Technical architecture, dependency hygiene, security posture, ops readiness. Refuses architecture astronautics |

## Project skills (`.claude/skills/`)

Loaded progressively via description match. Compose with the Matt Pocock skills.

| Skill | Purpose |
|-------|---------|
| **`getgo-review`** | Project-specific pre-ship checklist. Run alongside `/review`, `/qa`, before `/ship` |
| **`next-best-practices`** | Next.js 16 conventions: file structure, RSC boundaries, async APIs, metadata, route handlers |
| **`sanity-best-practices`** | Schema design, GROQ queries, TypeGen, Visual Editing, migrations |
| **`seo-aeo-best-practices`** | SEO + AI answer-engine optimization: metadata, OG, JSON-LD, hreflang, EEAT |

## MCP servers

Configured permissions in `.claude/settings.local.json`:

| Server | Use |
|--------|-----|
| **GitHub** (via `gh` CLI) | Issues, PRs, code search, releases |
| **Playwright MCP** | Browser automation. Prefer `evaluate` over `snapshot` — snapshots dump full DOM (~14k tokens/page) |
| **Chrome DevTools MCP** | Console, network, performance traces, lighthouse |
| **prompts.chat MCP** | Skill discovery |

## Safety: git guardrails

Global pre-tool hook blocks dangerous git commands before execution:

- `git push` (any remote) — confirmation required
- `git reset --hard`
- `git clean -f`
- `git branch -D`
- `git checkout .` / `git restore .`

Lives at `~/.claude/hooks/block-dangerous-git.sh`, registered in `~/.claude/settings.json`.

Git hooks (husky): pre-commit runs `biome check --write` on staged files via lint-staged; pre-push runs `tsc --noEmit` + Biome errors on `src/`. Hooks are advisory (`--no-verify` skips them); CI on every push to `main` is the backstop.

## CI/CD

Trunk-based delivery gated by Vercel Deployment Checks ([ADR-0001](docs/adr/0001-trunk-based-delivery-gated-by-vercel-deployment-checks.md)); no secrets in GitHub or non-production builds ([ADR-0002](docs/adr/0002-no-production-secrets-in-github-or-non-production-builds.md)).

- Every push to `main` runs CI (no path filters). Vercel builds it but holds production until the **`Lint, Typecheck, Test`** check passes; a red push never goes live. E2E isn't in the gate yet (#28).
- After promotion, Post-Deploy Smoke checks www and opens a "Production smoke test failed" issue assigned to the owner on failure.
- GitHub Actions holds no secrets. Previews don't get the production key; Vercel skips `dependabot/**` branches. Dependabot PRs are merged by hand.
- Staging is an optional pre-flight, built when a risky change first needs it.

The full pipeline notes and the **rollback runbook** live in `CLAUDE.md` (CI/CD section).

## Worktrees (`.claude/worktrees/agent-*`)

Parallel feature branches for agent work. When operating in one:

- Verify CWD — default is the main repo, not the worktree
- Use absolute paths for file operations
- Symlink `node_modules` from main repo (don't `pnpm install` per worktree)
- Restart dev server after module-level constant changes (Turbopack caches them)
- Run `biome check --write` after cherry-picking commits out (the `--no-verify` shortcut skipped formatting on the way in)

## Conventions

- **Default to `/grill-with-docs`** for any work beyond trivial edits
- **Commit messages**: no Claude co-authoring or attribution lines. Write as if a human wrote them
- **Sanity migrations**: `--dry-run` first, back up with `pnpm exec sanity dataset export` before `--commit`
- **API credits**: use Anthropic API sparingly — prefer local heuristics, scripts, keyword matching. When LLMs are required, use the cheapest model that works (Haiku for IC, reserve Opus for orchestrate/plan)
- **Tours/Cruises in Sanity**: parent + `*Translation` child pattern. Structural fields go on the parent; localized fields go on the translation
- **Branching**: small changes push straight to `main`; larger ones go through a PR off `main` so `/code-review` has a diff. No stacked PRs (skips CI gating, causes base-retarget friction)
- **Image picks**: show preview URLs and let a human choose — don't auto-pick from filename/slug heuristics

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
