# BUILD ROUND 8 — VERIFICATION RECORD (Hermes, external verifier)

**Commission:** #10 — build step 7: the four modes (DESIGN.md §8): Standard / Code / Minimal / Creator, standing-policy coverage (§6 line 41), the Creator boot reader.
**Builder:** dsh headless run r12 (single run, VPS). 21 files in `build/modes/`.
**Verifier:** Hermes. Every patch-spec anchor verified verbatim against the real checkout at `d8debc8` BEFORE applying (100% HIT; pre-existence absence checks clean; test-kit deps proven from the passing classifier battery). Applied, executed, committed as `40496a9` (lefthook full gate green). Step 7 rides its own commission.

## What the builder delivered

- `design-note.md` (11 sections) — the mode declaration (last-wins `fractal/run-mode` fold, the repo's own per-session knob pattern), the Standard byte-equivalence argument, Code hold-suppression, the Minimal collapsed schema + the resonance/staged-docs resolutions, the Creator run/boot designs (boot predicate VERBATIM + no-verdict-read proof), the coverage rule, the prohibitions, D15–D20, the step-8 boundary.
- 9 patch specs + 4 reference sources + 4 vitest batteries + the shell battery (check-static, test-unit-modes, test-regression, README) — 21 files.

## The design (as accepted, with citations)

- **Mode declaration:** durable `fractal/run-mode` `{ runMode: RunMode }`, folded last-wins by a pure `resolveRunMode(events)`; absent/invalid → `'standard'` (fail-open). Naming: `runMode` everywhere — `mode` is taken (`FractalField.mode`). Declared by the run's authoring surface, never by the loop driver, never derived from content.
- **Standard:** byte-equivalent to d8debc8 — every new guard is FALSE in standard. Proven by the full battery with NO FLIPs.
- **Code:** `runMode !== 'code' &&` guards on the correction target and the gate-x state/source — no hold fires, no correction targeting, gate-x always mechanical; the card envelope is already machine-readable (D16: byte-identical).
- **Minimal:** `fractal/card-minimal` — verdict + corruption + heldCount + resonance (= sourceRatios, D18 resolution) + `proposal: true`; the six full elements ABSENT (invariant refuses them).
- **Creator:** run side = Standard behavior + a `fractal.manifest.yml` (`authoringSessionId`) beside `agent.cordis.yml`; boot side = NEW package `session-creator-boot` with the predicate **`isCell(attested, heldPendingCount) = attested === true && heldPendingCount === 0`** — `attested` = the step-6 human closure (`state:'attested'` + `source:'emergent'`; machine-attested never counts, D19); reads neither the verdict nor any card element (the no-verdict-read proof — step 4's enforcement listener stays the single MOVING reader); refusal logged as `fractal/boot-refusal` (ref + literal + count).
- **Standing-policy coverage:** pure `coverableRefs(held)` export from the centrifuge (the owner of the step-5 `coverable` flag) — STASIS/null only; MOVING/recast/dominated refused; MOVING dominates; coverage ≠ attestation (a read, never a close, never emits attested). Null IS coverable (fresh start has no handoff to drift from).

## Anchor verification (all verbatim at d8debc8 BEFORE applying)

- 30/30 checks: all patch-spec anchors HIT (agent.ts ×10 incl. the requestProposal block, the correctionTarget/gateState blocks, the card block; types.ts ×4; centrifuge index ×3; invariant ×3; known-event-types ×3; tsconfig.base/host; base bundle), absence checks clean (RunMode / resolveRunMode / fractal/run-mode / card-minimal / boot-refusal / session-creator-boot / coverableRefs all absent pre-apply), and the import/test-kit patterns match the proven classifier battery.
- **A12:** `pnpm run gen-persistence-catalog` landed the three lines at exactly the builder's expected positions (35/37/45); `verify-persistence-catalog --check` green.

## What Hermes applied (23 operations) + execution fixes (recorded)

- All 15 patch hunks verbatim per the specs (A1–A5, S1–S3, C1, I1–I2, B1, H1, BB1) + the new package (5 files byte-copied from the reference sources) + 3 test placements.
- **Hermes execution fixes (the builder's test-code defects, mechanical only):**
  1. Type fixes ×3 — unused `InvariantError` import dropped; `proposal: true` literal widening → `as const`; classify events type-narrowed via an `isClassify` guard.
  2. Test-expectation corrections ×2 — resonance `mechanical: 1 → 5` (the ratio loop counts all five gates of the turn chain, x/y/z/a/b — the machinery is right, the expectation was not); the missing-key invariant test built via destructure-rest (spreading `proposal: undefined` trips the session's JSON-serializability check BEFORE the invariant — never reached the missing-key path).
  3. Static re-scopes ×3 (the A20 pattern — statics went stale on honest new text): the `coverableRefs` doc comment reworded (it contained the literals `verdict === 'MOVING'` and "standing policy", which the axis + centrifuge statics grep); the classifier + centrifuge statics' positive guards updated to the runMode-guarded attested/gateSource forms (step 7's guard change made the round-7 A20 guards stale).
  4. A 141-char line → 140 (lefthook staged-lint catch, max-len).

## Executed results (post-patch, real harness)

| Test | Result | Evidence |
|---|---|---|
| Full host build (`tsc -b tsconfig.host.json`) | **PASS** | exit 0 (twice: pre- and post-fixes) |
| Lint (changed files, 11 files) | **PASS** | 0 violations; lefthook staged-lint green on commit |
| Modes battery (vitest) | **PASS 29/29** | loop (a/b/c/d/e incl. Code no-hold + correction-ignored, Minimal collapse + full-elements-absent, Creator no-decision) · invariant (structure-only, domain, envelope) · coverage (coverableRefs + fold flag + MOVING-dominates) · creator-boot (predicate arms, L3 arm, no-verdict-read, refusal payload) |
| Classifier battery | **PASS 22/22** | unchanged |
| Inheritance battery | **PASS 13/13** | unchanged |
| Axis battery | **PASS 8/8** | unchanged |
| Hold battery | **PASS 20/20** | unchanged |
| Statics (modes + classifier + hold + axis + centrifuge + inheritance) | **PASS** | incl. the modes static's h/f sections (no attestation channel, no hardcoded attested, mode never gates the turn, boot reader never reads the verdict) |
| Regression (seal, bracket, card) | **PASS** | REGRESSION: PASS — no FLIPs |

## The honest remainder (explicit)

- **The boot reader's discovery + persistence-read + MOUNT integration is step 8.** The predicate, the refusal shape/validator, and the L3-honest `runAttested` are unit-proven (11 tests); no live boot has scanned a `fractal.manifest.yml` and gated a mount yet.
- **The auto-cover GRANT wiring is step 8** (D20): `coverableRefs` is the predicate a standing policy will consult; the user-approval/permission surface does not call it yet.
- **The relay wiring is still the unperformed integration act** — the first live closure (Hermes forwarding the human's word with `correctingRef`) remains.
- **Battery consolidation (step 8):** the modes battery joins the single `REGRESSION-RC=0` gate.
- **Step 7 awaits Amihai's attestation**; publication follows attestation as with steps 1–6 + D7.

## Deviations & amendments

- **D15–D20** (builder, reviewed by Hermes — all hold: last-wins event carrier · Code card byte-identical · card-minimal as a second event type · resonance = sourceRatios (resolution, not deviation) · boot attested = emergent-only · coverage as a pure predicate). Hermes execution fixes above, recorded.

## Build plan status

1. Boot gate — done (round 1) · 2. Five gate events — done (round 2) · 3. Centrifuge + card — done (round 3) · 4. Axis enforcement — done (round 4) · 5. Hold doctrine — done (round 5) · D7 ∞0′ inheritance — done · 6. Classifier — done (round 7) · **7. Modes — VERIFIED GREEN, committed `40496a9`, awaiting attestation** · 8. Falsifiable consolidation + relay + surface — next.

*Verifier: Hermes. The machine proposes; the human attests.*
