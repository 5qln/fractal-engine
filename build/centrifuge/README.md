# BUILD STEP 3 — the centrifuge projection domain + the signature card

> Status: **proposal for Hermes to verify and apply.** The builder cannot execute.
> Read `design-note.md` first — it is the authoritative design (keys, state
> shapes, card schema, checkpoint sites, derivations, deviations).

## Deliverables

| File | What it is |
| --- | --- |
| `design-note.md` | the design: units, card schema, checkpoint sites, derivations (PROPOSALS marked), deviations |
| `centrifuge-types.ts` | reference source → `packages/session/session-projection-centrifuge/src/types.ts` |
| `centrifuge-index.ts` | reference source → `packages/session/session-projection-centrifuge/src/index.ts` |
| `centrifuge.spec.ts` | reference source → `packages/session/session-projection-centrifuge/tests/centrifuge.spec.ts` |
| `patch-specs/session-types.patch-spec.md` | `fractal/card` event type + card schema in `packages/core/session/src/types.ts` |
| `patch-specs/known-event-types.patch-spec.md` | `fractal/card` in `KNOWN_SESSION_EVENT_TYPES` |
| `patch-specs/agent-loop.patch-spec.md` | the card checkpoint emission at turn/end in `packages/core/agent-loop/src/agent.ts` |
| `patch-specs/centrifuge-package.patch-spec.md` | the new package + base-bundle mount |
| `test/` | the test battery |

## Test battery (run by Hermes against the patched checkout)

| Script | Covers |
| --- | --- |
| `test/test-centrifuge.sh` | real run → card structure (a), structure-only (b), never-attests envelope (c), turn/end checkpoint leg (f) + static (c)/(d) |
| `test/test-unit-centrifuge.sh` | verdict mechanics, fold/assembly, lineage (e), checkpoint rows (f disposal leg) — vitest |
| `test/test-regression.sh` | re-runs seal-gate + turn-bracket (g) |
| `test/check-static.sh` | static prohibitions (c) never-attests source, (d) no-MOVING-action |

Failure output names file:line (static greps use `grep -n`) and the exact event
sequence (the card checker prints the card's seq and its neighbors).
