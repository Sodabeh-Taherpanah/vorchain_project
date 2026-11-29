# Mutation testing (engine)

Run: `pnpm --filter @vorchain/engine mutation` (Stryker 10, Vitest runner, about 8 min; runs in place because the
parity tests read `reference/`). Report: `packages/engine/reports/mutation/mutation.json` (git-ignored).
Not part of `pnpm check` or CI (too slow); run before changing engine rules.

Result 2026-11-29: **96.62 % total** (97.28 % of covered mutants), 592 mutants: 390 killed, 182 timeout, 16 survived, 4 no coverage.
Thresholds in `stryker.config.json`: high 90, low 80, no break.

## Survivors (all judged harmless)
- Error-message strings emptied (`dates.ts` 125/140, `projection.ts` 123/154, `rounding.ts` 33/38/46, `supplier-stats.ts` 33):
  the tests check the error type, not the text. Messages are for developers only (programmer errors).
- `projection.ts` 127/129: filtering POs and demand by material before `.get(materialId)`. Equivalent: the lookup selects the same material.
- `compare.ts` 36/37: `<=` vs `<` at the surrogate/private-use boundaries of the code-point order; the boundary code points are not
  valid ordering inputs in practice (follow-up: add a table test for U+E000 and U+D800 neighbours).
- `rounding.ts` 41: `0 * x` vs `0 / x` for a huge negative `ndigits`; both give 0 for finite x.
- No coverage: `dates.ts` 37 (Stryker's own literal), `explanations.ts` 139 (unreachable `default` of an exhaustive switch).
