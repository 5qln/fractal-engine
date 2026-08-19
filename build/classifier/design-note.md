# DESIGN NOTE — the classifier (mechanical input classes, correction targeting, the attested closure)

> Build step 6 (commission #9), DESIGN.md §6 line 42 (+ §5/§7 for the card/verdict
> context). Status: **proposal for Hermes to verify and apply.** The builder
> cannot execute; every anchor below was read verbatim from the checkout at
> `e86602a` (the D7 ∞0′ inheritance commit). Additive where possible; the
> commission-required value replacements and the one dead-field removal are
> flagged, each with its verbatim BEFORE. Machine proposes; the human attests.

This note builds ON the step-3 centrifuge note, the step-4 axis note, the step-5
hold note, and the D7 inheritance note, and never re-derives them. Step 5 proved
the machine's first non-mechanical `state` emission (the fresh-start hold) and
built the close rule (`isAttested && claimIsHuman`, gate-matching). D7 proved the
byte-exact inheritance selection (`parentHandoff === undefined` → anchored, else
inherited). Step 6 is where those two meet: **the classifier turns the human's
word into a mechanical correction target, and the closure records the human's
attestation without tripping L3.**

---

## 0. Sourcing note

All anchors below were read verbatim from `/home/deploy/deepseek-harness` at
`e86602a`. The single-writer rule still holds: this note writes ONLY into
`/home/deploy/fractal-engine/build/classifier/`; the patch specs target the
harness files and Hermes applies them.

---

## 1. The classifier — three classes, exact deterministic signals (cited)

The classifier lives **inside the loop driver** (`packages/core/agent-loop/src/agent.ts`),
at the claim-admission site — the `if (!this.turnGate.emitted.has('x'))` block,
`agent.ts:348`. This is the same site where the held-surface and the D7
inheritance selection already run, so the classifier reuses their signals with
no new plumbing. It is **not** a new package (no A6 build-graph plumbing or
invariant companion is forced; the existing centrifuge + agent-loop + session
companions cover the emissions — §11).

**The mechanical signals (each cited):**

1. **The claim's source** — `decision.messages[0]?.source.kind === 'user'`
   (`agent.ts:355`, the held-surface human-claim check). The human source is
   `{ kind: 'user' }` (`packages/llm/llm/src/message.ts:101`). The correction
   target rides a new optional field on that source (§3).
2. **The open holds** — `this.deriveOpenHeldRefs()` (`agent.ts:267-296`), the
   held-pending gate-x refs minus those closed by a later attested gate-x in a
   human-claim turn. Refs only.
3. **The turn/inbox state** — the **anchored/inherited predicate**, the D7
   inheritance selection `parentHandoff === undefined` (`agent.ts:375-378`).
   `parentHandoff = this.session.events.findLast(event => event.type ===
   'fractal/gate-b')` — the parent's handoff. `undefined` → **anchored** (a true
   fresh declaration); present → **inherited** (a continuation).

**The exact rules (deterministic, no model call, no second authority):**

| class | predicate (evaluated once per turn, at gate-x) | cited |
|---|---|---|
| **correction** | human claim AND `source.correctingRef` is a non-empty string AND `deriveOpenHeldRefs().includes(correctingRef)` | agent.ts:267 + :355 + message.ts:101 |
| **question** | human claim AND not-correction AND `parentHandoff === undefined` (anchored) | agent.ts:375-378 |
| **continuation** | human claim AND not-correction AND `parentHandoff !== undefined` (inherited) | agent.ts:375-378 |

Only **human claims** are classified (the commission's "Every human claim …
classified"). A machine claim (`source.kind !== 'user'` — plugin/model/tool,
`message.ts:100-105`) is the machine's own evidence and gets **no** `fractal/classify`
event; its gate-x still emits per the hold refinement (§7) but the classifier is
silent.

**Never gating:** the classification is a **logged proposal**. The `class` value
is written to the `fractal/classify` event and otherwise feeds nothing that
branches the loop driver's control flow — no `if (classification === …)` guards,
no blocking, no redirect, no reorder. The turn bracket, the gate chain, and the
axis all proceed exactly as before. (Static test (h).)

**The class/state alignment** (a consequence worth stating, not hiding): the
classifier's class and the gate-x `state` cohere — question → `held-pending`
(anchored holds), continuation → `mechanical` (inherited does not), correction →
`attested` (the closure). The classifier proposes the class; the gate-x emission
records the state. One deterministic predicate (`anchored`), two aligned reads.

