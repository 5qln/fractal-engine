# BUILD ROUND 5 — VERIFICATION RECORD (Hermes, external verifier)

**Commission:** #7 — build step 5: the hold doctrine (DESIGN.md §6).
**Builder:** dsh headless run r9 (single run, ~45 min, VPS). 16 files in `build/hold/`.
**Verifier:** Hermes. Anchors verified against the real checkout at `50b1879`, applied, executed, corrected, and committed as `44f6660` (lefthook full gate green).

## What the builder delivered

- `design-note.md` — the hold doctrine: `HeldEntry` schema, fold transitions (enter/close/dominated), the fresh-start check (cited), the card `held` derivation, `fractal/held-surface`, the L3 scope-update, the persistence proof (turn/end + detach call paths), deviations D11–D12 + amendments A14–A16, the classifier boundary.
- 7 patch specs (session-types, known-event-types, agent-loop, centrifuge-index, centrifuge-invariant, centrifuge-package, hold-tests) — every anchor verified verbatim against `50b1879` by a 34-check anchor battery before applying (all HIT).
- 3 reference vitest specs + the shell battery (`check-static.sh` scope-updated, `test-unit-hold.sh`, `test-regression.sh`).

## Anchor verification (all verbatim in the checkout BEFORE applying)

- 34/34 checks HIT across all 7 specs — agent.ts (A1–A6 sites), centrifuge index.ts (C1–C8 sites incl. all four `l3` predicate occurrences at 182/196/207/216), types.ts (axis-moved close), known-event-types (gate-z/goal boundary), invariant.ts (validateEvent + card dispatch), package.json (exports/files/peers/devDeps), and the `restore(checkpoint, events, baseSeq)` signature at session-projection/src/index.ts:355 matching the spec's calls exactly.
- The builder's own sourcing note: `step-4-scope.md` was absent from the VPS workspace (a sync gap from round 4 — the previous session's final scp didn't include it). The builder honestly reconstructed its content from the two citing records; Hermes verified the reconstruction matches the real file and synced the file to the VPS mid-run.

## Amendments applied by Hermes (all execution-only; none changed the design)

- **A17a — hold-loop.spec.ts TS2339 narrowing (×3).** The `.find()` results over the event union weren't narrowed; added `isGateX`/`isHeldSurface` type guards (the step-4 axis spec's own pattern). Build green after.
- **A17b — lint: `no-confusing-void-expression` ×6 in hold-invariant.spec.ts.** `fail => validateHeldEntry(...)` shorthand returned a void expression; added braces + parenthesized arg per the repo's `arrow-parens` style rule.
- **A17c — lint: the close rule's `entry.gate !== 'x'` is a statically always-false comparison** (step 5's gate is literally `'x'`). Replaced with `held: []` + comment (closing removes every open hold in step 5; the per-gate filter widens when other gates hold). Semantics unchanged.
- **A17d — lint: pre-existing `validateCard` casts** (`sourceRatios`/`corruption as Record | undefined`) surfaced under the repo's changed-file type-aware lint; the `=== null` wire checks are load-bearing (typeof null is 'object'), so the casts were made honest (`| undefined | null`). One-token change, wire-validation semantics preserved.
- **A17e — scope-update of `build/centrifuge/test/check-static.sh`** to the §8/A15 scope, sanctioned by the design note: (c) becomes channels-only + a new (c2) "the loop driver never EMITS `state: 'attested'`" check; (d) allows exactly the two ledger-marking branches in the fold (`verdict === 'MOVING'` dominated; `coverable: verdict === 'STASIS' || verdict === null`) while agent.ts/types.ts still never branch. The step-3 static test's old scope was the regression's only failure — it was testing the pre-hold world by design.

## Executed results (post-patch, real harness)

