# BUILD STEP D7 — test battery

> Status: **proposals for Hermes to run against the patched checkout.** The
> builder cannot execute. Read `../design-note.md` first — it is the
> authoritative design (inheritance selection, turnGate storage, re-hand, delta
> declaration, mode note, FLIP section, deviations, step-6 boundary).

## What each test proves

| Test | Requirement | Where |
| --- | --- | --- |
| (a) fresh-start-anchored | a fresh log → first gate-x field `{ anchor: claimRef }` (mode absent), delta `[claimRef]`, claimRef ≥ 0, state `held-pending` | `inheritance.spec.ts` |
| (b) seeded-inherits | a fork child's first gate-x field byte-equals the seed handoff field; state stays `mechanical` | `inheritance.spec.ts` |
| (c) the-unblock | a REAL fork descent → fold verdict STASIS, no `fractal/axis-moved`, `turn/end` completed, no refusal | `inheritance.spec.ts` |
| (d) tamper-still-refuses | a seeded child declaring a DIFFERENT anchor → MOVING → `fractal/axis-moved` + cancel (fail-closed arm) | `inheritance.spec.ts` |
| (e) turn-chain | turn 1 anchored; gate-b re-hands; turn 2 inherits turn 1's field; turn 2 delta = its own claim | `inheritance.spec.ts` |
| (f) gate-b-rehand | gate-b hands the turn's DECLARED field/delta, never the claimRef fabrication | `inheritance.spec.ts` |
| (g) fold-unchanged | computeVerdict: recast / STASIS / MOVING / null / mode handling | `inheritance.spec.ts` |
| (h) structure-only | gate-x/gate-b field+delta carry refs/numbers only; centrifuge invariant companion stays green | `inheritance.spec.ts` |
| (i) regression | seal gate, turn bracket, centrifuge card, step-5 hold (20/20), step-4 axis (8/8, FLIP applied) | `test-regression.sh` |

Plus the static prohibitions: the re-hand is verbatim, the inheritance selection
is present, the pre-D7 fabrications are gone, no attestation channel, no verdict
branch in the loop driver — `check-static.sh`.

## Runners (Hermes)

```bash
bash build/inheritance/test/check-static.sh                 # static prohibitions — no boot
bash build/inheritance/test/test-unit-inheritance.sh        # (a)-(h) vitest
bash build/inheritance/test/test-regression.sh              # (i) seal+bracket+card+hold 20/20+axis 8/8 (flipped)
```

## Pre-requisites (Hermes, before running)

1. Apply `../patch-specs/agent-loop.patch-spec.md` (the D7 code change).
2. Apply `../patch-specs/inheritance-tests.patch-spec.md` (place the spec).
3. Apply the **rule-7 FLIP** to the step-4 axis battery (`../design-note.md` §7):
   the real-fork-descent test in `axis-enforcement.spec.ts` flips from
   MOVING/aborted to STASIS/completed. The stay-green list (tamper arm + 6
   others) is NOT changed.

## Failure-output contract

- **static** greps use `grep -nF`/`grep -nE`, so a violation names `file:line`
  and the offending line verbatim.
- **vitest** assertions name the exact expectation and print the observed event
  list. The loop specs read `session.events`, whose envelopes are
  `{ type, seq, data }` with zero-based `seq`; they locate turns by `turn/start`
  seq boundaries and the fork seed boundary by `session/end-seed` seq.
- **invariant** failures (h) are `InvariantError` with the package name
  (`@deepseek-ai/dsh-session-projection-centrifuge`) and the rejected field, so a
  structure-only violation pinpoints the exact reconstructable field.

## Honest limits (stated on the record)

- **The STASIS arm is now REAL** (the whole point of D7): test (c) drives a real
  fork descent and asserts the child completes. This is the enforcement's STASIS
  arm's first live exercise.
- **`recast` is mechanically rare.** With delta `[claimRef]` at every x-gate, a
  real descent's handoff delta (`[parentClaim]`) and declared delta
  (`[childClaim]`) can never be equal across a seed boundary; `recast` is
  reachable only by hand-crafted logs. Test (g) proves it at the unit level.
- **Fresh-session turns each hold (unchanged).** Turn 2+ of a fresh session
  declares an INHERITED field while still emitting `held-pending` (session-level
  `freshStart`); the hold-vs-inherited refinement is step 6's.
