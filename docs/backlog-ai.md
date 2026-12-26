# AI layer backlog

Status: todo | doing | blocked | done. "done" needs evidence.

## V-01 Verify real status of Phase 1 backlog
- Status: done
- Depends on: -
- Acceptance: docs/STATUS.md lists every task with claimed vs real status and evidence
- Evidence: docs/STATUS.md (commit ec4d93c); 26 Done and 10 open tasks checked against code

## V-02 License decision (waiting for owner)
- Status: done
- Depends on: V-01
- Acceptance: LICENSE and README note match the owner's choice
- Evidence: owner chose option 2; LICENSE is PolyForm Noncommercial 1.0.0 + Required Notice; README License section and package.json "license" match; docs/license-options removed

## V-03 LlmProvider interface + fake provider
- Status: done
- Depends on: V-01
- Acceptance: packages/llm builds; unit tests pass; engine does not import it
- Evidence: `pnpm lint && pnpm typecheck && pnpm test` green; `pnpm --filter @vorchain/llm coverage` 100% lines (gate 90); packages/llm/src/fake-provider.test.ts (6 tests); ESLint boundaries rejects `import '@vorchain/llm'` in packages/engine/src (checked by hand)

## V-04 Ollama + OpenAI-compatible + Anthropic adapters
- Status: done
- Depends on: V-03
- Acceptance: each adapter passes the same contract tests (fake HTTP)
- Evidence: `describe.each` contract suite in packages/llm/src/adapters/contract.test.ts runs against all 3 adapters (60 tests in the package pass); `pnpm --filter @vorchain/llm coverage` 99% lines, 95% branches (gate 90); `pnpm lint && pnpm typecheck && pnpm test` green

## V-05 Structured explanation + supplier email draft
- Status: done
- Depends on: V-03
- Acceptance: JSON validated by schema; test proves raw files cannot reach the provider
- Evidence: packages/llm/src/explain/explain.test.ts: zod-validated output (schema failures return INVALID_RESPONSE) and describe "privacy gate: raw files cannot reach the provider" (strict facts schema; 9 bad inputs per function give INVALID_FACTS with `provider.calls` empty; sent block keys equal the schema keys); 98 tests in package pass, 99% lines / 96% branches (gate 90); `pnpm lint && pnpm typecheck && pnpm test` green

## V-06 Prompt injection guardrails + PII masking
- Status: done
- Depends on: V-05
- Acceptance: injection test strings fail to change behavior
- Evidence: packages/llm/src/guard/guard.test.ts: 20 injection strings x 2 functions each produce a prompt deep-equal to the neutral-name baseline and the attack text is absent from `provider.calls`; hijacked-model outputs (link, e-mail, IBAN, phone, HTML) return INVALID_RESPONSE "answer failed the output guard"; PII masking table; 211 tests in package pass (after QA fixes), 99% lines / 96% branches (gate 90); `pnpm lint && pnpm typecheck && pnpm test` green

## V-07 Evaluation set (about 20 cases)
- Status: done
- Depends on: V-05
- Acceptance: runs in CI with the fake provider
- Evidence: packages/llm/src/eval/eval.test.ts runs 23 cases (`runEvaluation` + fake provider) inside `pnpm test` / `pnpm coverage` (CI step `pnpm coverage` in .github/workflows/ci.yml:83); bad answers fail exactly their intended check; 221 tests in package pass, 99.6% lines / 97% branches (gate 90); `pnpm lint && pnpm typecheck && pnpm test` green

## V-08 MCP server package
- Status: done
- Depends on: V-01
- Acceptance: tools list_shortages and get_projection callable; test calls them
- Evidence: packages/mcp/src/server.test.ts calls both tools through an in-memory MCP client (filters, limit, invalid args, unknown material, hidden risk found) and packages/mcp/src/stdio.test.ts starts bin.ts over real stdio; 20 tests pass (after QA fixes), 100% lines/branches (gate 90); `pnpm lint && pnpm typecheck && pnpm test` green

## V-09 Agent with human approval
- Status: done
- Depends on: V-05, V-08
- Acceptance: real interrupt, state saved, nothing sent automatically
- Evidence: packages/agent/src/agent.test.ts: `startRun` takes no sender (cannot send), saves the state as JSON and returns `awaiting_approval`; `resumeRun` in a fresh call loads that JSON and sends only approved proposals, once (second approve gives ALREADY_DECIDED); bad edits, unknown or duplicate decisions send nothing; failed send is recorded, not retried. packages/agent/src/mcp-tools.test.ts reads `list_shortages` through a real MCP client. 14 tests, 100% lines / 97.9% branches (gate 90); `pnpm check` green; ESLint boundaries rejected `engine -> agent` and `agent -> engine` imports (checked by hand)

