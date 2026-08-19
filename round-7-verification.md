# BUILD ROUND 7 — VERIFICATION RECORD (Hermes, external verifier)

**Commission:** #9 — build step 6: the classifier (DESIGN.md §6 line 42): mechanical input classes, correction targeting, the attested closure, the hold-vs-inherited refinement, mode marking.
**Builder:** dsh headless run r11 (single run, ~30 min, VPS). 16 files in `build/classifier/`.
**Verifier:** Hermes. Anchors verified against the real checkout at `e86602a` (20/20 — the A19 count was the multi-line block's 3 occurrences: comment + grep + echo, as expected), applied, executed, and committed as `d8debc8` (lefthook full gate green). Step 6 rides its own commission per the D7 modularity precedent.

## What the builder delivered

- `design-note.md` (15 sections) — the classifier table, the correction wire + relay contract, the closure schema + L3 resolution, the per-ref close, the anchored hold refinement, the mode-marking verdict proof, FLIP2, deviations D13–D14, the step-7 boundary.
- 8 patch specs: `message-source` (the `correctingRef?` wire on the user source), `session-types` (gate-x `targetRef?` + the `fractal/classify` member), `known-event-types` (A12 byte-equivalent), `agent-loop` (A1–A4: classifier + mode marking, gate-x emission, freshStart removal, per-ref deriveOpenHeldRefs), `centrifuge-index` (C1: per-ref close), `centrifuge-invariant` (I1–I2: validateClassify + dispatch), `classifier-tests` (T1–T3 placement), `flips` (FLIP2 + A19).
- 3 reference vitest specs (fold 8, loop 8, invariant 6 — 22 tests total) + the shell battery (`check-static.sh`, `test-unit-classifier.sh`, `test-regression.sh`, `README.md`).

## The design (as accepted, with citations)

- **Classifier (deterministic, never gating):** correction = human claim + `source.correctingRef` targeting an open held ref → gate-x `state: 'attested'` / `source: 'emergent'`; question = human claim + anchored declaration → `held-pending`; continuation = human claim + inherited → `mechanical`. Machine claims get no classify event. The classification is a logged `fractal/classify` proposal.
- **L3 resolution:** the closure's `source: 'emergent'` (the learning-aligner's "the current carried the transition") keeps the fold's L3 predicate (`source === 'mechanical' && state === 'attested'`) firing on machine-attested only.
- **Per-ref close (fold):** `targetRef` present → filter exactly that entry; absent → the step-5 gate-wide close (backward-compatible arm keeps the step-5 tests green).
- **Hold refinement:** the hold keys on the anchored declaration (`parentHandoff === undefined` — the D7 predicate), not the session-level `freshStart` (removed). Fresh turn 1 holds; turn 2+ and seeded first turns don't.
- **Mode marking:** the correction records `mode: 'anchored'` on the declared field; it rides the re-hand and the byte-exact inheritance; the verdict stays STASIS across the next descent (proven through the fold).
- **Deviations:** D13 — structured `correctingRef`, not a content convention (deterministic classification demands it) · D14 — the `'inherited'` mode arm is fold-symmetric, not loop-reachable in step 6 (no inherited holds remain); proven at the fold level, not fabricated.

## Anchor verification (all verbatim in the checkout BEFORE applying)

- 20/20 checks HIT across all 7 code targets — agent.ts (A1–A4 sites incl. the D7-era declaredDelta tail, the freshStart total = 3), centrifuge index.ts (C1 close rule), invariant.ts (I1/I2), session types.ts (S1/S2, `fractal/classify` absent pre), llm message.ts (`user: { kind: 'user' }`, `correctingRef` absent pre), known-event-types (`fractal/card` position), inheritance.spec.ts (the FLIP2 assertion), and the hold static's A19 block.

## What Hermes applied (execution + scope-updates)

