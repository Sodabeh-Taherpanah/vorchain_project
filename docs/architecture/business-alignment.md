# Business alignment: why the architecture looks the way it does

Each business promise of Vorchain maps to a structural rule, the check that enforces it and the
test that proves it. If a rule has no check, it is a wish. Related: [architecture](README.md) ·
[threat model](threat-model.md) · [ADRs](../adr/README.md) · [spec](../spec/phase-1-demo.md).

## 1. The business in three lines
- **Who pays:** German Mittelstand manufacturers (50 to 500 employees). Buyers are cautious about
  where their supplier and stock data goes.
- **What we sell:** warning about shortages the ERP does not show, by adding each supplier's real
  delay (80th percentile, working days) to the promised date.
- **Phase 1 goal:** one link that explains, proves (demo) and converts (contact form for a free
  "Engpass-Check"). The repo doubles as a technical portfolio.

## 2. Promise, rule, check, test
| Business promise | Architecture rule | Enforced by | Proven by |
|---|---|---|---|
| "Ihre Daten verlassen nie Ihren Browser" (trust is the sale) | Files are parsed and analysed in a Web Worker only; no upload, log or analytics on file content ([ADR-0003](../adr/0003-client-side-processing-in-web-worker.md)) | ESLint parsers purity and privacy rules; CSP `connect-src 'self'` on every page except `/demo` (V-16) | `e2e/demo.spec.ts` "privacy": no request carries the file marker; `e2e/csp.spec.ts` |
| AI is optional and the visitor decides ([ADR-0018](../adr/0018-ai-explanation-in-the-web-app.md)) | Only `src/ai/gateway.ts` may import `@vorchain/llm`, lazily; only derived facts leave | ESLint `llm-only-via-gateway`; `pnpm check:architecture` (V-17) | `e2e/demo-ai.spec.ts`: off by default, no request before consent and click, facts keys only |
| "The numbers are right" (a planner acts on them) | `@vorchain/engine` is pure and deterministic; `asOf` is passed in; matches the Python prototype ([ADR-0005](../adr/0005-pure-engine-with-python-parity-tests.md)) | ESLint `engine-purity` and `engine-determinism`; `pnpm check:architecture` fails if the engine imports UI, network, AI, Node or another internal package | Parity tests on `reference/python-prototype/golden`; fast-check properties; Stryker 96.6 % (V-14) |
| "Every warning says why and what to do" | Every alert carries reason and next-action codes; text comes from i18n | Engine types (`reasonCodes`, `actionCodes`); ESLint `no-jsx-literals` | Engine unit tests per rule; `explanation-facts.test.ts` |
| German first, English second | All UI text through next-intl; `de` default | ESLint `no-jsx-literals` | `messages.test.ts`, `i18n-routing.spec.ts`, `landing.spec.ts` |
| Fast and usable on any device (conversion) | JS for `/` under budget; demo worker and XLSX parser lazy-loaded | `pnpm budget:bundle`, Lighthouse CI budgets (V-12) | CI jobs `Performance budgets` and `Lighthouse CI` |
| Accessible (legal and buyer expectation) | WCAG 2.2 AA; keyboard and reduced motion | axe in Playwright (V-15) | `e2e/a11y.spec.ts` |
| Supply chain is trustworthy (reviewers, buyers' IT) | Pinned actions, lockfile, no secrets in git | Dependabot, CodeQL, gitleaks, SBOM job (V-16) | CI jobs `Secret scan`, `Analyze`, `SBOM` |
| A new feature does not silently erode the above | The package graph is fixed and small | `pnpm check:architecture` in the Lint job (V-17) | `scripts/architecture.test.mjs` |

## 3. Allowed dependency graph
```
apps/web -> parsers -> engine
apps/web -> sample-data -> parsers, engine
apps/web -> ui
apps/web -> llm            (only through apps/web/src/ai/gateway.ts)
mcp      -> engine, parsers, sample-data     (server/CLI, read-only)
agent    -> llm                              (server/CLI, human approval)
engine, ui, llm, config -> nothing internal
```
`@vorchain/config` (lint, TypeScript and Vitest presets) is dev tooling and allowed everywhere.
The table lives in `scripts/check-architecture.mjs` (`ALLOWED_INTERNAL`); a new workspace fails the
check until someone decides what it may depend on. That is deliberate.

## 4. What the fitness check does
`pnpm check:architecture` reads every `package.json` and every non-test source file and fails when:
1. a workspace depends on or imports an internal package it is not allowed to (manifest and imports);
2. the engine imports React, Next, Node built-ins, an HTTP client, an AI SDK or any `@vorchain/*`;
3. a file other than `apps/web/src/ai/gateway.ts` imports `@vorchain/llm` in the web app;
4. a workspace is missing from the allow-list.

It is independent of ESLint, so a disabled rule or a changed lint config cannot hide a violation.
Limits: it sees import specifiers, not runtime behaviour (a `fetch` call in the engine is caught by
ESLint's `no-restricted-globals`, not here), and it skips tests, fixtures and `e2e/`.

## 5. Decisions that trade business value for structure
- **Browser-only core** costs server-side features (history, alerts by email). Phase 2 adds an
  optional server module behind its own ADRs ([0019](../adr/0019-optional-server-module-and-database.md) to [0021](../adr/0021-gdpr-and-eu-ai-act-assessment-of-the-ai-track.md)),
  and the engine stays unchanged.
- **No micro-frontends** ([ADR-0013](../adr/0013-modular-ui-package-no-micro-frontends.md)): one deployable and one shared `@vorchain/ui`; cheaper to run and review.
- **`https:` allowed in the demo CSP** so a visitor can use their own AI provider; the cost is a wider
  `connect-src` on `/demo` only (V-16).
