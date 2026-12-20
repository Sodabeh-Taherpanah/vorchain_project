# Session state

- Current task: P1-22 hidden-risk chart, branch `feat/landing-hidden-risk-chart`, status "in review", committed, NOT pushed
- Last finished: V-21 (#94), V-18 partial (#96: health route and logger; k6 run and OpenTelemetry flag still open)
- Half-done: kept `feat/ui-primitives` (8 commits not on main); `chore/audit-overrides` and `fix/e2e-firefox-page-crash` remote branches not merged
- Next step: owner decides on pushing P1-22. Then P1-23 SEO (sitemap, robots, hreflang, JSON-LD, OG; none exist). Also open in docs/backlog.md: P1-24 legal pages are stubs, P1-31 landing design, P1-32 demo visual pass
- Open questions: `next build` exits 1 here (Next 16.4.4 advisory; the build itself compiles and prerenders); owner confirms ADRs 0019-0021; lawyer reviews ADR-0021; revoke the GitHub token in the old dropped stash (3e8f672)
- Check commands: pnpm check, pnpm check:architecture, pnpm test:scripts, pnpm --filter @vorchain/parsers fixtures:check
