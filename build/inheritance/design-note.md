# DESIGN NOTE — the ∞0′ inheritance (byte-exact axis handoff)

> Build step D7 (commission #8), DESIGN.md §7 line 48 + the ∞0′ resolution
> (lines 66–73). Status: **proposal for Hermes to verify and apply.** The builder
> cannot execute; every anchor below was read verbatim from the harness checkout
> at `44f6660`. Additive only; the commission-required single-line value
> replacements are flagged as such, each with its verbatim BEFORE. Machine
> proposes; the human attests.

This note builds ON the step-3 centrifuge note, the step-4 axis note, and the
step-5 hold note and never re-derives them. Step 4 proved the fold **computes**
the verdict and the enforcement listener **reads** it (one reader, one action).
Step 5 proved the loop driver's first non-mechanical emission (the fresh-start
hold). D7 is the loop-driver emission fix that makes a real descent compute
STASIS instead of MOVING — **the point at which verified descents flow and the
enforcement's STASIS arm gets its first live exercise.**

---

## 0. The defect, restated in the real machinery (cited)

The loop driver fabricates the axis twice, both from `this.turnGate.claimRef`:

- **Gate-x (claim admission), `agent.ts:368`** — `field: { anchor: this.turnGate.claimRef }`.
  A continuation must instead inherit the parent's handed field byte-exact.
- **Gate-b (the handoff), `agent.ts:432`** — `nextAxis: { field: { anchor: this.turnGate.claimRef }, delta: [] }`.
  A fresh fabrication instead of re-handing the field the turn actually ran on.

The verdict machinery is already byte-exact and is NOT touched (fold
`computeVerdict`, centrifuge `src/index.ts:58-64`; the fold's `handoffAndDeclared`
selection, `src/index.ts:300-315`). The fix is entirely in the loop driver's
emission.

---

## 1. The inheritance selection (gate-x) — the exact predicate

At claim admission, **before** emitting gate-x, resolve the parent handoff:

```ts
const parentHandoff = this.session.events.findLast(event => event.type === 'fractal/gate-b')
```

At gate-x time the current turn's own `fractal/gate-b` does not exist yet (it is
emitted only in the turn's `finally`, `agent.ts:423-434`), so the last gate-b in
the session log **IS** the parent's handoff:

- **Seeded first turn:** the fork seed's parent handoff (the parent's gate-b sits
  in the child's seed, seq `< seedEndSeq`).
- **Later turn of any session:** the previous turn's handoff.

The selection:

```ts
this.turnGate.declaredField = parentHandoff === undefined
  ? { anchor: this.turnGate.claimRef }          // true fresh start — anchored at the claim's own seq
  : { ...parentHandoff.data.nextAxis.field }    // continuation — the handed field BYTE-EXACT
```

- **Inheritance, never accumulation.** The spread copies `mode` (when present)
  and `anchor` verbatim. No arithmetic, no re-anchoring, no merging of deltas.
- **True fresh start:** `findLast` returns `undefined` (no gate-b anywhere in the
  log) → anchor at the claim's own seq, exactly as today. The §7 fallback chain
  is verified in §3.

---

## 2. The re-hand (gate-b)

The turn's declared axis is stored on the `turnGate` state object at gate-x time
(additive fields), and gate-b hands **exactly** what the turn declared:

```ts
// turnGate declaration gains (additive):
declaredField: { mode?: 'inherited' | 'anchored'; anchor: number }
declaredDelta: number[]
```

- **gate-x** writes `this.turnGate.declaredField` / `this.turnGate.declaredDelta`
  and emits `field: this.turnGate.declaredField, delta: this.turnGate.declaredDelta`.
- **gate-b** emits `nextAxis: { field: this.turnGate.declaredField, delta: this.turnGate.declaredDelta }`.
  Never the claimRef fabrication.
- **Per-turn reset** (`agent.ts:309-311`) resets the two fields to
  `{ anchor: -1 }` / `[]` alongside `claimRef = -1` and `emitted.clear()`, so a
  turn that never admits a claim (early `return false` on empty messages,
  `agent.ts:327-330`) still hands `{ anchor: -1 }` / `[]` — the same value the
  pre-D7 code produced from `claimRef = -1`. No behavior change for that corner.

