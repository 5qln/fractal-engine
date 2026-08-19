# PATCH SPEC — three new test files in `packages/session/session-projection-centrifuge/tests/`

Additive only. This spec CREATES the three hold-doctrine vitest specs inside the
existing centrifuge package's `tests/` directory (they do not exist yet). The new
files' content is the verbatim content of the reference sources the builder wrote
in `/home/deploy/fractal-engine/build/hold/`, which Hermes copies byte-for-byte
(the step-4 axis-enforcement-package pattern).

---

## HUNK T1 — CREATE `tests/hold.spec.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/tests/hold.spec.ts

CONTENT: the verbatim content of `/home/deploy/fractal-engine/build/hold/hold.spec.ts`.

WHY: the fold-ledger unit battery — enter on `held-pending`, the single close
rule, the dominated marking, the L3 scope-update, and checkpoint/restore survival
(reload + detach). Runnable by Hermes as
`pnpm vitest run packages/session/session-projection-centrifuge/tests/hold.spec.ts`.

---

## HUNK T2 — CREATE `tests/hold-invariant.spec.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/tests/hold-invariant.spec.ts

CONTENT: the verbatim content of
`/home/deploy/fractal-engine/build/hold/hold-invariant.spec.ts`.

WHY: the structure-only battery (h) — the `fractal/held-surface` event and the
ledger entry shape, asserted through the centrifuge invariant companion.
Runnable by Hermes as
`pnpm vitest run packages/session/session-projection-centrifuge/tests/hold-invariant.spec.ts`.

---

## HUNK T3 — CREATE `tests/hold-loop.spec.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/tests/hold-loop.spec.ts

CONTENT: the verbatim content of `/home/deploy/fractal-engine/build/hold/hold-loop.spec.ts`.

WHY: the loop-driver battery — (a) fresh-start hold, (b) seeded no-hold, (e)
surfaces-first, driving the real `ReactLoopAgent` + a fork descent. Requires the
devDeps added by `centrifuge-package.patch-spec.md`. Runnable by Hermes as
`pnpm vitest run packages/session/session-projection-centrifuge/tests/hold-loop.spec.ts`.