- A1–A4, C1, I1–I2, S1–S2, M1 verbatim per the patch specs (A2/A4/C1 are the commission-required modifications; A3 is the forced `freshStart` deletion; the rest additive).
- **A12:** ran `pnpm run gen-persistence-catalog` — the generated `'fractal/classify'` line landed at known-event-types.ts:36, byte-equivalent to the builder's K1 expectation.
- **FLIP2:** exactly one assertion flipped — inheritance.spec.ts (e): turn 2 `'held-pending'` → `'mechanical'` (the hold battery proper never asserted turn-2-holds — 20/20 stayed).
- **A19** (builder-proposed): hold static (f) item 2 re-scoped to "never machine-attested on its own".
- **A20** (Hermes, execution-only): the centrifuge static's (c2) "the loop driver never EMITS attested" check was made stale by the step-6 closure (it passed only because the emission is `state: gateState`, never a literal). Re-scoped: no hardcoded `state: 'attested',` emission + a positive guard (attested assigned only under the correction target).
- **Script fix (Hermes):** the classifier's `check-static.sh` had two unescaped backtick echo lines (`state:: command not found` on every run — the checks were real but the echo was mangled). Escaped; re-verified clean.

## Executed results (post-patch, real harness)

| Test | Result | Evidence |
|---|---|---|
| Full host build (`tsc -b tsconfig.host.json`) | **PASS** | exit 0 |
| Lint (89 rules, 2474 files) | **PASS** | 0/0; lefthook staged-lint green on commit (10 files) |
| Classifier battery (vitest) | **PASS 22/22** | fold 8 (L3-honesty, per-ref close, mode-marking verdict arms) · loop 8 (a/b/d/e/f/g/i — incl. the correction closure through the real loop: per-ref close, L3 stays 0, turn completes, mode mark → re-hand → fork → STASIS) · invariant 6 (structure-only, classify key sets) |
| Inheritance battery (FLIP2) | **PASS 13/13** | turn 2 mechanical (the refined world) |
| Axis battery | **PASS 8/8** | unchanged (D7 FLIP) |
| Hold battery | **PASS 20/20** | unchanged (target-less close arm kept the step-5 tests green) |
| Statics | **PASS** | classifier (never-gating, no channel, no hardcoded attested, guards) · hold (A19) · axis (A18) · centrifuge (A20) |
| Regression (seal, bracket, card) | **PASS** | seal tamper-refused + restored · turn bracket x→y→z→a→b · card six elements + centrifuge statics; REGRESSION-RC=0 |

## The honest remainder (explicit)

- **The closure's live end-to-end exercise is the relay's first act.** The machinery is unit-proven (a real correction flows through the loop driver → fold → ledger in test (b)), but NO live correction has flowed through the relay chain yet. The relay contract (settled in the design note): Hermes forwards the human's word as `createUserMessage({ source: { kind: 'user', correctingRef: String(<held claimRef>) } })`. That wiring is the next integration act, and it is also where the fresh-start confirmation (step-4-scope.md) becomes mechanical end-to-end.
- **`'inherited'` mode is fold-symmetric only** (D14) — no loop path produces a confirmed continuation in step 6; the arm is proven at the fold level.
- **Step 6 awaits Amihai's attestation**; publication follows attestation as with steps 1–5 + D7.

## Deviations & amendments

- **D13, D14** (builder, reviewed by Hermes — both hold) · **A19** (builder-proposed, applied) · **A20** + the check-static backtick fix (Hermes, execution-only, recorded).

## Build plan status

1. Boot gate — done (round 1) · 2. Five gate events — done (round 2) · 3. Centrifuge + card — done (round 3, attested) · 4. Axis enforcement — done (round 4, attested) · 5. Hold doctrine — done (round 5, attested) · D7 ∞0′ inheritance — done (attested, published) · **6. Classifier — VERIFIED GREEN, committed `d8debc8`, awaiting attestation** · 7. Modes — next · 8. Falsifiable battery — grew: seal + bracket + card + statics (classifier/hold/axis/centrifuge/D7) + unit (classifier 22, inheritance 13, axis 8, hold 20) live.

*Verifier: Hermes. The machine proposes; the human attests.*