---

## 2. The classification event — `fractal/classify` (A12 applies)

The classification is a LOGGED PROPOSAL, so it is a new durable log event under
the `fractal/` namespace. A12 applies in full: session types + known-event-types
+ gen-persistence-catalog; the generator's output is canonical.

**Schema** (added to `SessionEventMap`, `packages/core/session/src/types.ts`):

```ts
'fractal/classify': {
  state: 'mechanical'
  source: 'mechanical'
  /** Seq of the enclosing `turn/start` — pins the proposal inside the turn bracket. */
  turnRef: number
  /** Seq of the turn's claim (the first `user/message` of the turn). */
  claimRef: number
  /** The proposed class — a proposal, never a gate. */
  class: 'question' | 'correction' | 'continuation'
  /** The correction's target ref (String(claimRef)); present ONLY when class === 'correction'. */
  targetRef?: string
}
```

- **Structure-only** — `turnRef`/`claimRef` are seqs, `class` is a fixed literal,
  `targetRef` is a ref (String of a seq). No message text, model output, or
  prompt content (prohibition c).
- **Log-only, no `SurfaceOp`** — exactly like `fractal/gate-*`, `fractal/card`,
  `fractal/axis-moved`, `fractal/held-surface`.
- **Emitted once per turn**, inside the `emitted.has('x')` guard, after the
  claim admission and before the new gate-x. Emitted only for human claims.
- **A12 canonical action:** after the type change lands, Hermes runs
  `pnpm run gen-persistence-catalog` and commits ITS output
  (`known-event-types.ts` + `docs/persistence-catalog.md`). The
  `known-event-types.patch-spec.md` provides the byte-equivalent additive edit
  (`'fractal/classify',` sorts after `'fractal/card',`).

---

## 3. The correction wire + the relay contract (rule 4)

step-4-scope.md settles the confirmation surface: **human-only, via the relay
chain (him → Hermes → dsh)**; nothing in dsh asks a human directly. The human's
word arrives as a `user/message` claim. The correction's TARGET must therefore
ride **in the claim**, mechanically.

**The wire:** extend the human source with one optional ref field:

- `packages/llm/llm/src/message.ts:101` — `  user: { kind: 'user' }` becomes
  `  user: { kind: 'user'; correctingRef?: string }`.
- `correctingRef` is the **String(claimRef)** of the held gate being corrected —
  the same string the fold ledger uses (`HeldEntry.ref`, centrifuge
  `src/index.ts:230`) and `deriveOpenHeldRefs()` returns (`agent.ts:267`).
- A ref, never content. `MessageSourceMap` is already documented
  merge-extensible (`message.ts:98-100`); adding an optional field to the `user`
  variant is additive and does not break any existing `{ kind: 'user' }` literal
  (optional fields never break assignability).

**Relay-side contract (interface note — what Hermes must include):** when
forwarding the human's word that confirms/attests a held gate, Hermes must
produce the claim as

```ts
createUserMessage({
  content: [/* the human's word, verbatim */],
  source: { kind: 'user', correctingRef: String(<held claimRef>) },
})
```

and deliver it as a normal `followup`/`send` claim (the loop driver's existing
admission path). `correctingRef` is the S that was held — the durable reference
the human is attesting. It is the ONLY mechanical link between the human's word
and the specific held gate.

**Never gating:** a claim whose `correctingRef` is absent, empty, malformed, or
not among the open holds is classified **question/continuation** (by the
`anchored` predicate), never an error path. A stale ref (already closed) is
simply not-a-correction — it falls through cleanly.

**Why a structured field over a content convention:** the classifier is required
to be deterministic with "no model call, no second authority" (rule 1). A
structured `source.correctingRef` is parsed by a single `===`/`.includes()`, with
no free-text parsing and no ambiguity. A content convention would make the
machine parse the human's prose, and a mis-parse would silently misfile a
correction — the opposite of "proposed, never gating." The field also stays
out of `deriveMessages()` model history (only `content` projects), so the human's
word is unchanged to the model.

---

## 4. The closure — the attested gate-x, its site, and the L3 resolution (rule 2)