The chain: turn N declares (inherited or anchored) → gate-b re-hands it → turn
N+1 / the fork child inherits it. The field anchor is therefore **stable across
the whole descent chain** — it only ever changes at a fresh start or at step 6's
mode marking (the human's x-gate confirmation).

---

## 3. The fresh-start anchor fallback — claimRef ≥ 0 is guaranteed (cited)

DESIGN.md §7 line 48: the fresh-start anchor is "the cell's claim event
reference, else the session id, else the goal id. Never empty." **Mechanically the
first rung always holds; the fallback is never exercised.** Proof:

- `claimRef` is captured at `agent.ts:343-344`:
  `if (this.turnGate.claimRef < 0 && decision.messages.length > 0) { this.turnGate.claimRef = this.session.seq - decision.messages.length }`.
- Gate-x only emits inside the same `if (!this.turnGate.emitted.has('x'))` block
  (`agent.ts:342`), AFTER the capture, on the turn's FIRST step. A step with
  `decision.messages.length === 0` returns before the block
  (`agent.ts:327-330` — `if (phase.step === 0 && decision.messages.length === 0)
  { turnEnds = { kind: 'completed' }; return false }`), and a later-step empty
  decision breaks at `agent.ts:324` before reaching gate-x.
- Therefore whenever gate-x emits, `decision.messages.length > 0` held, and
  `claimRef = this.session.seq - decision.messages.length` = the seq of the
  turn's FIRST `user/message` (the `step/start` at `:332` and the message loop at
  `:335-337` precede the capture). Since at least one message was appended after
  `step/start`, `claimRef = stepStartSeq + 1 ≥ 1`, i.e. **`claimRef ≥ 0` always**.
- `this.id` (the `SessionId`, `agent.ts:93`) and the goal id are therefore dead
  fallbacks at mechanical emission — available but never needed. The centrifuge
  types note already records this collapse
  (`session-projection-centrifuge/src/types.ts:21-23`).

**Conclusion:** no fallback code is implemented — the first rung is unconditional
by construction. Cited in the design note, asserted by test (a).

---

## 4. The delta — declared fresh at each x-gate (exact content + §7 citation)

```ts
this.turnGate.declaredDelta = [this.turnGate.claimRef]
```

- **Exact content:** `[claimRef]` — the new surface's birth event reference (the
  turn's claim seq), an **event ref**, which DESIGN.md §7 line 49 explicitly
  lists ("file paths, session ids, goal ids, event refs").
- **Why not `[]`:** today both sides declare `[]`, which makes every equal-field
  descent compute `recast` (same surface) — wrong for a fork, where the child IS
  a new surface. The minimal honest surface is the birth event ref.
- **Consequence (verified):** equal-field descents compute **STASIS** (fields
  equal, surfaces differ): the seeded child's handoff delta is `[parentClaim]`
  and its declared delta is `[childClaim]`, and `childClaim > seedEndSeq >
  parentClaim` so the sets can never be equal across a seed boundary. **`recast`
  becomes the same-surface arm, mechanically rare** — reachable only by a
  hand-crafted log where handoff delta and declared delta collide, never by a
  real descent. Stated honestly, not hidden.

---

## 5. The mode note (rule 5) — settled machine-side absence, unchanged

The step-2/step-4 reading stands: the machine emits `anchor` only. `mode`
(inherited vs anchored) is the **human's x-gate confirmation mark**, wired later
(step 6). The two anchors that record this:

- gate-x emission comment `agent.ts:339-341` — "`mode` (inherited vs anchored) is
  the human's x-gate confirmation (DESIGN.md §7), so only `anchor` is emitted".
- fold `computeVerdict` comment, centrifuge `src/index.ts:53-56` — "`mode` is
  absent at mechanical emission so the comparison reduces to the anchor".

Machine-side byte-exactness therefore = the anchor (plus mode when it appears).
The inherited chain stays mode-less on both sides, so the fold's equality test
`(handoff.field.mode ?? null) === (declared.field.mode ?? null)` keeps reducing to
the anchor comparison and keeps passing. The spread in §1 copies mode **when
present** (byte-exact inheritance of the whole field); mechanically mode is never
present, so nothing is copied but the anchor.

---

## 6. The unblock (the point of D7) — verified

After the patch, a seeded fork child's first gate-x field byte-equals the seed's
parent gate-b field (both `{ anchor: parentClaim }`, mode-less). The fold
`computeVerdict(handoff, declared)` reads fields equal → checks
`setEquals(handoff.delta, declared.delta)` → `[parentClaim]` vs `[childClaim]` →
differ → **STASIS**. The enforcement listener (`session-axis-enforcement/src/index.ts:64`)
sees `card.verdict !== 'MOVING'` and returns — no `fractal/axis-moved`, no
`agent.cancel` — and the child's turn closes `turn/end.reason = { kind: 'completed' }`.

