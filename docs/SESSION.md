# Session state

- Current task: V-21, branch `chore/V-21-deterministic-fixtures`, status "in review", committed, NOT pushed
- Last finished: V-17 (#86)
- Half-done: kept `feat/ui-primitives` (8 commits not on main)
- Next step: ask the owner about pushing `chore/V-21-deterministic-fixtures`. Then V-18. Idea: limits note ("can be wrong") in the AI consent step (de, en), from ADR-0021
- Open questions: `next build` exits 1 here (Next 16.4.4 advisory, check upgrade); owner confirms ADRs 0019-0021; lawyer reviews ADR-0021; revoke the GitHub token in the old dropped stash (3e8f672); release PR #83 open
- Check commands: pnpm check, pnpm check:architecture, pnpm test:scripts, pnpm --filter @vorchain/parsers fixtures:check