| Test | Result | Evidence |
|---|---|---|
| Full host build (`tsc -b tsconfig.host.json`) | **PASS** | exit 0, whole graph incl. the changed packages |
| Lint (89 rules, 2470 files) | **PASS** | 0 warnings, 0 errors; lefthook pre-commit green on commit |
| Static prohibitions (step 5, scope-updated) | **PASS** | one close path (`isAttested && claimIsHuman`, index.ts:239); loop driver never emits `state: 'attested'`; no attestation channel referenced; verdict branched only by the fold's ledger marking |
| Unit battery (vitest) | **PASS 20/20** | ledger 10 (fresh-start hold + L3 stays 0 · machine-emitted attested STILL counts L3 · close on attested+human-claim · no close on machine-claim attested · no close on held-pending/mechanical · MOVING-class enters never-coverable · later-MOVING dominates an inherited hold, still surfaced · STASIS stays coverable · reload: turn/end checkpoint + restore + refold reach the same refs · detach: durable row `ver: 2`, plain-JSON `{ ref, gate, class, coverable }`) · loop-driver 3 (real `ReactLoopAgent`: fresh start emits held-pending + card carries the ref + L3=0 · real fork descent: seeded child stays mechanical, no entry of its own · surfaces-first: held-surface before the new gate-x, turn completes normally) · invariant 7 (surface accepts structure-only, refuses content keys with INVARIANT + log unchanged, refuses non-mechanical envelope and count mismatch; ledger entry accepts structure-only, refuses content/gate/class/coverable/ref violations) |
| Regression | **PASS** | seal gate both legs (real boot, tampered refused + restored) · turn bracket x@y@z@a@b unchanged · centrifuge card (real headless boot: six elements, structure-only) · step-4 axis battery 8/8 |

## The honest remainder (explicit)

- **No live run closes a hold until step 6.** The close transition exists and is unit-proven; the machine never emits `'attested'`, and the human's word (via the relay) has no mechanical targeting yet — that's the classifier's job. Honest by design, stated on the record.
- **Every turn of a fresh session holds.** `freshStart` is session-level, so each turn's gate-x in a fresh session enters the ledger (D12's "at most one open hold" forcing reason is inaccurate for multi-turn sessions — reviewer remark, not a machinery defect: the close rule clears all open holds on attestation, and the tests assert the actual behavior).
- **D7 still fail-closed.** Real seeded descents remain MOVING and refused by step 4's enforcement until the ∞0′ inheritance commission lands — which is also when the enforcement's real-run firing and the hold/dominated interaction get their first live exercise.

## Deviations D11–D12 + amendments A14–A16 (reviewed by Hermes — all hold)

- **D11** — held-surface carries refs + count, not per-entry classes: the loop driver is the gate emitter, never a second authority; classes live in the fold snapshot. Holds.
- **D12** — close matches by gate, not per-ref (with the multi-turn reviewer remark above): per-ref targeting is step 6's. Holds.
- **A14** — stateVersion 1→2: the `held` shape change must invalidate stale step-3 checkpoint rows (ver-mismatch discard verified at session-projection/src/index.ts). Required, accepted.
- **A15** — the fold reads the verdict for the ledger (passive marking only); the enforcement listener remains the single ACTION reader. Accepted with the A17e static scope-update.
- **A16** — export the centrifuge `./invariant` subpath + publish `lib/invariant.js` + invariants peer/dev deps (latent step-3 gap made load-bearing). Accepted.

## Build plan status

1. Boot gate — done (round 1) · 2. Five gate events — done (round 2) · 3. Centrifuge projection domain + signature card — done (round 3, attested) · 4. Axis check enforcement — done (round 4, attested) · **5. Hold doctrine — VERIFIED GREEN, committed `44f6660`, awaiting attestation + publication** · 6. Classifier — next (or after the D7 inheritance commission — Amihai's call) · 7. Modes — after 6 · 8. Falsifiable battery — grew: seal + bracket + card + static + unit (axis 8, hold 20) live.

*Verifier: Hermes. The machine proposes; the human attests.*