Genuine drift (a child declaring a different anchor) still computes MOVING →
step 4 still refuses. **Fail-closed preserved; verified descents flow.** Proven by
tests (c) and (d).

---

## 7. THE FLIP — step-4 axis-battery scope-update (PROPOSE; Hermes applies, A17e precedent)

The step-4 axis battery's **real-fork-descent** test asserted the pre-inheritance
world. Post-D7 the same scenario computes STASIS, so exactly ONE test flips.

**Flips (file: test: old → new):**

- `packages/session/session-axis-enforcement/tests/axis-enforcement.spec.ts`
  · `describe('a real fork descent (subagent-fork-in-process)')` →
  `it('(a) a MOVING child aborts its return and lands the structure-only surface event')`
  (the REAL-loop arm, lines 186–217):
  - OLD: `expect(forkResult.stopReason).toBe('aborted')` · exactly one
    `fractal/axis-moved` · child `turn/end.reason` = `{ kind: 'aborted', reason:
    { kind: 'hook', reason: 'fractal-axis-drift' } }` · zero
    approval/command/permission events.
  - NEW: `expect(forkResult.stopReason).toBe('completed')` (assert on the child's
    log for robustness: `child.session.events.findLast(e => e.type ===
    'turn/end')?.data.reason` toEqual `{ kind: 'completed' }`) · **ZERO**
    `fractal/axis-moved` · no `turn/end` with `reason.kind === 'aborted'` · the
    fold verdict is `'STASIS'` (via the snapshot). (This is exactly the D7 test
    (c) `the-unblock`, written as `inheritance.spec.ts`; the flipped axis-battery
    test should mirror it.)

**Stay-green list (MUST stay green — no change):**

1. `axis-enforcement.spec.ts` → `it('(a) MOVING refuses the return: surface event + abort')`
   (direct listener + hand-built tampered child) — **the tamper/fail-closed arm**:
   a child declaring a DIFFERENT anchor still → MOVING → `fractal/axis-moved` +
   `cancel({ kind: 'hook', reason: AXIS_DRIFT_REASON })`. Unchanged.
2. `it('(b) STASIS changes nothing: no surface event, no abort')` (hand-built
   STASIS child) — unchanged.
3. `it('a fresh start (null verdict) changes nothing')` — unchanged.
4. `it('the parent (fresh start) is unaffected by its own turn-stopping')` — unchanged.
5. `axis-invariant.spec.ts` (3 tests: structure-only surface event) — unchanged.

Net: 7 of 8 stay green; exactly 1 flips (the real-fork-descent arm). The tamper
arm is the enforcement's fail-closed guarantee and MUST remain green.

---

## 8. Noted interactions (state them; build nothing)

- **Fresh session turn 2+ will declare an INHERITED field while the step-5
  fresh-start hold still fires per turn.** `freshStart` is session-level
  (`agent.ts:108`, `!session.events.some(event => event.type === 'session/end-seed')`)
  — the round-5 record's D12 reviewer remark. So a fresh session's turn 1 anchors
  (`{ anchor: claim1 }`) and holds; turn 2 inherits (`{ anchor: claim1 }`, from
  turn 1's gate-b) and STILL holds (state `held-pending`). That is step 5's
  settled behavior; the hold-vs-inherited refinement belongs to the classifier
  (step 6). **Do not change the hold emission.**
- **The fold's `handoffAndDeclared` (centrifuge `src/index.ts:300-315`) selects
  handoff = last gate-b BEFORE the seed boundary and declared = the session's
  first own gate-x.** Non-seeded sessions compute verdict `null` (no handoff) —
  unchanged by D7. The driver's inheritance selection (§1) is **turn-local**
  (`findLast` over the whole log, no seed boundary) and strictly more general:
  it copies the field for turn 2+ of a fresh session too, even though the fold's
  verdict there is `null`. The fold's seed-boundary verdict is what the
  enforcement reads; the driver's turn-local copy is what keeps the field stable
  across turns. The two are different selections with different jobs — stated
  precisely, not conflated.
- **No new event types, no payload SHAPE changes (only emission VALUES).**
  gate-x `field`/`delta` and gate-b `nextAxis` already exist
  (`session/src/types.ts:408-411, 423-427`); only their VALUES change (anchor
  becomes inherited, delta becomes `[claimRef]`). → no
  `gen-persistence-catalog` run needed (A12 does not apply); no
  `known-event-types.ts` change.

---

## 9. Persistence note

`declaredField`/`declaredDelta` are **in-memory turnGate state, written at gate-x
and re-read at gate-b within the SAME turn's bracket** (gate-b is in the turn's
`finally`, `agent.ts:417-435`, before `turn/end`). Nothing new is persisted: the
durable record is the emitted `fractal/gate-x` and `fractal/gate-b` events
themselves, which the existing projection/persistence stack already folds and
checkpoints. No new persistence requirement, no stateVersion bump (the fold state
shape is unchanged — D7 does not touch `FoldState`).

