# Session state

- Current task: V-21, branch `chore/V-21-deterministic-fixtures-2` (cherry-pick of 445558a onto current main), status "in review", committed, NOT pushed. Old branch `chore/V-21-deterministic-fixtures` / PR #87 was closed unmerged.
- Last finished: V-17 (#86); README diagram (#93)
- Half-done: kept `feat/ui-primitives` (8 commits not on main); `chore/audit-overrides` and `fix/e2e-firefox-page-crash` remote branches not merged
- Next step: owner decides on pushing V-21. Then V-18: scope question, the app has no HTTP API (only the container HEALTHCHECK and the stdio MCP), so ask whether to do a minimal version (health route, structured logs, OTel flag) or mark it out of scope for Phase 1. Idea: limits note ("can be wrong") in the AI consent step (de, en), from ADR-0021
- Open questions: `next build` exits 1 here (Next 16.4.4 advisory; `chore/audit-overrides` bumps to 16.4.6); owner confirms ADRs 0019-0021; lawyer reviews ADR-0021; revoke the GitHub token in the old dropped stash (3e8f672)
- Check commands: pnpm check, pnpm check:architecture, pnpm test:scripts, pnpm --filter @vorchain/parsers fixtures:check