## V-10 ADRs 0007 to 0010 + C4 + threat model
- Status: done
- Note: ADR numbers 0007 to 0010 already exist in docs/adr/; used 0014 to 0017 (owner to confirm)
- Depends on: V-01
- Acceptance: files exist and are consistent with the code
- Evidence: docs/adr/0014..0017 (LLM layer, privacy gate, MCP server, agent approval) indexed in docs/adr/README.md; C4 section 10 added to docs/architecture/README.md; docs/architecture/threat-model.md (14 threats, each mapped to a control and test); claims checked against packages/llm, mcp, agent and the ESLint boundaries in packages/config/eslint.config.js; `prettier --check docs/adr docs/architecture` clean

## V-19 Wire the AI packages into apps/web (AI off by default)
- Status: done (merged in #66, CI e2e green)
- Depends on: V-09, V-10
- Acceptance: AI is off by default; turning it on needs an explicit consent notice (German first, then English) that says what is sent and to whom; a remote provider is a separate explicit choice; only derived facts reach a provider (ADR-0015); e2e network test proves no request carries file content while AI is off and that, when on, only the facts schema leaves; i18n keys in `de` and `en`; JS budget for `/` holds (AI code lazy-loaded on `/demo` only)
- Evidence: apps/web/e2e/demo-ai.spec.ts (Chromium, local): AI off by default with no off-origin request and no llm chunk loaded; agreeing sends nothing; the click sends one request whose facts keys equal the schema keys and which holds no other material; remote needs its own host-naming consent; key not stored after reload; axe clean for intro, consent and remote consent; full Chromium suite 105 passed. apps/web/src/ai/explanation-facts.test.ts maps every sample exception (de, en) through the llm `explanationFactsSchema`. apps/web/src/components/demo/ai-explain-panel.test.tsx (9 tests). ESLint rule `vorchain/web/llm-only-via-gateway` fires on a temporary violation. ADR-0018; `/` HTML and chunks hold no AI strings or llm code (checked in `.next`). Firefox/WebKit e2e: CI only

## V-20 ADRs: optional server module and database, cloud and hosting, GDPR and EU AI Act
- Status: done (merged in #71)
- Depends on: V-10
- Acceptance: short ADRs (numbered from 0019) for (1) an optional server module and its database, (2) cloud and hosting options beyond ADR-0006, (3) a GDPR and EU AI Act assessment of the AI track (risk class, transparency duties, data transfers, DPA needs); threat model updated where they change a risk
- Evidence: docs/adr/0019 (optional server + Postgres, separate service, demo stays server-free), 0020 (Hetzner first, EU-owned managed DB later, hyperscaler only on demand), 0021 (AI Act risk class, Art. 50 transparency, GDPR roles, transfers, DPA needs); all three `proposed`; indexed in docs/adr/README.md; threat model: T19 added, T6 and T13 updated; UI claims in 0021 checked against `apps/web/messages/en.json`; `prettier --check docs` clean (see commit)

## V-12 Benchmarks and performance budgets
- Status: done
- Depends on: V-01
- Acceptance: docs/performance.md has numbers for 10k/100k/1M rows; CI fails on bundle size or benchmark regression; Lighthouse CI runs
- Evidence: `pnpm bench:update` + `pnpm bench:gate` (10k/100k/1M rows, numbers in docs/performance.md); `pnpm test:scripts` (9 unit tests for the gates); `pnpm budget:bundle` (180.8 KB gzip, ceiling 190 KB, +5% vs baseline); `pnpm lhci` passed locally on /de and /en (median of 3: Perf 99-100, A11y 100, BP 96, SEO 100, LCP 0.77 s, CLS 0). CI jobs `Performance budgets` and `Lighthouse CI` are new in ci.yml and can only be confirmed on GitHub.
- Deviation: first-load JS of / is 180.8 KB, above the 120 KB target, so the enforced ceiling is 190 KB until the gap is closed (see docs/performance.md, "Known gap"). Follow-up needed (P1-27 or a new task).

## V-13 Large-file handling in the browser
- Status: split into V-13a and V-13b (owner to confirm; 1M rows = 42 MB, so the 50 MB limit of ADR-0003 stays)
- Depends on: V-12
- Acceptance: streaming parse, worker chunks, progress and cancel; UI stays responsive on 1M rows; parity tests green
- Evidence: see V-13a and V-13b

## V-13a Streaming CSV parse to validated rows (parsers)
- Status: done (merged #73)
- Depends on: V-12
- Acceptance: `readCsvStream` over a re-openable async chunk source gives the same table as `readCsv` at any chunk size (differential test on all fixtures and python golden inputs, plus fast-check on split points); late invalid UTF-8 restarts as Windows-1252; quote errors keep physical line numbers; `validateRows` consumes rows incrementally with identical errors and `MAX_ROW_ERRORS`; XLSX stays whole-file (documented); peak RSS at 1M rows recorded before and after in docs/performance.md
- Evidence: packages/parsers/src/csv-stream.test.ts (195 tests): `streamCsv` deep-equals `readCsv` for every CSV fixture and 25 edge cases at chunk sizes 1 to 64 KB, plus fast-check over arbitrary text and chunk sizes (600 runs; mutation-checked: breaking the quote scanner fails it); load-sources.test.ts: `loadSources` equals `parseFile` + `loadTables` (errors, quote errors after the error cap, XLSX set, size limit rejected before reading); late invalid UTF-8 and late NUL handled by a first pass over the source; `validateRows` is now a loop over `createRowValidator`, rows.test.ts unchanged and green; parsers coverage 98 % lines; memory at 1M rows: 1.67 GB to 0.65 GB after load (docs/performance.md, `measure-memory.ts`).

## V-13b Worker progress, cancel and large-report UI
- Status: done
- Depends on: V-13a
- Acceptance: worker reads `File` chunks, throttled progress and cancel (Comlink proxy, awaits between chunks); exception table paged so 53k exceptions stay responsive; progressbar with keyboard cancel, de and en strings; long-task check on a large load; e2e network test still passes; QA agent review (file handling and worker)
- Evidence: analysis-service.test.ts (progress carries only `bytesRead` and `totalBytes`; throttled to one update per interval; cancel stops the read at the next chunk, frees the input, load resolves not ready; cancel with nothing loading keeps data; load works after cancel); use-analysis.test.ts (progress in state, timeout clock restarts on each report, cancel ignores the late result and keeps the worker); demo-data-source.test.tsx (progressbar value and cancel button); exception-table.test.tsx (paged above 250: only shown rows in the DOM, pages of 100, remainder, collapse, print caption; unchanged up to 250). e2e/demo-large.spec.ts (Chromium): 200k rows in CI, 1M rows locally: progressbar shown, status complete, table paged, longest main-thread task 51 ms (200k) and 343 ms (1M), no request carries content; cancel then reload works. parsers: `loadSources` onProgress (4 tests). Full e2e in all three browsers green. docs/performance.md. QA review done (pass with notes): demo-large.spec.ts now serial; full e2e 3 runs: 131/131, 131/131, 130/131 (unrelated demo-data-source test failed under load, passes alone). Open notes: XLSX read whole with one progress report; loadSample not cancellable

## V-14 Property-based and mutation tests for the engine
- Status: done
- Depends on: V-01
- Acceptance: fast-check invariants pass; Stryker score reported with notes on survivors
- Evidence: property tests already in analyse/projection/rounding/ranking/compare/receipts/supplier-stats/dates tests (fast-check, fixed seed, ADR-0008). `pnpm --filter @vorchain/engine mutation` (stryker.config.json): score 96.62 % (390 killed, 182 timeout, 16 survived, 4 no coverage); survivors explained in docs/mutation-testing.md

## V-15 Accessibility and e2e checks
- Status: done (merged #81)
- Depends on: V-01
- Acceptance: axe checks inside Playwright; WCAG 2.2 AA issues on the demo fixed or listed
- Evidence: `apps/web/e2e/a11y.spec.ts` (37 tests, chromium, all pass): axe with WCAG 2.2 AA tags, any impact, on 12 pages x light/dark, demo results/drawer in de+en x light/dark, 360 px reflow; keyboard (skip link, focus visible, Esc returns focus) and reduced motion. No violations found, none to list. `pnpm lint` and `pnpm typecheck` green.

## V-16 Supply chain and security automation
- Status: done (merged #82, WebKit fix #84)
- Depends on: V-01
- Acceptance: Renovate or Dependabot, gitleaks and SBOM in CI; CSP set; test proves no file contents leave the browser while AI is off
- Evidence: Dependabot (npm + actions), CodeQL and gitleaks (full history) were already in CI; added the `SBOM (CycloneDX)` job (anchore/sbom-action, artifact `sbom.cdx.json`). CSP and hardening headers: `apps/web/src/lib/security-headers.ts` (`security-headers.test.ts`, 5 tests) and `apps/web/e2e/csp.spec.ts` (7 tests, Chromium: strict headers on 4 pages, `connect-src` open only on /demo, zero CSP violations on landing and demo with the sample loaded). AI-off privacy: `e2e/demo.spec.ts` "privacy" and `e2e/demo-ai.spec.ts` (already green). Deviation: `connect-src https:` on /demo (host typed by the visitor); ADR-0018 updated. Note: `next build` exits 1 on main too in this sandbox (Next reports an advisory for 16.4.4); not caused by this task. CI run 46263822520 found WebKit failing on `upgrade-insecure-requests` (it upgrades http://localhost); removed in #84, WebKit/Firefox/Chromium csp + demo specs green.

## V-17 Architecture fitness tests and business-alignment doc
- Status: done (merged #86)
- Depends on: V-10
- Acceptance: dependency-graph check fails when the engine imports UI/network/AI; docs/architecture/business-alignment.md complete
- Evidence: `pnpm check:architecture` (scripts/check-architecture.mjs, CI Lint job) reads every package.json and non-test source and fails on a forbidden internal dependency, on the engine importing React/Next/Node/HTTP/AI SDKs/any @vorchain package, on `@vorchain/llm` outside `apps/web/src/ai/gateway.ts`, and on a workspace missing from the allow-list. `scripts/architecture.test.mjs` (9 tests, run by `pnpm test:scripts`) covers each rule and the real tree. Manual mutation: `import 'react'` and `import '@vorchain/ui'` added to packages/engine/src/analyse.ts made the check exit 1 with 3 messages (reverted). docs/architecture/business-alignment.md (promise, rule, check, test table; graph; limits; trade-offs).

## V-18 Server-side hardening (only for server modules that exist)
- Status: done, OpenTelemetry flag DEFERRED to Phase 2 by the owner on 2026-12-27 (tracked as P2-02 in docs/backlog.md, do not forget)
- Depends on: V-08
- Acceptance: health/readiness, timeouts, structured logs, OpenTelemetry flag, k6 result recorded
- Evidence (partial): `GET /api/health` (apps/web/src/app/api/health/route.ts; route.test.ts; checked live with `next dev`: 200 `{"status":"ok"}`), Docker HEALTHCHECK now calls it, `lib/log.ts` JSON-line logger (log.test.ts). `pnpm lint`, `typecheck`, `test` green.
- Evidence (added 2026-12-26): k6 v2.4.0 (official binary, sha256 checked) against `next start` of the production build, `perf/health.k6.js`, 20 VUs for 30 s: 55,537 requests (1,851 req/s), p95 18.03 ms (threshold < 200 ms), avg 10.74 ms, max 227 ms, 0.00% failed. Timeouts: the only outbound call (Brevo mail) aborts after 10 s with `AbortSignal.timeout` (`transport.test.ts`), and Server Action bodies are capped at 32 KB (`next.config.ts`, e2e `contact.spec.ts` "a request body far above the form limit is refused"). The logger now has callers (`contact_submit_ok` / `contact_submit_failed`, code only, no visitor data).
- Deferred (owner decision 2026-12-27): OpenTelemetry flag. The latest OpenTelemetry packages do not satisfy the peer ranges of `@vercel/otel` 2.3.0, so a real flag needs about eight packages pinned to older majors, and the site has no server module that benefits yet. Picked up as P2-02 when a real backend feature exists.

## V-11 Optional Java module (Spring AI)
- Status: todo
- Depends on: V-05
- Acceptance: contract test against the shared JSON schema; skip if it harms structure
- Evidence:

## V-21 Make fixture generation deterministic and keep it out of committed files
- Status: done (merged #94)
- Depends on: V-01
- Note: found 2026-11-03. The tests do not rewrite `packages/parsers/test/fixtures/python-*.json`
  (verified: parsers tests in main leave `git status` clean). Only `scripts/generate-python-fixtures.py` writes them, by hand.
  Old worktrees showed them as modified because Prettier reformatted them before `.prettierignore` listed the folder (#24).
- Acceptance: one documented command regenerates the fixtures byte-identically; CI fails if a regenerate changes a committed file; no format or test step can modify them
- Evidence: `pnpm --filter @vorchain/parsers fixtures` regenerates (two runs, `git status` clean); `fixtures:check` regenerates into a temp dir and compares bytes (23 files identical, exit 0; appending a byte to `csv/empty.csv` made it exit 1 naming the file, reverted). CI "Parser fixtures are byte-identical to a regeneration" step. No format step can touch them: `.prettierignore` lists `packages/parsers/test/fixtures/`, `.gitattributes` has `-text` on `csv/**`; parsers tests leave `git status` clean.