**The closure IS the correction turn's gate-x.** A correction does not emit a
second gate-x; it emits the turn's ONE gate-x with `state: 'attested'`,
`source: 'emergent'`, and the target. This is "the correction is both the
attestation of what was held and the new input that re-opens the cycle at that
gate's S" (DESIGN.md §6 line 40) — the attestation and the re-open are the same
event.

**Exact event shape** (loop-driver emission, inside the correction turn's
bracket, BEFORE the new work — the held-surface pattern, `agent.ts:352-366`):

```ts
this.session.append('fractal/gate-x', {
  gate: 'x',
  state: 'attested',            // the human's attestation of the held gate
  source: 'emergent',           // the current CARRIED the transition (learning-aligner mark)
  turnRef: this.turnGate.turnRef,
  claimRef: this.turnGate.claimRef,   // the correction's own claim seq (the new S)
  field: { ...this.turnGate.declaredField, mode: 'anchored' },  // §8 mode marking
  delta: this.turnGate.declaredDelta,
  targetRef: correctionTarget,  // the held ref being attested (String(claimRef))
})
```

**Emission site (file:line):** `agent.ts:384-392` (the gate-x append inside the
`if (!this.turnGate.emitted.has('x'))` block). The classifier/closure
computation is inserted after the D7 inheritance selection
(`agent.ts:375-382`) and before `emitted.add('x')` (`agent.ts:383`), so the
closure is emitted inside the turn bracket, after the held-surface and before
the new work — surfacing the ledger, never gating (the held-surface pattern,
`agent.ts:352-366`).

**The L3 crux — resolved with the learning-aligner's `emergent` mark:**

- The fold's L3 predicate is `event.data.source === 'mechanical' &&
  event.data.state === 'attested'` (centrifuge `src/index.ts:207`; gate-y `:256`,
  gate-z/gate-a `:267`, gate-b `:276`). It counts **machine-emitted** attestation
  as false authority.
- The closure emits `source: 'emergent'`, not `'mechanical'`. `source: 'emergent'`
  is the learning-aligner's own mark for "the current carried the transition"
  (`xyzab-one-flow.md` — the emergent/mechanical table; `FractalGateBase.source`,
  `session/src/types.ts:248`, already `'emergent' | 'mechanical'`). The human
  carried this transition (the human attested); the machine only RECORDS it.
- Therefore: **the human-word closure does NOT increment L3** (`'emergent' ===
  'mechanical'` is false). **A machine-attested gate still DOES** (`source:
  'mechanical' && state: 'attested'` is unchanged). The false-authority arm stays
  load-bearing (requirement ii).
- **The close rule's `claimIsHuman` requirement stays satisfied** (requirement
  iii): the fold tracks `claimIsHuman` from the turn's first `user/message`
  source (`centrifuge src/index.ts:178-195`), and the correction turn's claim is
  `source.kind === 'user'`, so `state.claimIsHuman === true` → the close fires.

**Why `emergent` and not a separate closure event kind:** a separate
`fractal/held-closed` event would move the close rule out of the gate-x handler
and introduce a second closure authority. The `emergent` mark uses the EXISTING
vocabulary (the source union already has `'emergent'`) and the EXISTING close
transition (`isAttested && claimIsHuman`) — the fold change for step 6 is then
ONLY the per-ref refinement (§5), not a new handler. This is the minimal honest
design and it is exactly what the commission's rule 2 names ("the closure event
records a transition CARRIED BY THE HUMAN'S WORD — the learning-aligner's own
'emergent' mark").

**The machine still never attests (prohibition a):** the loop driver emits
`state: 'attested'` ONLY with `source: 'emergent'` (the human-carried mark),
never with `source: 'mechanical'`. The `source: 'emergent'` + `state: 'attested'`
combination is the machine RECORDING the human's word, not attesting on its own
authority. Enforced by the static test (§10) and, structurally, by L3's unchanged
`source === 'mechanical'` arm.

---

## 5. The per-ref close rule (fold) — old → new

**Old** (centrifuge `src/index.ts:241-242`):

```ts
      if (isAttested && claimIsHuman) {
        nextState = { ...nextState, held: [] }
      }
```

**New** (per-ref, backward-compatible — target-absent keeps the step-5
gate-matching close so the step-5 close tests stay green, §9):

```ts
      if (isAttested && claimIsHuman) {
        nextState = {
          ...nextState,
          held: event.data.targetRef === undefined
            ? []                                                        // step-5 gate-matching close (no target)
            : nextState.held.filter(entry => entry.ref !== event.data.targetRef),  // per-ref close (step 6)
        }
      }
