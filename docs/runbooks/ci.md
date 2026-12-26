# CI runbook

Pipelines for pull requests and `main`, set up in Task 0. Release-please arrived with P1-14;
production deploys to Hetzner + Coolify, preview deployments and the GHCR image follow with P1-28
(ADR-0006, `docs/deploy-hetzner.md`), Lighthouse CI with P1-27.

## Workflows

| Workflow | Trigger | Jobs |
|---|---|---|
| `.github/workflows/ci.yml` | every PR, push to `main` | `lint`, `typecheck`, `test`, `build`, `e2e`, `perf`, `lighthouse`, `secrets`, `audit` |
| `.github/workflows/pr-title.yml` | PR opened, edited, pushed to, reopened | `pr-title` (commitlint on the PR title; an invalid title is repaired from the PR's first commit by `scripts/ci-pr-title.sh`; an edit re-runs only this workflow) |
| `.github/workflows/codeql.yml` | PRs to `main`, push to `main`, weekly | CodeQL for `javascript-typescript` and `actions` |
| `.github/workflows/release-please.yml` | push to `main` | opens/updates the release PR; merging it tags `vX.Y.Z` and publishes a GitHub release |
| `.github/dependabot.yml` | weekly (npm), monthly (actions) | grouped update PRs |

### `pr-title.yml` job

| Job | Runs | Blocks merge |
|---|---|---|
| PR title (Conventional Commit) | commitlint on the PR title, which becomes the squash commit | yes (PRs only) |

### `ci.yml` jobs

| Job | Runs | Blocks merge |
|---|---|---|
| Lint | `pnpm format:check` + `pnpm lint` (ESLint incl. package boundaries) + `pnpm check:architecture` (dependency graph, V-17) | yes |
| Typecheck | `pnpm typecheck` | yes |
| Unit tests (coverage) | `pnpm coverage`; per-package gates; coverage uploaded as artifact `coverage` | yes |
| Build | `pnpm build` | yes |
| E2E (Playwright, Chromium / Firefox / WebKit) | one job per browser (`--project`) on the production build: Chromium runs every spec, Firefox and WebKit run `demo.spec.ts`; first checks that the e2e fixtures are up to date (`e2e:fixtures:check`); report + traces uploaded on every run (`playwright-report-<browser>`) | yes |
| Performance budgets (bundle, benchmarks) | gate-script unit tests, `pnpm budget:bundle` (first-load JS of `/`), `pnpm bench:gate` (10k/100k/1M rows vs `perf/bench-baseline.json`); how to update baselines: `docs/performance.md` | yes |
| Lighthouse CI | `pnpm lhci` on `/de` and `/en` (budgets in `lighthouserc.json`); reports uploaded as `lighthouse-reports` | yes |
| Secret scan (gitleaks) | full history scan | yes |
| SBOM (CycloneDX) | `anchore/sbom-action` writes `sbom.cdx.json` from the lockfile; kept as artifact `sbom.cdx.json` | no (artifact only) |
| Dependency audit | `pnpm audit --prod --audit-level=high` | **no** (see below) |

Common setup lives in `.github/actions/setup` (pnpm from `packageManager`, Node from `.nvmrc`,
pnpm store cache, `pnpm install --frozen-lockfile`, Turborepo cache per job). The e2e job restores
the build job's Turborepo cache, so its `build` step is a cache hit. Playwright browsers are cached
per Playwright version.

`@playwright/test`, `playwright-core` and `@axe-core/playwright` are pinned to exact versions
(1.63.0, 1.63.0, 4.13.0) on purpose. Playwright 1.65 ships Firefox 159, which crashes the page
("Page crashed") in the XLSX and axe specs of `demo.spec.ts` (CI run #172, reproduced locally).
`playwright-core` is listed so axe's peer resolves to the same version as `@playwright/test`;
otherwise the two `Page` types differ and `tsc` fails. Move all three together, and only after
`pnpm --filter @vorchain/web test:e2e` passes in Firefox.

Security settings: default `permissions: contents: read`, jobs widen only what they need
(`pull-requests: read` for gitleaks, `security-events: write` for CodeQL). Every action is pinned
to a commit SHA with the version in a comment; Dependabot keeps them current. `concurrency`
cancels superseded runs of the same PR or branch.

### Why the audit job is non-blocking
A new advisory in a transitive dependency would otherwise block every unrelated PR until upstream
ships a fix. The job uses `continue-on-error: true`, so it shows as failed but does not fail the
workflow. Triage: check the advisory, update or override the dependency in a `build(deps)` PR. Make
it blocking (remove `continue-on-error`) once the dependency set is stable (review at P1-27).

## Required status checks (manual GitHub setting)
Branch protection for `main` is not stored in the repo. Set it in *Settings -> Rules* (or
*Branches*): require a PR, 1 approving review (CODEOWNERS), linear history, squash merge only,
no force pushes or deletions, and these required checks:
`Lint`, `PR title (Conventional Commit)`, `Typecheck`, `Unit tests (coverage)`, `Build`,
`E2E (Playwright, Chromium)`, `E2E (Playwright, Firefox)`, `E2E (Playwright, WebKit)`, `Performance budgets (bundle, benchmarks)`, `Lighthouse CI`,
`Secret scan (gitleaks)`,
`Analyze (javascript-typescript)`, `Analyze (actions)`.

## Releases (release-please, ADR-0009)
- Every push to `main` updates one open release PR (`chore: release X.Y.Z`) with the next
  version and the `CHANGELOG.md` entry, computed from the Conventional Commit PR titles. `feat`
  bumps the minor version and `fix` the patch until `1.0.0` (`bump-minor-pre-major`). The first
  release is `0.1.0`.
- Merging the release PR tags `vX.Y.Z`, updates `package.json` and publishes a GitHub release.
  Config: `release-please-config.json`, state: `.release-please-manifest.json` (do not edit by
  hand, except to force a version). `CHANGELOG.md` is generated, so Prettier ignores it.
- **Secret `RELEASE_PLEASE_TOKEN`** (repository secret). Without it the workflow falls back to
  `GITHUB_TOKEN`, which works but cannot trigger other workflows: CI does not run on the release PR
  and the `release: published` deploy (P1-28) does not fire. To set it up, create a
  **fine-grained personal access token** limited to this repository with *Contents*, *Pull requests*
  and *Issues* (labels on the release PR), each *read and write*, expiry 1 year, and save it under Settings ->
  Secrets and variables -> Actions.
- **Rotation:** before the token expires (calendar reminder), create a new one with the same
  permissions, replace the secret value, then delete the old token in GitHub settings. If a token
  leaks, delete it first; the workflow keeps working on the fallback until the new one is set.

## Common failures
| Symptom | Fix |
|---|---|
| `ERR_PNPM_OUTDATED_LOCKFILE` | Run `pnpm install` locally and commit `pnpm-lock.yaml`. |
| `ERR_PNPM_IGNORED_BUILDS` after adding a package | Decide in `pnpm-workspace.yaml` `allowBuilds` (prefer `false` for packages with prebuilt binaries). |
| Version rejected by `minimumReleaseAge` | Wait a day, or add the exact version to `minimumReleaseAgeExclude` after reviewing it. |
| PR title check fails | Only when the first commit is not a Conventional Commit either (the check repairs the title from it otherwise). Rename the PR to `type(scope): summary` with a type and scope from AGENTS.md §7 (`gh pr edit <n> --title "..."`). Only the `PR title` workflow re-runs. Create PRs with `gh pr create --title`, never let GitHub derive the title from the branch name. |
| E2E fails | Download the `playwright-report` artifact; open `trace.zip` at https://trace.playwright.dev. |
| Coverage below threshold | Add tests; lowering a gate needs an ADR (ADR-0008). |

## Local notes
- `pnpm install` runs `lefthook install` (the `prepare` script). Hooks: Prettier + ESLint on staged
  files, commitlint on the message. Skip once with `LEFTHOOK=0 git commit ...` (CI still checks).
- If the Playwright CDN is not reachable from your network (it answered HTTP 403 "not available in
  your location" on the owner's machine in Sep 2026), point Playwright at another mirror with
  `PLAYWRIGHT_DOWNLOAD_HOST`, or run e2e only in CI.

## Security headers and CSP (V-16)
`apps/web/src/lib/security-headers.ts` is the one place for the headers; `next.config.ts` applies
them in production builds only (`next dev` needs eval). `/demo` alone may connect to loopback or
`https:` hosts, because the optional AI explanation calls a model host the visitor types in
(ADR-0018). Every other page may connect to its own origin only. Scripts and styles keep
`'unsafe-inline'`: pages are static, so there is no nonce, and Next writes inline bootstrap code.
Tests: `security-headers.test.ts` (policy text) and `e2e/csp.spec.ts` (real headers from
`next start`, zero violations on the landing page and the demo with the sample loaded).
No file content leaves the browser while AI is off: `e2e/demo.spec.ts` "privacy" (every request
recorded, none carries the marker; AI is off by default) and `e2e/demo-ai.spec.ts` (no model request before consent and a click).
