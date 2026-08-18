# BUILD STEP 4 — test battery

> Status: **proposals for Hermes to run against the patched checkout.** The
> builder cannot execute. Read `../design-note.md` first — it is the
> authoritative design (listener, read path, abort mechanics, surface schema,
> deviations, x-gate note).

## What each test proves

| Test | Requirement | Where |
| --- | --- | --- |
| (a) enforcement-fires | a MOVING child refuses its return (aborted, not completed) and lands the structure-only `fractal/axis-moved` in the child's log | `axis-enforcement.spec.ts` (direct listener + real fork descent) |
| (b) stasis-flows | a STASIS child changes nothing; a fresh start changes nothing | `axis-enforcement.spec.ts` |
| (c) only-sanctioned-reader | the verdict is branched on ONLY by the single enforcement listener | `check-static.sh` |
| (d) fail-closed | no attestation-channel reference; an aborted turn yields no attested artifact | `check-static.sh` + `axis-enforcement.spec.ts` |
| (e) structure-only | the surface event carries no reconstructable content (asserted through the invariant companion) | `axis-invariant.spec.ts` |
| (f) regression | seal gate, turn bracket, centrifuge card still green | `test-regression.sh` |

## Runners (Hermes)

```bash
bash build/axis/test/check-static.sh                 # (c) + (d) static — no boot
bash build/axis/test/test-unit-axis.sh               # (a)(b)(d)(e) vitest
bash build/axis/test/test-regression.sh              # (f) seal + bracket + card
```

## Failure-output contract

- **static** greps use `grep -n`, so a violation names `file:line` and the
  offending line verbatim.
- **vitest** assertions name the exact expectation and print the observed
  event list (the descent spec reads `forkChild.session.events`, whose
  envelopes are `{ type, seq, data }` with zero-based `seq`).
- **invariant** failures are `InvariantError` with the package name and the
  rejected field (`fractal/axis-moved carries unexpected key "content"`),
  so a structure-only violation pinpoints the exact reconstructable field.

## Why the STASIS arm is unit-level (not a real descent)

The step-2 loop driver emits `field.anchor = claimRef` (the child's OWN claim
seq) and the parent's gate-b handoff carries the parent's own claim seq, so a
real fork descent is MOVING **by construction** at mechanical emission
(design-note deviation D7). The STASIS negative case is therefore constructed
directly: a fork child whose gate-x declares the same field anchor as the
parent's handoff (with a different delta set), dispatched through the real
`agent/turn-stopping` serial seam against a stub agent.