```

- **Per-ref:** a human correction targets ONE open `HeldEntry.ref`
  (`centrifuge src/index.ts:230`); the close removes EXACTLY that entry, not the
  whole gate's set. Other open refs stay open (test (b)).
- **Backward-compatible:** a `'attested'` gate-x with no `targetRef` (the
  hand-crafted step-5 shape, and a machine-attested corrupt log) still closes the
  whole gate's set — the step-5 `held: []` behavior. The step-5 close tests stay
  green unchanged (§9 stay-green list).
- The `targetRef` field is added to the gate-x payload type
  (`session/src/types.ts:408-411`) as optional, present only on the closure.

The fold's L3 predicate (`:207`) and the enter/dominated transitions are
**untouched** — the ONLY fold change for step 6 is this per-ref close.

**Lockstep refinement (the loop driver's mechanical derivation):**
`deriveOpenHeldRefs` (`agent.ts:267-296`) also closes on an attested gate-x
(`agent.ts:287-289`, `for (const ref of refs) closed.add(ref)`), and it feeds the
mechanical card (`agent.ts:497`) and the held-surface (`agent.ts:356`) — which
must AGREE with the fold's ledger (hold note §4). It is refined in lockstep to
per-ref: a targeted closure removes exactly `event.data.targetRef`; a target-less
attested gate keeps the step-5 gate-matching close. (HUNK A4 of the agent-loop
patch spec.)

---

## 6. Re-opening at the held gate's S (rule 3)

**Mechanically, "re-opens the cycle at that gate's S" is the normal turn
bracket, nothing more.** The correction is admitted as a new claim through the
existing path:

```
turn/start → user/message (the correction = the new S) → [fractal/held-surface]
           → fractal/classify (proposal) → fractal/gate-x (state attested, source
           emergent, targetRef R — the closure) → step/start → model work →
           fractal/gate-y → fractal/gate-z → fractal/gate-a → fractal/gate-b
           (re-hand, now mode-carrying) → turn/end
```

- The correction claim **becomes the turn's claim** (`claimRef = the correction's
  own seq`), so the gate chain runs afresh on the corrected input — that is the
  "new input that re-opens the cycle."
- The held gate's S is **not** re-emitted as a second gate-x; the single gate-x
  of the correction turn is the closure. There is **no full gate re-emission**
  and no re-play of the held gate's chain — DESIGN.md §6 line 40 says the
  correction is "the new input," not a re-run of the held turn. The re-open is
  the admission of the correction through the existing bracket.
- The axis stays consistent: the correction turn declares `field` (inherited from
  the parent handoff, byte-exact per D7, plus the confirmed mode §8) and
  `delta = [correctionClaimRef]`; gate-b re-hands it. No new axis machinery
  (test (d)).

---

## 7. The hold-vs-inherited refinement (rule 5) — exact predicate

**Old predicate** (session-level, `agent.ts:386`):

```ts
              state: this.freshStart ? 'held-pending' : 'mechanical',
```

where `freshStart = !session.events.some(e => e.type === 'session/end-seed')`
(`agent.ts:93`, assigned `:112`).

**New predicate** (turn-local, the D7 inheritance predicate, `agent.ts:376-378`):

```ts
              state: anchored ? 'held-pending' : 'mechanical',
