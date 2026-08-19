# PATCH SPEC — three new test files in `packages/session/session-projection-centrifuge/tests/`

Additive only. This spec CREATES the classifier vitest batteries inside the
centrifuge package's `tests/` directory (none exists yet). The new files'
content is the verbatim content of the reference sources the builder wrote in
`/home/deploy/fractal-engine/build/classifier/`, which Hermes copies
byte-for-byte (the step-5 hold-tests pattern).

The centrifuge package already has every devDependency these specs import
(`@deepseek-ai/dsh-session`, `@deepseek-ai/dsh-session-projection`,
`@deepseek-ai/dsh-session-projection-centrifuge`, `@deepseek-ai/dsh-agent`,
`@deepseek-ai/dsh-agent-loop`, `@deepseek-ai/dsh-agent-loop-testkit`,
`@deepseek-ai/dsh-llm`, `@deepseek-ai/dsh-subagent`,
`@deepseek-ai/dsh-subagent-fork-in-process`, `@deepseek-ai/dsh-invariants`,
`@deepseek-ai/cordis`) — the same set `hold.spec.ts`/`hold-loop.spec.ts`/
`hold-invariant.spec.ts` already use from that directory. No package.json change.
The `MockAdapter` import path `../../../core/agent-loop/tests/mock-adapter.ts` is
the same path `hold-loop.spec.ts` uses from that directory.

---

## HUNK T1 — CREATE `tests/classifier-fold.spec.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/tests/classifier-fold.spec.ts

CONTENT: the verbatim content of `/home/deploy/fractal-engine/build/classifier/classifier-fold.spec.ts`.

---

## HUNK T2 — CREATE `tests/classifier-loop.spec.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/tests/classifier-loop.spec.ts

CONTENT: the verbatim content of `/home/deploy/fractal-engine/build/classifier/classifier-loop.spec.ts`.

---

## HUNK T3 — CREATE `tests/classifier-invariant.spec.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/tests/classifier-invariant.spec.ts

CONTENT: the verbatim content of `/home/deploy/fractal-engine/build/classifier/classifier-invariant.spec.ts`.

---

WHY: the classifier battery — (a) classify-question, (b) correction-targets-ref,
(c) L3-honesty, (d) reopen-at-S, (e) mode-marking, (f) hold-refinement,
(g) continuation-class, (i) structure-only. Runnable by Hermes as
`pnpm vitest run packages/session/session-projection-centrifuge/tests/classifier-fold.spec.ts
packages/session/session-projection-centrifuge/tests/classifier-loop.spec.ts
packages/session/session-projection-centrifuge/tests/classifier-invariant.spec.ts`
(and via `build/classifier/test/test-unit-classifier.sh`).
