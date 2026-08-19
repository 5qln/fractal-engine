# PATCH SPEC — one new test file in `packages/session/session-axis-enforcement/tests/`

Additive only. This spec CREATES the D7 inheritance vitest battery inside the
existing axis-enforcement package's `tests/` directory (it does not exist yet).
The new file's content is the verbatim content of the reference source the
builder wrote in `/home/deploy/fractal-engine/build/inheritance/`, which Hermes
copies byte-for-byte (the step-4 axis-enforcement-package and step-5
hold-tests patterns).

The axis-enforcement package already has every devDependency the spec imports
(`@deepseek-ai/dsh-session`, `@deepseek-ai/dsh-session-projection`,
`@deepseek-ai/dsh-session-projection-centrifuge`, `@deepseek-ai/dsh-agent`,
`@deepseek-ai/dsh-agent-loop`, `@deepseek-ai/dsh-agent-loop-testkit`,
`@deepseek-ai/dsh-llm`, `@deepseek-ai/dsh-subagent`,
`@deepseek-ai/dsh-subagent-fork-in-process`, `@deepseek-ai/dsh-invariants`,
`@deepseek-ai/cordis`) — no package.json change is needed. The `MockAdapter`
import path `../../../core/agent-loop/tests/mock-adapter.ts` is the same path the
existing `axis-enforcement.spec.ts` uses from that directory.

---

## HUNK T1 — CREATE `tests/inheritance.spec.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-axis-enforcement/tests/inheritance.spec.ts

CONTENT: the verbatim content of `/home/deploy/fractal-engine/build/inheritance/inheritance.spec.ts`.

WHY: the D7 battery — (a) fresh-start-anchored, (b) seeded-inherits,
(c) the-unblock (real fork descent → STASIS, completes), (d) tamper-still-refuses
(fail-closed arm), (e) turn-chain, (f) gate-b-rehand, (g) fold-unchanged
(computeVerdict), (h) structure-only + companions-stay-green. Runnable by Hermes
as `pnpm vitest run packages/session/session-axis-enforcement/tests/inheritance.spec.ts`.