```

where `const anchored = parentHandoff === undefined` — the SAME
`parentHandoff === undefined` the D7 inheritance selection uses
(`agent.ts:376-378`). The hold proposal now fires ONLY when the declaration is
ANCHORED (no parent handoff).

**Effect (each case, cited):**

- **Turn 1 of a fresh session** — no prior `fractal/gate-b` → `anchored` →
  `held-pending`. Holds. ✓
- **Turn 2+ of a fresh session** — turn 1's gate-b exists → `inherited` →
  `mechanical`. No hold. (This is the round-5 D12 reviewer remark and the D7
  note §8 first bullet, both resolved here.) ✓
- **Seeded first turn** — the seed's parent gate-b exists → `inherited` →
  `mechanical`. No hold (unchanged from step 5). ✓
- **The open turn-1 hold still surfaces at turn 2** — `deriveOpenHeldRefs()` is
  untouched; the held-surface still fires before the new gate-x. ✓

**Dead-field consequence (flagged, forced by the refinement):** the private
`freshStart` field (`agent.ts:93`, `:112`) becomes unread — its only use was
`:386`. The patch spec flags its removal (one line `:93` + one line `:112`), the
single deletion this commission forces; it is not a gratuitous edit (the D7 note
§8 explicitly deferred this refinement to step 6, and rule 5 replaces the
predicate). See the hold note's flagged one-line narrowing
(`build/hold/design-note.md` §3 "if the attester instead intends ONLY the first
gate-x … the check becomes `!events.some(end-seed) && !events.some(gate-x)`");
D7 makes the cleanest form (`parentHandoff === undefined`) available, exactly as
the commission's rule 5 requires.

---

## 8. Mode marking at the human's x-gate (rule 6) + the verdict-interplay proof

**The design:** when the human's word confirms a declaration (the correction, the
fresh-start hold closure), the mode is recorded ON the field. Step 6 is the only
mechanical way the field's mode changes; D7 left both sides mode-less
(`build/inheritance/design-note.md` §5).

The loop driver, at the correction (inside the gate-x block, before the
`emitted.add('x')`), writes:

```ts
if (correctionTarget !== undefined) {
  this.turnGate.declaredField = { ...this.turnGate.declaredField, mode: 'anchored' }
}
```

- **'anchored'** for a confirmed fresh declaration: after rule 5 (§7), every
  open hold IS a fresh (anchored) declaration, so the confirmed mode is
  `'anchored'`. This is the live, loop-driver-reachable arm.
- **'inherited'** for a confirmed continuation: symmetric in the fold vocabulary
  (`computeVerdict` handles both; `FractalField.mode`,
  `centrifuge src/types.ts:26`), exercised at the fold unit level with a
  hand-crafted inherited hold. It is not loop-driver-reachable in step 6 because
  rule 5 removes inherited holds — stated honestly, not hidden.

The marked field rides the **re-hand** (gate-b emits `this.turnGate.declaredField`,
`agent.ts:454`, unchanged) and the **inheritance** (D7's byte-exact
`{ ...parentHandoff.data.nextAxis.field }`, `agent.ts:376-378`) — so the mode
propagates to the next turn and the next descent automatically. No new
transport is needed.

**The verdict-interplay proof (through the fold):**

`computeVerdict` (`centrifuge src/index.ts:58-64`) compares
`(handoff.field.mode ?? null) === (declared.field.mode ?? null)` plus the anchor.
So a mode-carrying side versus a mode-less side computes **MOVING**. The marking
is designed so the CONFIRMED chain stays consistent:

1. **After marking, both sides carry the mode.** The parent's gate-b re-hands
   `{ anchor: c1, mode: 'anchored' }`; the child's gate-x inherits it byte-exact
   (D7) and declares `{ anchor: c1, mode: 'anchored' }`. `computeVerdict(handoff,
   declared)`: anchor equal AND `'anchored' === 'anchored'` → fields equal →
   deltas differ → **STASIS**. The confirmed chain keeps computing correctly
   across the next descent.
2. **Fail-closed arm:** a child that DROPS the mode (declares `{ anchor: c1 }`
   mode-less) → `'anchored' === null` is false → **MOVING** → step 4's
   enforcement refuses. The mode is part of the field; dropping it is a false
   declaration, caught exactly like anchor drift.
3. **'inherited' arm (fold-level):** `computeVerdict({anchor:5, mode:'inherited'},
   {anchor:5, mode:'inherited'})` → fields equal → STASIS (symmetric).

Proven by test (e) — live (mark → re-hand → fork → STASIS) and fold
(computeVerdict mode cases + a hand-crafted inherited confirmation).

---

## 9. THE FLIP2 — hold-battery scope-update (rule 7)

Rule 5 (the hold-vs-inherited refinement, §7) changes the fresh-session behavior
the step-5/D7 battery asserted: **turn 2+ of a fresh session inherits and does
NOT hold.** The honest finding: the hold battery proper (20/20) never asserted
the per-turn hold — its loop tests assert turn-1 holds, seeded no-hold, and
surfaces-first; none asserts turn-2 holds. The per-turn hold was asserted in the
D7 inheritance battery's test (e), flagged there as "the step-5 fresh-start hold
still fires per turn" (a documented step-5 behavior, refined in step 6).

**Flips (file: test name: old → new):**

- `packages/session/session-axis-enforcement/tests/inheritance.spec.ts`
  · `(e) turn-chain — inheritance across turns of one fresh session` (line 276):
  - OLD: `expect(gateX2.data.state).toBe('held-pending')` (comment: "the step-5
    fresh-start hold still fires per turn").
  - NEW: `expect(gateX2.data.state).toBe('mechanical')` (comment:
    "hold-vs-inherited refinement (step 6): turn 2 inherits, so it does NOT
    hold").

Net: exactly ONE assertion flips; the inheritance battery stays 13/13 (count
unchanged); the hold battery stays 20/20 (no flip within it).

**Stay-green list (MUST stay green, no change):**

1. `hold-loop.spec.ts` → `(a) fresh-start hold` (turn 1 anchored → held-pending),
   `(b) seeded no-hold` (inherited → mechanical), `(e) surfaces-first` (turn-1
   hold surfaces at turn 2; turn-2 state not asserted).
2. `hold.spec.ts` → the ledger close tests (a target-less attested gate keeps the
   step-5 gate-matching close), the L3 tests (machine-attested still counts L3),
   the dominated/movement tests, the checkpoint/restore tests.
3. `hold-invariant.spec.ts` → all 7 (structure-only).
4. `inheritance.spec.ts` → (a)–(d), (f), (g), (h) unchanged.
5. `axis-enforcement.spec.ts` + `axis-invariant.spec.ts` → 8/8 (the D7 FLIP
   already applied; no further change).

The exact before/after and the A19 static scope-update are in
`patch-specs/flips.patch-spec.md`.

---

## 10. Static-test scope-update (the A17e/A18 precedent, new amendment A19)

Step 5's `build/hold/test/check-static.sh` (f) item 2 asserts "the loop driver
NEVER emits `state: 'attested'`" (`grep state: 'attested'` over `agent.ts`).
Step 6's closure DOES emit `state: 'attested'` — but only with
`source: 'emergent'` (the human-carried mark). The static scope-update (recorded
as **A19**, same precedent as step 5's A17e and D7's A18):

- **OLD:** the loop driver emits no `state: 'attested'` anywhere.
- **NEW:** the loop driver never emits `state: 'attested'` **with**
  `source: 'mechanical'`. The single sanctioned `state: 'attested'` is the
  closure, `source: 'emergent'` — the human-carried mark. Any
  `state: 'attested'` beside `source: 'mechanical'` in `agent.ts` fails.

The new `build/classifier/test/check-static.sh` encodes this and adds the
classifier-specific prohibitions (h): the `class` value never branches control
flow, no attestation-channel reference, and the machine-attested combination is
absent.

---

## 11. Structure-only + the invariant companions (test i)

- The `fractal/classify` event is validated at write time by a new
  `validateClassify` in the centrifuge invariant companion
  (`packages/session/session-projection-centrifuge/src/invariant.ts`), following
  the held-surface precedent (the companion already validates loop-driver
  hold-doctrine emissions). Exact key set
  `['claimRef','class','source','state','turnRef']` (+ `'targetRef'` iff
  `class === 'correction'`), mechanical envelope, int refs, class domain,
  non-empty-string target. No content keys.
- The closure gate-x's structure-only shape (refs + a mode literal + the target
  ref) is asserted directly in the test (the inheritance test (h) pattern —
  key-set assertions), plus the machine-never-attests combination is the static
  test's job.
- The EXISTING companions stay green: the centrifuge companion ignores the new
  `fractal/classify` unless we dispatch it (we do, additively), the session
  companion's relational checks treat `fractal/classify` and the closure gate-x
  as log-only (`default` case), and the agent-loop companion validates request
  reconstruction only (unaffected). Test (i) runs a real correction turn under
  the mounted companions and asserts the turn completes.

---

## 12. Deviations from DESIGN.md (each with its forcing reason)

- **D13 — the correction wire is a structured `source.correctingRef` field, not a
  content convention.** DESIGN.md §6 line 42 names the classes but not the wire;
  the commission's rule 4 allows "a structured field on the claim, or a content
  convention." Forcing reason: the classifier must be deterministic with "no
  model call, no second authority" (rule 1); a structured ref is parsed by one
  `.includes()`, a content convention would parse prose and misfile on a
  mis-parse — the opposite of "proposed, never gating."

- **D14 — 'inherited' mode marking is fold-symmetric, not loop-driver-reachable
  in step 6.** DESIGN.md §7's `mode: 'inherited' | 'anchored'` is fully present
  in the fold vocabulary; but rule 5 (the hold fires only at an anchored
  declaration) removes inherited holds, so the live confirmation always records
  `'anchored'`. Forcing reason: a "confirmed continuation" would require an
  inherited hold, which rule 5 eliminates. The 'inherited' arm is proven at the
  fold level (hand-crafted), not fabricated into a live path that cannot occur.

- **A19 — static scope-update** (see §10), and **the `freshStart` dead-field
  removal** (§7) — execution necessities forced by rule 5, recorded as
  amendments, not DESIGN.md deviations.

No other DESIGN.md deviation: §6 line 42 (classifier proposes, never gates),
line 40 (correction = attestation + re-open at S), §6 line 38-41 (three-valued
confirmation, ledger, surfacing, MOVING-dominates) are implemented literally.

---

## 13. The step-7 boundary (modes)

Step 6 owns: **input classification** (question/correction/continuation, the
`fractal/classify` proposal), **correction targeting** (the per-ref close + the
attested/emergent closure), **re-open-at-S** (the closure-as-gate-x), **the
hold-vs-inherited refinement** (`anchored`), and **the mode marking** (the human's
x-gate confirmation records `mode` on the field, propagating through the re-hand
and inheritance).

Step 7 (modes — DESIGN.md §8) will own, OUT of scope here:
1. **Standard / Code / Minimal / Creator** mode semantics — the card's
   presentation as full/machine-readable/minimal, and the creator's
   "artifact-is-a-cell-at-next-boot iff attested AND no held-pending" rule.
2. **Standing-policy coverage of held STASIS-class gates** (DESIGN.md §6 line 41)
   — the `coverable` flag exists (step 5) but no policy reads it yet.
3. Any mode-dependent card emission or boot-time cell-ness decision.

Step 6 delivers the CLASSIFIER and the closure; it does NOT build the four modes
or standing-policy coverage.

---

## 14. The three prohibitions, by construction

- **(a) Never attests.** The loop driver emits `state: 'attested'` ONLY with
  `source: 'emergent'` (the human-carried closure); L3's `source === 'mechanical'
  && state === 'attested'` arm stays load-bearing. No `approval`/`userQuestions`/
  `commands`/`standing-policy` reference is added. The classifier classifies and
  records; the closure records the HUMAN's word. Static test (h).
- **(b) Never acts on MOVING beyond stop-and-surface.** The classifier never
  reads the verdict, never retries or corrects on MOVING. Step 4's enforcement
  remains the single MOVING action. Static test (h).
- **(c) Never stores content.** `fractal/classify`, `targetRef`,
  `source.correctingRef`, and the closure gate-x carry refs (seqs/strings of
  seqs), a class literal, and a mode literal ONLY. Structure-only test (i).

---

## 15. Files in this directory

- `design-note.md` — this note.
- `patch-specs/message-source.patch-spec.md` — `correctingRef?` on the `user`
  source (`packages/llm/llm/src/message.ts`).
- `patch-specs/session-types.patch-spec.md` — `fractal/classify` +
  `fractal/gate-x.targetRef?` (`packages/core/session/src/types.ts`).
- `patch-specs/known-event-types.patch-spec.md` — `fractal/classify` registration
  (A12; byte-equivalent of the generator output).
- `patch-specs/agent-loop.patch-spec.md` — the classifier, the closure, the hold
  refinement, the mode marking, the `deriveOpenHeldRefs` per-ref lockstep, and
  the `freshStart` removal.
- `patch-specs/centrifuge-index.patch-spec.md` — the per-ref close rule.
- `patch-specs/centrifuge-invariant.patch-spec.md` — the `validateClassify`
  validator + dispatch.
- `patch-specs/classifier-tests.patch-spec.md` — places the three reference
  specs into `packages/session/session-projection-centrifuge/tests/`.
- `patch-specs/flips.patch-spec.md` — FLIP2 (inheritance test (e)) + the A19
  static scope-update target.
- `classifier-fold.spec.ts`, `classifier-loop.spec.ts`,
  `classifier-invariant.spec.ts` — the reference vitest batteries.
- `test/` — `check-static.sh`, `test-unit-classifier.sh`, `test-regression.sh`,
  `README.md`.
