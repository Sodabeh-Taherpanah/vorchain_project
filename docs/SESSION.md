# Session state

- Current task: V-16, branch `ci/V-16-supply-chain-security`, status "in review" in docs/backlog-ai.md, NOT pushed
- Last finished: V-15 (#81 merged). V-20 branch `docs/V-20-server-hosting-gdpr-adrs` exists on origin; ADRs 0019-0021 are on main
- Half-done: kept `feat/ui-primitives` (8 commits not on main)
- Next step: ask the owner "Push this branch, open a PR, and merge it when CI is green?" for V-16. Then V-17, V-12 follow-ups, V-21. Idea: limits note ("can be wrong") in the AI consent step (de, en), from ADR-0021
- Open questions: `next build` exits 1 here because Next 16.4.4 has a security advisory (check upgrade); the SBOM action SHA was resolved via gh (v0.24.4); owner confirms ADRs 0019-0021; lawyer reviews ADR-0021; revoke the GitHub token in the old dropped stash (3e8f672)
- Check commands: pnpm check