---

## 10. Deviations from DESIGN.md (each with its forcing reason)

**No substantive DESIGN.md deviation.** D7 is §7 line 48
(`child.axis.field := parent.nextAxis.field`) and the ∞0′ resolution
(lines 70, 73) implemented literally. The items below are honest consequences and
two stale-comment corrections, not deviations:

- **Honest consequence (delta makes `recast` mechanically rare).** §7 line 51
  defines `recast` as "fields equal and surfaces equal". With delta = `[claimRef]`
  at every x-gate, a real descent's handoff delta (`[parentClaim]`) and declared
  delta (`[childClaim]`) can never be equal across a seed boundary (claim seqs
  are strictly ordered), so `recast` is only reachable by hand-crafted logs. This
  is the commission's rule 4 resolution ("`recast` becomes the same-surface arm,
  mechanically rare") — stated honestly, not papered over.
- **Honest consequence (§7 fallback collapses to rung 1).** §7's "else the
  session id, else the goal id" is never reached mechanically because claimRef ≥ 0
  is unconditional (§3). This is a property of the loop driver, already recorded
  in `centrifuge/src/types.ts:21-23`; no fallback is implemented.
- **Stale-comment corrections (flagged, additive-only; Hermes corrects like the
  hold A17c comment fix):**
  1. `agent.ts:338-341` says "`delta` starts empty (the host declares nothing)" —
     now wrong: delta = `[claimRef]` (the fresh surface declaration).
  2. `agent.ts:419-422` says "`nextAxis`/`nextClaimRef` are the fractal layer's
     handoff, **not the loop driver's** — emitted in minimal form" — now wrong:
     `nextAxis` IS the loop driver's re-hand of the turn's declared axis
     (`nextClaimRef` remains `''`; the ∞0′ is still step 6's).

---

## 11. The step-6 boundary (the classifier owns)

D7 owns: the **byte-exact copy** (gate-x inheritance selection) and the
**re-hand** (gate-b), i.e. the mechanical field/delta transport. Nothing else.

Step 6 (classifier) will own, out of scope here:
1. **Mode marking at the human's x-gate** — emitting `mode: 'inherited' |
   'anchored'` (the human's confirmation), which is the only mechanical way the
   field's mode changes; D7 leaves both sides mode-less.
2. **Hold-vs-inherited refinement** — a fresh session's turn 2+ should stop
   holding once the machine can distinguish "first declaration of this cell"
   from "continuation of the same cell" (the §8 first bullet; the step-5
   session-level `freshStart` check is deliberately left untouched).
3. **Correction targeting** — matching a human correction to a specific held ref
   and emitting the `state: 'attested'` closure (step 5's close rule is
   gate-matching only; step 6 adds the per-ref target).

---

## 12. The three prohibitions, by construction

- **(a) Never attests.** The change touches only `agent.ts` emission values. No
  `approval`/`userQuestions`/`commands`/standing-policy reference is added; the
  machine copies the handed axis and re-hands it, it never certifies it. Static
  test.
- **(b) Never acts on MOVING beyond stop-and-surface.** The inheritance machinery
  never reads the verdict, never retries, corrects, or re-declares on MOVING. It
  copies a field and re-hands it, unconditionally. Step 4's enforcement remains
  the single MOVING action. Static test (agent.ts never branches on the verdict).
- **(c) Never stores content.** `declaredField` = `{ anchor: number, mode? }` and
  `declaredDelta` = `number[]` — refs and numbers ONLY. Structure-only test (h).

---

## 13. Files in this directory

- `design-note.md` — this note.
- `patch-specs/agent-loop.patch-spec.md` — the single code target: turnGate
  storage, the inheritance selection, the gate-x field/delta, the gate-b re-hand,
  the per-turn reset, plus the two flagged comment corrections.
- `patch-specs/inheritance-tests.patch-spec.md` — places the reference spec into
  the harness (`packages/session/session-axis-enforcement/tests/inheritance.spec.ts`).
- `inheritance.spec.ts` — the reference vitest battery (a)–(h).
- `test/` — the shell battery: `check-static.sh` (prohibitions a/b, the
  re-hand-verbatim check, no stale fabrication), `test-unit-inheritance.sh`,
  `test-regression.sh`, `README.md`.
