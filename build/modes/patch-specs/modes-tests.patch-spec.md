# PATCH SPEC — test placement (the four reference vitest specs)

Additive only. No existing test is modified. Four hunks: place the reference
specs into the harness test directories (the classifier/hold/axis placement
precedent). The `creator-boot.spec.ts` is already placed by HUNK E5 of
`boot-reader-package.patch-spec.md`.

---

## HUNK T1 — `modes-loop.spec.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/tests/modes-loop.spec.ts

CONTENT: the verbatim content of
`/home/deploy/fractal-engine/build/modes/modes-loop.spec.ts`.

WHY: the loop-driver battery for (a) standard-default, (b) mode-declaration,
(c) code-mode, (d) minimal-mode, (e) creator-run. It imports `resolveRunMode`
from `../../../core/agent-loop/src/agent.ts` (the same relative-source import
pattern the classifier spec uses for `MockAdapter`).

---

## HUNK T2 — `modes-invariant.spec.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/tests/modes-invariant.spec.ts

CONTENT: the verbatim content of
`/home/deploy/fractal-engine/build/modes/modes-invariant.spec.ts`.

WHY: the structure-only battery for `fractal/run-mode` + `fractal/card-minimal`,
asserted through the centrifuge invariant companion (the classifier-invariant
pattern).

---

## HUNK T3 — `coverage.spec.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/tests/coverage.spec.ts

CONTENT: the verbatim content of
`/home/deploy/fractal-engine/build/modes/coverage.spec.ts`.

WHY: the standing-policy coverage battery for (g): `coverableRefs` + the fold's
coverable/dominated flag re-asserted via `foldUnit`.
