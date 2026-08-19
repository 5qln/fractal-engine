# DESIGN NOTE — the four run modes (Standard / Code / Minimal / Creator), standing-policy coverage, the boot-time reader

> Build step 7 (commission #10), DESIGN.md §8 (lines 56–60) + §6 line 41 +
> §10 + §9. Status: **proposal for Hermes to verify and apply.** The builder
> cannot execute; every anchor below was read verbatim from the checkout at
> `d8debc8`. Additive where possible; the commission-required predicate changes
> (Code hold-suppression, Minimal collapse) are flagged, each with its verbatim
> BEFORE. Machine proposes; the human attests.

This note builds ON the step-3 centrifuge note, the step-4 axis note, the step-5
hold note, the D7 inheritance note, and the step-6 classifier note, and never
re-derives them. Step 5 proved the machine's `coverable` flag exists but no
policy reads it (`centrifuge index.ts:233`). Step 6 proved the human's word
records attestation as the `emergent` closure (`state: 'attested'` +
`source: 'emergent'`). Step 7 is where those two meet the four run modes: the
mode is declared per run, the card is emitted per mode, and the Creator's
artifact is read — never decided — at boot.

---

## 0. Sourcing note

All anchors below were read verbatim from `/home/deploy/deepseek-harness` at
`d8debc8`. The single-writer rule holds: this note writes ONLY into
`/home/deploy/fractal-engine/build/modes/`; the patch specs target the harness
files and Hermes applies them.

---

## 1. THE MODE DECLARATION — where it lives, the schema, the naming (cited)

**The four run modes are a session/run-level declarative property, carried as a
durable log-only `fractal/run-mode` event.** This is the SAME last-wins fold the
three existing per-session declarative knobs use, each cited:

- `approval/policy` — `effectiveApprovalPolicy(events)` folds the LAST
  `approval/policy` (`packages/interaction/user-approval/src/index.ts:112-118`,
  "The session's approval-policy override: the last `approval/policy` event").
- `permission/preset` — `effectivePermissionPreset(events)` folds the LAST
  `permission/preset` (`packages/interaction/permission-presets/src/index.ts:81-87`).
- `agent-preset/selected` — `resolveSessionPreset(session)` folds the LAST
  `agent-preset/selected` then falls back to the header
  (`packages/preset/agent-presets/src/session.ts:48-54`).

The declaration is **logged as a durable fractal/ event** (A12 applies: session
types + known-event-types + gen-persistence-catalog; the generator's output is
canonical — §9). It is **declared once per run by the run's authoring surface**
(the relay / the session creator, before the first turn), **NOT by the loop
driver, NOT derived from content.** The loop driver only READS it.

**Event schema** (added to `SessionEventMap`, `packages/core/session/src/types.ts`):

```ts
'fractal/run-mode': {
  /** The run mode (DESIGN.md §8). Declared once per run; last-wins; absent/invalid → 'standard'. */
  runMode: RunMode
}
```

**The fold** (the loop driver's primary read, a pure module-level function in
`packages/core/agent-loop/src/agent.ts`):

```ts
export function resolveRunMode(events: readonly SessionEvent[]): RunMode {
  const last = events.findLast(event => event.type === 'fractal/run-mode')
  if (last === undefined) return 'standard'
  const value: unknown = last.data.runMode
  return value === 'standard' || value === 'code' || value === 'minimal' || value === 'creator'
    ? value
    : 'standard'
}
```

- **Absent or invalid → `'standard'` (fail-open, never an error path).** The
  fold never throws; it returns `'standard'` for a missing event and for any
  value outside the four-literal domain (belt-and-braces against a foreign log;
  the invariant companion refuses an invalid WRITE at the source, §10, but a
  reader meeting an invalid value in a foreign log still fails open).
- **Naming choice — `runMode`, everywhere.** The word `mode` is taken:
  `FractalField.mode` (`'inherited' | 'anchored'`) is the FIELD's mode
  (`agent.ts:88`, `centrifuge src/types.ts:26`), the human's x-gate confirmation
  from D7/step 6. Reusing `mode` would collide with it in the card, the fold,
  and every grep. `runMode` is unambiguous and reads distinctly in the loop
  driver, the event, the invariant, and the boot reader. The type is
  `type RunMode = 'standard' | 'code' | 'minimal' | 'creator'` in
  `session/types.ts` (beside `FractalVerdict`), so both the loop driver and the
  boot reader import it from `@deepseek-ai/dsh-session`.

**Why not the other candidates the commission offered (each cited, each
rejected):**

1. **`SessionHeader.agentPreset`** (`session/types.ts:98`, also `meta.agentPreset`
   `:120`) — a creation-fact STRING for the model-facing preset composition
   (`agent-presets`), not a run mode. The four modes are run modes over the SAME
   preset, and the commission requires the declaration be a LOGGED fractal/
   event (the header is a creation fact, not a log event). Rejected.
2. **A structured claim-source field** (`MessageSourceMap.user`,
   `llm/src/message.ts:101`) — per-claim, derived from content; violates
   "declared once per run, NOT derived from content." Rejected.
3. **A cordis.yml node** — the composition, not the run's declarative state; a
   mode is a property of the run, not a plugin set. Rejected.

---

## 2. STANDARD — byte-equivalence (the regression contract, argued)

**Standard IS the current behavior.** With no `fractal/run-mode` in the log,
`resolveRunMode` returns `'standard'`, and every mode branch introduced below is
a FALSE guard — so the loop driver's standard emission is **byte-equivalent to
`d8debc8`**: the full mechanical card at `agent.ts:534`, the held-surface at
`agent.ts:360`, the gate-x at `agent.ts:426`, and the held list first at the
next human turn.

The argument, against the primary regression contract (classifier 22/22,
inheritance 13/13, axis 8/8, hold 20/20, statics, seal/bracket/card):

1. **The loop driver's standard path is untouched.** The only agent.ts changes
   are (i) the additive `resolveRunMode` fold (a pure read, no emission change),
   (ii) the `runMode` local (a read), (iii) the Code hold-suppression guards
   (`runMode !== 'code' && …` — FALSE in standard, so the standard predicate is
   IDENTICAL), and (iv) the Minimal card branch (`runMode === 'minimal'` — FALSE
   in standard, so the standard `fractal/card` append is IDENTICAL). No standard
   emission changes.
2. **The fold (centrifuge) is behavior-identical.** The only centrifuge change
   is the additive pure export `coverableRefs` (§6) — a read, no `applyFold`
   change, no card change.
3. **The new event types (`fractal/run-mode`, `fractal/card-minimal`,
   `fractal/boot-refusal`) are only EMITTED in non-standard modes or by the
   authoring surface / boot reader.** A standard run emits none of them.
4. **The new package (boot reader) no-ops in standard.** It scans for artifacts
   carrying a `fractal.manifest.yml`; none exist in the existing batteries, so
   it emits nothing and changes nothing.

The standard-default test (a) re-runs the full battery unmodified (§11) to PROVE
this; the design ARGUES it here.

---

## 3. CODE — read, never attested (the exact hold-suppression predicate)

**"Machine-readable" adds NOTHING — state it.** The existing `fractal/card`
envelope IS structured data: it is the typed `FractalCard & { state, source,
turnRef }` (`session/types.ts:289-304` + `:442-447`), validated at write time by
the centrifuge companion's exact key-set + domain checks (`centrifuge
src/invariant.ts:40-83`). A consumer reads `card.verdict`, `card.corruption`,
`card.sourceRatios`, `card.held`, etc. as plain JSON. **Code mode's card is
therefore byte-identical to Standard's card envelope** (the same six elements);
the ONLY Code-mode difference is that no hold ever fires, so `card.held` is
always `[]`.

**The exact hold-suppression predicate (old → new), cited:**

Old (`agent.ts:393-396` + `:408-411`):

```ts
            const correctionTarget = correctingRef !== undefined && correctingRef !== ''
              && this.deriveOpenHeldRefs().includes(correctingRef)
              ? correctingRef
              : undefined
```
```ts
            let gateState: 'attested' | 'held-pending' | 'mechanical' = 'mechanical'
            if (correctionTarget !== undefined) gateState = 'attested'
            else if (anchored) gateState = 'held-pending'
            const gateSource: 'emergent' | 'mechanical' = correctionTarget !== undefined ? 'emergent' : 'mechanical'
```

New (Code mode never holds, never targets a correction, never closes):

```ts
            const correctionTarget = runMode !== 'code' && correctingRef !== undefined && correctingRef !== ''
              && this.deriveOpenHeldRefs().includes(correctingRef)
              ? correctingRef
              : undefined
```
```ts
            let gateState: 'attested' | 'held-pending' | 'mechanical' = 'mechanical'
            if (runMode !== 'code' && correctionTarget !== undefined) gateState = 'attested'
            else if (runMode !== 'code' && anchored) gateState = 'held-pending'
            const gateSource: 'emergent' | 'mechanical' = runMode !== 'code' && correctionTarget !== undefined ? 'emergent' : 'mechanical'
```

- **The question arm (`anchored → held-pending`) does NOT hold in Code mode.**
  The `runMode !== 'code' && anchored` guard is the exact predicate change; in
  Code mode an anchored declaration falls through to `gateState = 'mechanical'`.
- **No correction targeting.** `runMode !== 'code' && …` forces `correctionTarget
  === undefined` in Code mode — a `source.correctingRef` claim is ignored (it
  falls through to the anchored/inherited classification), never a correction.
- **gate-x state/source in Code mode:** always `'mechanical'`/`'mechanical'` —
  never `'held-pending'`, never `'attested'`, never `'emergent'`.
- **What a human claim classifies as in Code mode:** `'question'` (anchored) or
  `'continuation'` (inherited), **never `'correction'`** (correction targeting is
  suppressed). The class is a structural anchored-declaration reading (a pure
  proposal); what changes is the gate-x STATE. The step-6 class/state alignment
  (`question → held-pending`, classifier note §1) is **Standard-only**; Code
  deliberately decouples it (`question → mechanical`) because no hold may fire.
- **The held-surface never fires in Code mode** — it is guarded by
  `openHolds.length > 0` (`agent.ts:359`), and Code mode never enters a hold, so
  `deriveOpenHeldRefs()` is always `[]`. No extra change needed; test (c) asserts
  it.
- **No attestation-channel reference** is added (the loop driver already has
  zero — verified today). Static test (h) asserts.

**L3 stays load-bearing in every mode.** The fold's L3 predicate
(`source === 'mechanical' && state === 'attested'`, `centrifuge index.ts:207`)
is untouched. Code mode never emits `attested` at all, so it can never trip L3;
and a machine-attested gate elsewhere still counts L3. Test (h) + the existing
hold battery's L3 tests cover it.

---

## 4. MINIMAL — the collapsed card, the proposal flag, the staged-docs resolution

**The card collapses to a NEW event `fractal/card-minimal`** (a distinct
`SessionEventMap` member — the full `fractal/card` type is a fixed six-element
shape the existing invariant refuses to relax, so a second shape is a second
event type, not a widened first):

```ts
'fractal/card-minimal': FractalCardMinimal & {
  state: 'mechanical'
  source: 'mechanical'
  turnRef: number
}
```

```ts
export interface FractalCardMinimal {
  /** The exact verdict; null at mechanical emission (the loop driver computes no drift). */
  verdict: FractalVerdict | null
  /** The five corruption codes (all zero at mechanical emission, as on the full card). */
  corruption: FractalCorruption
  /** The held COUNT (a number), not the held list. */
  heldCount: number
  /** Resonance = the source ratios (emergent:mechanical). */
  resonance: FractalSourceRatios
  /** The proposal flag — the collapse is flagged as proposal (mechanical marking, not disposition). */
  proposal: true
}
```

- **The full elements are ABSENT in Minimal mode:** no `alphaThread`, no
  `inf0Trajectory`, no `sourceRatios` (as a named field — it is `resonance`), no
  `held` list (it is `heldCount`), no `honestLimit`. The invariant companion
  validates the collapsed shape and rejects the full six-element keys (§10);
  test (d) asserts the full elements are absent.
- **Emission:** the loop driver emits `fractal/card-minimal` instead of
  `fractal/card` when `runMode === 'minimal'` (agent.ts card block, §9). The
  fold's `fractal/fold` projection is UNCHANGED (it always computes the full six
  elements — the card projection is mode-independent; only the loop driver's
  EMISSION collapses).

**Resolution of "resonance" (cited, no deviation):** DESIGN.md §5 line 30 names
the card element "the source ratios (emergent:mechanical — machine proposes,
human confirms, derived from the log)". That ratio is the only mechanical
candidate for the §8 line 59 "resonance". The corpus gives NO different
mechanical reading: xyzab-one-flow.md names resonance at gate-z as the FELT
φ⋂Ω lock (lines 32, 46 — "felt click … human confirms resonance", "structural
alignment without felt lock"), and the mechanical card's gate-z carries
`resonanceRef: ''` always (`types.ts:421-422` "No mechanical source — emitted
empty"; `agent.ts:649`). A felt lock has no mechanical source, so it cannot be a
mechanical card field; the emergent:mechanical ratio is the one mechanical
resonance reading. **`resonance === sourceRatios`; no deviation.**

**The proposal flag.** `proposal: true` marks the collapsed card's CONTENTS as a
proposal — exactly §8 line 59 "contents flagged as proposal". It is a mechanical
marker, never a disposition (§9: "Minimal's 'flagged as proposal' is mechanical
marking, not disposition"). No action branches on it; it rides the card.

**"staged docs" resolution (cited, resolvable):** "staged docs" = the `docs/`
directory staged in the workspace — `BUILD-PHASE-HANDOFF.md:31` ("verify against
the real checkout … docs/ staged in the workspace"), `commission-2.txt:5`
("docs/ (staged)"), `hermes-round2.md:8` ("13 of your cited passages found
verbatim in the staged docs (architecture § …)"), `build/plugin/gate-events-spec.md:12`
("exist in the staged docs"). DESIGN.md §8 line 59's own parenthetical
"(contents flagged as proposal; not in the staged docs)" therefore means: the
MINIMAL collapse's exact shape is a proposal and is NOT yet specified in the
staged docs — DESIGN.md names only the four collapsed fields, not the envelope.
The exact collapsed shape above is flagged `proposal: true` for exactly that
reason. **Resolvable; no deviation** (the parenthetical is itself the source;
"staged docs" = the `docs/` corpus).

---

## 5. CREATOR — the factory floor (DESIGN.md §8 line 60 + §10)

### (a) RUN SIDE — a plugin-authoring run that never decides cell-ness

A `runMode === 'creator'` run behaves like **Standard** for the card: the full
`fractal/card` emits, holds fire and are corrected normally, the attestation
closure records `state: 'attested'`/`source: 'emergent'` as usual. The run
**never decides cell-ness** — there is no activation, no boot-reader call, and no
`cell`/`not-cell` branch anywhere on the run side. The loop driver's only
Creator difference from Standard is: none (the card emission is the full card;
the mode local is simply not `'code'`/`'minimal'`).

**The artifact manifest (cited machinery).** The authored plugin directory is the
real agent-preset directory — a directory holding `agent.cordis.yml`
(`packages/preset/agent-presets/src/discovery.ts:26`, `COMPOSITION_FILE`),
authored under the user-writable root (`writableRoot(roots)`,
`agent-presets/src/authoring.ts:65-70`, the copy/delete authoring surface
`:136-170`). The artifact carries a NEW manifest beside `agent.cordis.yml`
pointing at the authoring session's durable ref:

```yaml
# fractal.manifest.yml (beside agent.cordis.yml in the authored plugin directory)
authoringSessionId: "<SessionId string>"
```

Structure-only: one durable ref. The authoring session is persisted by the real
session persistence backend (`session-persistence-jsonl`, base bundle
`cordis.patch.yml:98-101`), and its fold card checkpoint row is the durable
`(sessionId, 'fractal/fold', ver, seq, val)` the projection cache writes at
turn/end (hold note §4, `session-projection-cache/src/index.ts:205-209`).

### (b) BOOT SIDE — a reader, never a decider

A NEW package `packages/session/session-creator-boot/` (the boot reader; A6
build-graph plumbing + an invariant companion — §9). It is mounted in the base
bundle beside the centrifuge it reads (the axis-enforcement precedent). At boot
it scans the user preset root for directories carrying `fractal.manifest.yml`,
reads each manifest's `authoringSessionId`, reads that session's fold card, and
applies the boot predicate.

**THE BOOT PREDICATE, VERBATIM:**

```ts
/** DESIGN.md §8 line 60: an artifact is a cell at next boot iff its card was
 *  attested AND no held-pending gate remains. The predicate is EXACTLY this —
 *  the boot never decides cell-ness; it transcribes the human's attestation. */
export function isCell(attested: boolean, heldPendingCount: number): boolean {
  return attested === true && heldPendingCount === 0
}
```

with its two reads (structure-only, never the verdict):

```ts
/** The human's attestation = the step-6 closure (state 'attested' + source
 *  'emergent'). A machine-attested gate (source 'mechanical') does NOT count —
 *  L3's false-authority arm stays load-bearing. */
export function runAttested(events: readonly SessionEvent[]): boolean {
  return events.some(e => e.type === 'fractal/gate-x'
    && e.data.state === 'attested' && e.data.source === 'emergent')
}

/** held-pending count = the fold card's open `held` length (refs). */
export function readAuthoringRun(events: readonly SessionEvent[], card: FractalCard): {
  cell: boolean
  attested: boolean
  heldPendingCount: number
} {
  const attested = runAttested(events)
  const heldPendingCount = card.held.length
  return { cell: isCell(attested, heldPendingCount), attested, heldPendingCount }
}
```

**THE NO-VERDICT-READ PROOF.** The predicate reads exactly two facts: (1)
`attested` — the presence of a `fractal/gate-x` with `data.state === 'attested'`
and `data.source === 'emergent'` (two fixed literals, never a verdict); (2)
`heldPendingCount` — `card.held.length` (the ledger length, a count). It reads
**neither `card.verdict` nor any of `card.corruption`, `card.sourceRatios`,
`card.alphaThread`, `card.inf0Trajectory`**. The verdict's ONE action reader is
step 4's enforcement listener (`session-axis-enforcement/src/index.ts`, the
`card.verdict !== 'MOVING'` branch) — the boot reader adds no second verdict
read, so step 4's single-MOVING-reader constraint is intact. Static test (f)
greps the boot reader for `verdict` and asserts none.

**The refusal is logged honestly (structure-only).** When `isCell === false`,
the boot reader appends:

```ts
'fractal/boot-refusal': {
  state: 'mechanical'
  source: 'mechanical'
  /** The artifact's authoring session id (a durable ref). */
  artifactRef: string
  /** WHY: the run was never attested, or attested but a held gate remains. */
  reason: 'unattested' | 'attested-but-held'
  /** The held-pending count at refusal time (0 for 'unattested' with no holds, or >0). */
  heldPendingCount: number
}
```

- `'unattested'` — `attested === false` (regardless of held-pending count).
- `'attested-but-held'` — `attested === true && heldPendingCount > 0`.
- Structure-only: a ref, a fixed literal, a count — no verdict, no content.

**"The boot never decides cell-ness" — the precise meaning.** The predicate is a
mechanical TRANSCRIPTION of a decision the human already made: the human attested
the authoring run and left nothing held. The boot reader does not evaluate the
artifact's content, does not read the verdict, does not apply judgment — it
reports `cell`/`not-cell` from the durable attestation state. The boot reader
does NOT mount the artifact itself (mounting is the preset machinery's job,
keyed on the reader's report); the mount integration is the step-7/step-8
boundary (§8). The boot reader never auto-authors anything (§9).

---

## 6. STANDING-POLICY COVERAGE (§6 line 41) — where it lives, the exact predicate, coverage ≠ attestation

**The standing-policy/permission surface (cited).** The two real surfaces are:
`packages/interaction/user-approval` — the `approval/request` waterfall
(`src/index.ts:257-276`), the `approval/policy` `'ask' | 'never'` knob
(`:94-97`), and the `approval/asked`/`approval/decided` audit pair; and
`packages/interaction/permission-presets` — the sandbox/approval preset knobs
(`src/index.ts:159-218`) recording `permission/preset`. **Neither reads the
fold's `coverable` flag yet** — that is the commission's premise. (There is no
fourth "standing policy" service in the checkout; "standing policy" in §6 line
41 maps onto the approval/permission surface's auto-cover path — the
deterministic `approval/policy: 'never'` grant and the permission-preset knob.)

**Where the coverage rule lives.** The fold (centrifuge) already OWNS `coverable`
(`centrifuge index.ts:233`, `verdict === 'STASIS' || verdict === null`) and the
dominated rule (`:253-258`, MOVING → `coverable: false`). The coverage rule is a
pure exported predicate in the centrifuge — ONE home, testable at the fold level:

```ts
/** The open held refs a standing policy may auto-cover (STASIS/null; never
 *  MOVING/recast/dominated). A pure READ — it never closes a hold and never
 *  emits attested (coverage ≠ attestation). DESIGN.md §6 line 41. */
export function coverableRefs(held: readonly HeldEntry[]): string[] {
  return held.filter(entry => entry.coverable).map(entry => entry.ref)
}
```

**The exact predicate:**

> A standing policy may auto-cover an operation affecting held gate `R` IFF the
> open `HeldEntry` with `ref === R` has `coverable === true` (i.e.
> `R ∈ coverableRefs(openHeld)`). MOVING / recast / dominated → `coverable ===
> false` → **refused**. **MOVING dominates:** the dominated rule
> (`centrifuge index.ts:253-258`) already maps every open entry to
> `coverable: false` the moment the fold verdict computes MOVING — a held STASIS
> or null entry that a drift later ran through is no longer coverable ("never
> the gap a drift ran through").

**The null-class case, resolved honestly (cited).** §6 line 41 prohibits covering
"MOVING" and "never the gap a drift ran through" (the dominated entries). A
fresh-start hold (verdict `null`) is **neither**: it has no parent handoff
(`handoffAndDeclared`, `centrifuge index.ts:306-321` returns `handoff: null` for
a fresh log), so there is no drift to dominate — it is the degenerate
non-drifting (health) member of "STASIS-class". **null is coverable**, exactly
as step 5 already committed (`coverable: verdict === 'STASIS' || verdict === null`,
`index.ts:233`); the dominated rule then flips it to `coverable: false` the
instant a drift runs through the session. **No deviation** — the machinery
already encodes the right answer; this note resolves the reasoning.

**Coverage ≠ attestation (the crux).** `coverableRefs` is a pure READ of the
ledger. It returns refs; it **never mutates the fold state** (no close — the
close transition is `isAttested && claimIsHuman`, `index.ts:242-249`), **never
appends an event**, and **never emits `state: 'attested'`**. Coverage is an
operation-PERMISSION gate; only the human's word (the step-6 `emergent` closure)
moves a gate out of held-pending and emits attested (prohibition a). The
permission surface's auto-cover wiring (consulting `coverableRefs` before a
grant) is an integration act layered over the relay — the predicate is what step
7 builds and proves; the grant wiring is the boundary (§8).

---

## 7. The three prohibitions, mode-specific (DESIGN.md §5 line 32)

- **(a) NEVER ATTEST.** Code mode makes this mechanical: `gateState` is never
  `'attested'` and `gateSource` is never `'emergent'` (§3). The Creator's boot
  reader READS attested cards, never decides (§5). Standing-policy coverage
  never emits attested (§6). L3's machine-attested arm (`source === 'mechanical'
  && state === 'attested'`, `index.ts:207`) stays load-bearing in every mode.
- **(b) NEVER ACT ON MOVING BEYOND STOP-AND-SURFACE.** No mode reads the verdict
  for action. The boot reader reads attested + held only, NEVER the verdict
  (§5). Standing policy never covers MOVING (coverable false; MOVING dominates,
  §6). Step 4's enforcement listener remains the single MOVING action.
- **(c) NEVER STORE CONTENT.** Mode declarations (a literal), the collapsed card
  (refs/counts/literals), the boot reads (refs/counts/literals), the refusal
  (a ref + literal + count) — structure only, never reconstructable content.
  Test (i) + the invariant companions.

---

## 8. What stays open (§9) + the step-7/step-8 boundary

- **Stays open:** no auto-resonance, no auto-disposition, no self-claiming, no
  self-propagation. Minimal's `proposal: true` is mechanical marking, not
  disposition. The Creator's boot reader never auto-authors anything.
- **Relay wiring OUT of scope:** Hermes forwarding the human's word with
  `correctingRef` is a separate integration act (the classifier note §3 relay
  contract). The mode machinery does NOT depend on it: the mode is declared per
  run by the authoring surface; the human's closure is ALREADY the step-6
  machinery, unchanged.

**THE STEP-7/STEP-8 BOUNDARY (the falsifiable battery consolidation).** Step 7
owns: the mode declaration + the Standard/Code/Minimal/Creator semantics, the
standing-policy coverage PREDICATE (the `coverableRefs` read), and the boot
reader's PURE predicate + refusal log. Step 8 owns (explicitly OUT of step 7):
(1) the relay end-to-end wiring (Hermes forwarding `correctingRef`); (2) the
permission-surface auto-cover wiring (user-approval consulting `coverableRefs`
before a grant); (3) the boot reader's discovery + persistence-read + MOUNT
integration (the actual scanning of `fractal.manifest.yml` directories and
gating the preset mount on the reader's report); and (4) the full falsifiable
battery consolidation — step 7's battery (a)–(j) is a PROPOSAL; step 8 folds it
into the single regression entry-point that the existing step-1–6 + D7 batteries
already share, and records the run under one `REGRESSION-RC=0` gate.

---

## 9. Deviations from DESIGN.md (each with its forcing reason)

- **D15 — the mode declaration is a durable `fractal/run-mode` event folded
  last-wins, not a preset/header/claim-source.** DESIGN.md §8 names the four
  modes but not the declaration's carrier. Forcing reason: the commission
  requires a LOGGED fractal/ event with fail-open absent/invalid → Standard; the
  last-wins fold is the repository's own pattern for per-session declarative
  knobs (`approval/policy`, `permission/preset`, `agent-preset/selected`), and a
  claim-source field is per-claim content (violates "once per run, not derived
  from content"). §1.
- **D16 — the Code-mode card is byte-identical to Standard's; "machine-readable"
  adds nothing.** Forcing reason: the existing `fractal/card` envelope IS
  structured, schema-validated data (§3); inventing a second "machine-readable"
  envelope would add a shape for no capability. The Code-mode difference is the
  hold-suppression, not the card shape. §3.
- **D17 — the Minimal collapsed card is a SECOND event type
  (`fractal/card-minimal`), not a widened `fractal/card`.** Forcing reason: the
  full card's six-element shape is load-bearing (the existing invariant refuses
  extra/missing keys, `centrifuge invariant.ts:29-83`, and the fold projects it);
  widening the full card would break the step-3/5 card batteries and the "full
  elements ABSENT" requirement. §4.
- **D18 — `resonance === sourceRatios`.** This is a RESOLUTION, not a deviation:
  §5 line 30 names the ratio as the only mechanical candidate, and the corpus's
  only other "resonance" (gate-z) is a felt lock with no mechanical source
  (`resonanceRef: ''`). Stated with citations (§4), no divergence from DESIGN.md.
- **D19 — the boot reader's `attested` is the `source === 'emergent'` closure,
  not a bare `state === 'attested'`.** Forcing reason: a machine-emitted
  `state: 'attested'` (`source === 'mechanical'`) is L3 false authority and must
  NOT satisfy "the card was attested"; the step-6 closure's `emergent` mark is
  the ONLY human-carried attestation the machinery records. §5.
- **D20 — the coverage rule is a pure `coverableRefs` predicate in the
  centrifuge, not a wired approval grant.** Forcing reason: the permission
  surface (user-approval/permission-presets) does not currently consult the
  fold, and wiring the auto-cover grant is an integration act layered over the
  relay (explicitly out of scope). Step 7 builds the predicate the grant will
  consult. §6.

No other DESIGN.md deviation: §8 line 60 (the boot predicate, verbatim), §6
line 41 (MOVING dominates, never the gap), §10 (genesis not omniscience), and
§9 (what stays open) are implemented literally; the null-class resolution
matches step 5's already-committed `coverable` predicate (§6).

---

## 10. Structure-only + the invariant companions (test i)

- `fractal/run-mode` — validated by a new `validateRunMode` in the centrifuge
  companion (exact key set `['runMode']`, domain
  `standard|code|minimal|creator`).
- `fractal/card-minimal` — validated by a new `validateCardMinimal` (exact key
  set `['corruption','heldCount','proposal','resonance','source','state',
  'turnRef','verdict']`, mechanical envelope, `proposal === true`, int domains,
  the full six-element keys ABSENT — `alphaThread`/`inf0Trajectory`/
  `sourceRatios`/`held`/`honestLimit` are refused as unexpected keys).
- `fractal/boot-refusal` — validated by the boot reader's own companion
  (`session-creator-boot/src/invariant.ts`), exact key set
  `['artifactRef','heldPendingCount','reason','source','state']`, mechanical
  envelope, `reason ∈ {unattested, attested-but-held}`.
- The EXISTING companions stay green (the centrifuge companion ignores the new
  events unless dispatched — we dispatch additively; the session companion
  treats them as log-only; the agent-loop companion validates request
  reconstruction only).

---

## 11. Files in this directory

- `design-note.md` — this note.
- `patch-specs/agent-loop.patch-spec.md` — `resolveRunMode` + `runMode` read +
  Code hold-suppression + Minimal collapse (the loop driver).
- `patch-specs/session-types.patch-spec.md` — `RunMode`, `FractalCardMinimal`,
  `fractal/run-mode`, `fractal/card-minimal`, `fractal/boot-refusal`.
- `patch-specs/known-event-types.patch-spec.md` — the three A12 registrations.
- `patch-specs/centrifuge-index.patch-spec.md` — `coverableRefs`.
- `patch-specs/centrifuge-invariant.patch-spec.md` — `validateRunMode` +
  `validateCardMinimal` + dispatch.
- `patch-specs/boot-reader-package.patch-spec.md` — the NEW
  `session-creator-boot` package (A6 plumbing + companion).
- `patch-specs/tsconfig-base.patch-spec.md`, `patch-specs/tsconfig-host.patch-spec.md`,
  `patch-specs/base-bundle.patch-spec.md` — the boot-reader build-graph plumbing.
- `patch-specs/modes-tests.patch-spec.md` — test placement.
- `creator-boot-index.ts`, `creator-boot-invariant.ts` — the boot-reader sources.
- `modes-loop.spec.ts`, `modes-invariant.spec.ts`, `coverage.spec.ts`,
  `creator-boot.spec.ts` — the reference vitest batteries.
- `test/` — `check-static.sh`, `test-unit-modes.sh`, `test-regression.sh`,
  `README.md`.
