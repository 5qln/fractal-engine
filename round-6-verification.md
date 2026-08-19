# BUILD ROUND 6 — VERIFICATION RECORD (Hermes, external verifier)

**Commission:** #8 — D7: the ∞0′ inheritance, the byte-exact axis handoff (DESIGN.md §7 line 48 + the ∞0′ resolution, lines 66–73).
**Builder:** dsh headless run r10 (single run, ~17 min, VPS). 9 files in `build/inheritance/`.
**Verifier:** Hermes. Anchors verified against the real checkout at `44f6660` (15/15 HIT), applied, executed, and committed as `e86602a` (lefthook full gate green). Step 5's commit `44f6660` was the base; the D7 cell is its own commission per Amihai's modularity word.

## What the builder delivered

- `design-note.md` — 13 sections: the defect restated in the real machinery, the inheritance predicate, the re-hand, the claimRef≥0 proof (§7 fallback collapses to rung 1, cited at agent.ts:343-344 + the :327-330 early-return guard), the delta declaration (`[claimRef]`, §7 line 49), the mode note (settled machine-side absence), the unblock verification, the FLIP section, the noted interactions, the persistence note (no new persistence — turn-local state re-read within the same bracket), deviations (none substantive), the step-6 boundary.
- `patch-specs/agent-loop.patch-spec.md` — hunks D1–D5 on the single code target `packages/core/agent-loop/src/agent.ts` + two stale-comment corrections (C1: gate-x "delta starts empty"; C2: gate-b "not the loop driver's").
- `patch-specs/inheritance-tests.patch-spec.md` + `inheritance.spec.ts` — the (a)–(h) battery placed into `packages/session/session-axis-enforcement/tests/`.
- `test/` — `check-static.sh` (re-hand verbatim, selection present, fabrications gone, prohibitions a/b), `test-unit-inheritance.sh`, `test-regression.sh`, `README.md`.

## Anchor verification (all verbatim in the checkout BEFORE applying)

- 15/15 checks HIT — turnGate declaration + initializer, emitted.clear, emitted.add('x'), the gate-x field fabrication, the gate-x empty delta, the gate-b fabrication, both stale comments, zero pre-existing findLast/declaredField, the held-surface close anchor, the axis-spec FLIP target + stopReason assertion, and the inheritance spec's absence.

## What Hermes applied (all execution-only beyond the commission-named value replacements)

- D1–D5 verbatim per the patch spec (D4/D5 are the commission-required single-line value replacements; D1–D3 additive).
- C1/C2 comment corrections (builder-flagged, A17c-style).
- **The FLIP (rule 7, A17e precedent):** the axis battery's real-fork-descent test (a) rewritten to the post-D7 world — `stopReason 'completed'`, zero `fractal/axis-moved`, `turn/end.reason { kind: 'completed' }`, fold verdict `'STASIS'` via the snapshot (the hold-loop-proven API). The tamper/fail-closed arm (direct listener, hand-built drifted child) and the other 7 of 8 axis tests unchanged. Header comment corrected in the same pass.
- **A18 — axis `check-static.sh` scope-update.** The step-4 static's (c) check flagged the fold's step-5 hold-ledger marking (index.ts:233 `coverable:` + :247 dominated rule) — a PRE-EXISTING staleness from step 5, NOT a D7 regression (the fold file is sha256-identical to its 44f6660 backup; D7 never touched it; the step-5 hold static already carries the corrected scope). Scope-updated: the fold moved out of the never-branch set into a dedicated (c2) check that allows EXACTLY the two ledger-marking lines and nothing else (the enforcement listener remains the single ACTION reader).

## Executed results (post-patch, real harness)

| Test | Result | Evidence |
|---|---|---|
| Full host build (`tsc -b tsconfig.host.json`) | **PASS** | exit 0 |
| Lint (89 rules, 2471 files) | **PASS** | 0 warnings, 0 errors; lefthook staged-lint green on commit (3 files) |
| D7 static prohibitions (inheritance check-static) | **PASS** | re-hand verbatim, findLast selection present, both pre-D7 fabrications gone, no attestation channel, no verdict branch in the loop driver |
| Inheritance battery (vitest) | **PASS 13/13** | (a) fresh-start anchored at claim seq, mode absent, delta `[claimRef]`, held-pending untouched · (b) seeded child's gate-x field byte-equals the seed handoff, state mechanical · **(c) the-unblock — real fork descent: verdict STASIS, zero axis-moved, turn/end completed** · (d) tampered child (different anchor) → MOVING → axis-moved + cancel — the fail-closed arm · (e) turn-chain: turn 2 inherits turn 1's field, declares its own delta · (f) gate-b re-hands the turn's declared field/delta (anti-fabrication asserted) · (g) computeVerdict 5 cases incl. mode semantics · (h) structure-only key sets + invariant companions accept a real D7 run |
| Axis battery (FLIP applied) | **PASS 8/8** | the flipped real-fork test green; the direct-listener MOVING refusal (tamper arm) green; invariant 3/3 green |
| Hold battery | **PASS 20/20** | unchanged — seeded-no-hold still mechanical, ledger/card/surfacing all green |
| Step-4 axis static (A18 scope-updated) | **PASS** | (c) single reader, (c2) fold ledger-only, (d) fail-closed |
| Step-5 hold static | **PASS** | scope-updated (c), one close path, no machine close |
| Regression (seal, bracket, card) | **PASS** | seal tamper-refused + restored · turn bracket x→y→z→a→b · card six elements structure-only + centrifuge statics |

## The honest remainder (explicit)

- **A real-run MOVING firing on a real fork can no longer be produced by the honest driver** — a seeded child now inherits by construction, so genuine drift requires a false-declaring child (a bug or tampering). The fail-closed arm stays proven at the enforcement-listener unit level with hand-built drifted logs (test (d)); that is the correct and only honest proof available post-D7.
- **`recast` is now mechanically rare.** With delta `[claimRef]` on both sides, a real descent's handoff delta (`[parentClaim]`) and declared delta (`[childClaim]`) can never collide across a seed boundary — recast is reachable only by hand-crafted logs. Stated on the design note, not hidden.
- **Fresh-session turn 2+ declares an INHERITED field while still holding** (session-level `freshStart`). Step 5's settled behavior, untouched by design; the refinement belongs to step 6.
- **Step 5 and D7 both await Amihai's attestation**; publication (push to 5qln/fractal-engine) follows attestation as with steps 1–4.

## Deviations & amendments

- **No substantive DESIGN.md deviation** — §7 line 48 and the ∞0′ resolution implemented literally. The delta/recast consequence and the fallback collapse are recorded as honest consequences.
- **A18** (Hermes, execution-only): axis static scope-update as above — pre-existing step-5 staleness surfaced by the full battery this round, fixed and recorded.

## Build plan status

1. Boot gate — done (round 1) · 2. Five gate events — done (round 2) · 3. Centrifuge projection domain + signature card — done (round 3, attested) · 4. Axis check enforcement — done (round 4, attested) · 5. Hold doctrine — done (round 5, awaiting attestation) · **D7 ∞0′ inheritance — VERIFIED GREEN, committed `e86602a`, awaiting attestation** · 6. Classifier — next · 7. Modes — after 6 · 8. Falsifiable battery — grew: seal + bracket + card + statics (axis/centrifuge/hold/D7) + unit (axis 8, hold 20, inheritance 13) live.

*Verifier: Hermes. The machine proposes; the human attests.*
