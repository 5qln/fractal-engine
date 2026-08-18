# BUILD ROUND 2 — VERIFICATION RECORD (Hermes, external verifier)

**Commission:** correction round (r3) + THE NEGOTIATION — the harness patch making the five gates first-class.
**Builder:** dsh headless runs r2 (design) + r3 (correction), VPS.
**Verifier:** Hermes. Amihai's gate: "100% go" (2026-08-18, harness patch approved).

## Correction round (r3)

Two bugs found by Hermes in dsh's agent-loop patch spec, fixed surgically by dsh:
1. gate-z was placed AFTER `if (toolCalls.length === 0) return` — dead code for tool-less turns. Moved BEFORE the return (fires on tool and tool-less turns alike).
2. claimRef arithmetic could pin a phantom seq on an empty-message step. Guarded: capture only when `decision.messages.length > 0`.

## The patch (applied by Hermes, purely additive: 3 files, 139 insertions, 0 deletions)

- `packages/core/session/src/types.ts` — `FractalGateBase<G>` + five `fractal/gate-*` members in `SessionEventMap` (log-only, no SurfaceOp).
- `packages/core/session/src/known-event-types.ts` — five strings in the known set (generated-file note: byte-equivalent of gen-persistence-catalog).
- `packages/core/agent-loop/src/agent.ts` — `turnGate` state field, reset at turn open, five emit sites (x after claim, y after assistant/message, z before execution, a before step/end, b before turn/end), `emitted` set = exactly-once, none re-openable.

Every anchor verified verbatim against the checkout BEFORE applying. Backups: `/home/deploy/fractal-engine/pre-patch-backup/` (sha256 recorded). Checkout at `47f9438` + patch.

## Executed results (post-patch, real harness)

| Test | Result | Evidence |
|---|---|---|
| seal gate, both legs (fixed script) | **PASS** | tamper → refuse + "plugin tree failed to load" (tree-level fail-closed); restore → gate open, exit 0 |
| turn bracket | **PASS** | session log: turn/start@5, turn/end@28; gates x@12 y@23 z@24 a@25 b@27 — in order, once each, inside the bracket |

Real gate events (decompressed session.jsonl.zstd): seq 11 gate-x (claimRef 7, field.anchor 7); seq 22 gate-y (patternRef 21, echoes [16..20] = the chunks); seq 23 gate-z (resonanceRef ""); seq 24 gate-a (gradientRef ""); seq 26 gate-b (artifactRef 21, nextAxis anchor 7, nextClaimRef ""). All `state: mechanical, source: mechanical` — machine proposes, human attests.

## Consequences (noted, accepted)

- Logs containing `fractal/gate-*` are refused by PRE-patch harness builds (coordinator.ts:1061-1066 SessionFormatUnsupportedError). Patched harness reads old logs fine (superset).
- The live web UI process (started 11:16) still runs pre-patch code in memory until restarted — new boots use the patched code. Web restart = Amihai's call.

## Build plan status

1. Boot gate — DONE (round 1)
2. Five gate events — **DONE (round 2, negotiation landed)**
3. Centrifuge projection domain + signature card — next
4. Axis check — after 3
5. Hold doctrine — after 3-4
6. Input classifier — after 5
7. Modes — after 6
8. Falsifiable battery — seal + turn bracket live; grows with each component

*Verifier: Hermes. Attestation: pending — Amihai.*
