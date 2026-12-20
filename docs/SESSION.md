# Session state

- Current task: P1-23 SEO, branch `feat/seo-metadata`, status "in review" (2 commits), NOT pushed; QA review required (new dependency `zod`, Dockerfile change)
- Last finished: P1-22 (#97), V-21 (#94), V-18 partial (#96: k6 run and OpenTelemetry flag still open)
- Half-done: kept `feat/ui-primitives` (8 commits not on main); `chore/audit-overrides` and `fix/e2e-firefox-page-crash` remote branches not merged
- Next step: owner decides on pushing P1-23. Remember to set `NEXT_PUBLIC_SITE_ENV=production` and `NEXT_PUBLIC_SITE_URL` on the live site. Still open in docs/backlog.md: P1-24 legal pages (stubs), P1-25 contact form (stub), P1-26 analytics, P1-31 landing design, P1-32 demo visual pass
- Open questions: `next build` exits 1 here (Next 16.4.4 advisory; the build itself compiles and prerenders); owner confirms ADRs 0019-0021; lawyer reviews ADR-0021; revoke the GitHub token in the old dropped stash (3e8f672)
- Check commands: pnpm check, pnpm check:architecture, pnpm test:scripts, pnpm --filter @vorchain/parsers fixtures:check
