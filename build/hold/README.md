# BUILD STEP 5 — the hold doctrine (three-valued gate confirmation, first real use)

> Status: **proposal for Hermes to verify and apply.** The builder cannot
> execute. Read `design-note.md` first — it is the authoritative design (ledger
> entry schema, fold transitions, fresh-start check, held-surface schema, L3
> scope-update, persistence proof, deviations D11–D12 + amendments A14–A16,
> classifier boundary).

## Deliverables

| File | What it is |
| --- | --- |
| `design-note.md` | the hold doctrine design: `HeldEntry` schema, fold `apply()` transitions (enter/close/dominated), the fresh-start check (cited), the card `held` derivation, the `fractal/held-surface` event, the L3 scope-update, the persistence proof, deviations D11–D12 + amendments A14–A16, the classifier boundary |
| `hold.spec.ts` | reference source → `packages/session/session-projection-centrifuge/tests/hold.spec.ts` (fold ledger unit battery) |
| `hold-invariant.spec.ts` | reference source → `packages/session/session-projection-centrifuge/tests/hold-invariant.spec.ts` (structure-only, via the invariant companion) |
| `hold-loop.spec.ts` | reference source → `packages/session/session-projection-centrifuge/tests/hold-loop.spec.ts` (loop driver: fresh-start hold, seeded no-hold, surfaces-first) |
| `patch-specs/session-types.patch-spec.md` | `fractal/held-surface` in `SessionEventMap` |
| `patch-specs/known-event-types.patch-spec.md` | `fractal/held-surface` in `KNOWN_SESSION_EVENT_TYPES` |
| `patch-specs/agent-loop.patch-spec.md` | `freshStart` field, gate-x `state` change, held-surface emission, `deriveOpenHeldRefs`, card `held` derivation |
| `patch-specs/centrifuge-index.patch-spec.md` | `HeldEntry` + schema, fold-state `held` type, enter/close/dominated, `handoffAndDeclared`, view projection, L3 scope-update, stateVersion bump |
| `patch-specs/centrifuge-invariant.patch-spec.md` | held-surface + ledger-entry validators in the invariant companion |
| `patch-specs/centrifuge-package.patch-spec.md` | `./invariant` export + files + invariants peer dep + devDeps for the test harness |
| `patch-specs/hold-tests.patch-spec.md` | the three new test files in the centrifuge package's `tests/` |
| `test/` | the test battery (see `test/README.md`) |

## The doctrine, in one sentence

At a fresh start (no `session/end-seed`) the loop driver emits gate-x with
`state: 'held-pending'` — the machine proposes the hold, only the human closes it;
the fold's `apply()` becomes the ledger writer (enter/close/dominated); the open
holds ride the card's `held` (refs only) and surface at the next human turn via
`fractal/held-surface` before the new gate-x — a ledger state, never a permission.

## Scope boundary (what is NOT built here)

No classifier (step 6: input classification, per-ref targeting, the
`'attested'` closure emission, the re-opening mechanics), no modes (step 7), and
no D7 ∞0′ handoff inheritance (its own commission). The movement rule is encoded
as a ledger **invariant** (dominated marking), never a drift channel — step 4's
`fractal/axis-moved` is still the single drift action.
