# PATCH SPEC — `packages/core/agent-loop/src/agent.ts`

The classifier, the correction closure, the hold-vs-inherited refinement, and the
mode marking — all in the loop driver's claim-admission site (the gate-x block).
Anchors copied verbatim from the checkout at `e86602a`.

Commission-required MODIFICATIONS and the one forced DELETION (the `freshStart`
dead field) are flagged, each with its verbatim BEFORE. No existing code is
reordered.

---

## HUNK A1 — the classifier + mode marking (ADDITIVE)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 379-383):
```
            // The declared delta (DESIGN.md §7 line 49): the new surface's birth
            // event reference — this turn's claimRef, an event ref. Declared
            // fresh at each x-gate; it never enters the equality test.
            this.turnGate.declaredDelta = [this.turnGate.claimRef]
            this.turnGate.emitted.add('x')
```

INSERT AFTER `            this.turnGate.declaredDelta = [this.turnGate.claimRef]`
(line 382), BEFORE `            this.turnGate.emitted.add('x')` (line 383):
```ts
            // CLASSIFIER (DESIGN.md §6 line 42): propose the class, never gate.
            // Signals: the claim's source, the open holds, and the
            // anchored/inherited declaration (the SAME predicate as the D7
            // inheritance selection). Only human claims are classified.
            const anchored = parentHandoff === undefined
            const claim = decision.messages[0]
            let correctingRef: string | undefined
            if (claim?.source.kind === 'user') correctingRef = claim.source.correctingRef
            const correctionTarget = correctingRef !== undefined && correctingRef !== ''
              && this.deriveOpenHeldRefs().includes(correctingRef)
              ? correctingRef
              : undefined
            // MODE MARKING (D7 boundary item 1; DESIGN.md §7): the human's word
            // confirms the held declaration — record its mode on the field. The
            // confirmed declaration is a fresh (anchored) declaration (rule 5),
            // so the mode is 'anchored'. The marked field rides the re-hand and
            // the next descent byte-exact (inheritance, never accumulation).
            if (correctionTarget !== undefined) {
              this.turnGate.declaredField = { ...this.turnGate.declaredField, mode: 'anchored' }
            }
            // The gate-x state/source: the correction closure (attested,
            // emergent) vs the hold refinement (anchored → held-pending,
            // inherited → mechanical).
            let gateState: 'attested' | 'held-pending' | 'mechanical' = 'mechanical'
            if (correctionTarget !== undefined) gateState = 'attested'
            else if (anchored) gateState = 'held-pending'
            const gateSource: 'emergent' | 'mechanical' = correctionTarget !== undefined ? 'emergent' : 'mechanical'
            if (claim?.source.kind === 'user') {
              let classification: 'question' | 'correction' | 'continuation' = 'continuation'
              if (correctionTarget !== undefined) classification = 'correction'
              else if (anchored) classification = 'question'
              this.session.append('fractal/classify', {
                state: 'mechanical',
                source: 'mechanical',
                turnRef: this.turnGate.turnRef,
                claimRef: this.turnGate.claimRef,
                class: classification,
                ...(correctionTarget !== undefined ? { targetRef: correctionTarget } : {}),
              })
            }
```

WHY: the classifier computes the class (correction/question/continuation) from
the claim's source, the open holds (`deriveOpenHeldRefs`), and the anchored
predicate — a logged proposal that never branches control flow. The mode marking
writes `mode: 'anchored'` to `declaredField` so the re-hand (gate-b) carries it.
`gateState`/`gateSource` feed the gate-x append (HUNK A2) with no nested
ternaries.

---

## HUNK A2 — the gate-x emission (MODIFY, commission-required)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 384-392):
```
            this.session.append('fractal/gate-x', {
              gate: 'x',
              state: this.freshStart ? 'held-pending' : 'mechanical',
              source: 'mechanical',
              turnRef: this.turnGate.turnRef,
              claimRef: this.turnGate.claimRef,
              field: this.turnGate.declaredField,
              delta: this.turnGate.declaredDelta,
            })
```

REPLACE with:
```ts
            this.session.append('fractal/gate-x', {
              gate: 'x',
              state: gateState,
              source: gateSource,
              turnRef: this.turnGate.turnRef,
              claimRef: this.turnGate.claimRef,
              field: this.turnGate.declaredField,
              delta: this.turnGate.declaredDelta,
              ...(correctionTarget !== undefined ? { targetRef: correctionTarget } : {}),
            })
```

WHY: the hold predicate becomes the anchored declaration (rule 5); the correction
closure emits `state: 'attested'`, `source: 'emergent'`, and the per-ref target.
`field` already carries the confirmed mode (HUNK A1 wrote it to `declaredField`).

---

## HUNK A3 — remove the dead `freshStart` field (DELETION, forced by rule 5)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 91-93):
```
  } = { turnRef: -1, claimRef: -1, emitted: new Set(), declaredField: { anchor: -1 }, declaredDelta: [] }
  /** Fresh start (no `session/end-seed` in the log) → the machine declares-and-holds at gate-x. */
  private readonly freshStart: boolean
```

REPLACE with (removes the doc comment + field):
```
  } = { turnRef: -1, claimRef: -1, emitted: new Set(), declaredField: { anchor: -1 }, declaredDelta: [] }
```

ANCHOR (verbatim, lines 108-112):
```
    // A fresh session has no `session/end-seed`: the seed boundary is appended
    // only when a seed is supplied (session/src/index.ts:545-546). A fork child's
    // log is the parent's events plus one end-seed, so it is a SEEDED continuation
    // (no fresh-start hold there — inheritance verification is step 4's enforcement).
    this.freshStart = !session.events.some(event => event.type === 'session/end-seed')
```

REPLACE with (removes the assignment; corrects the stale parenthetical):
```
    // A fresh session has no `session/end-seed`: the seed boundary is appended
    // only when a seed is supplied (session/src/index.ts:545-546). A fork child's
    // log is the parent's events plus one end-seed, so it is a SEEDED continuation
    // (no fresh-start hold there — the gate-x hold keys on the anchored
    // declaration, `parentHandoff === undefined`).
```

WHY: rule 5 replaces the session-level `freshStart` predicate with the turn-local
`anchored` predicate; `freshStart` is then unread (its only use was the old
`state:` line, replaced by HUNK A2). This is the single deletion the commission
forces, flagged with its verbatim BEFORE.

---

## HUNK A4 — `deriveOpenHeldRefs` close becomes per-ref (MODIFY, commission-required consistency)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 284-289):
```
        case 'fractal/gate-x':
          if (event.data.state === 'held-pending') {
            refs.push(String(event.data.claimRef))
          } else if (event.data.state === 'attested' && claimIsHuman) {
            for (const ref of refs) closed.add(ref)
          }
          break
```

REPLACE with:
```ts
        case 'fractal/gate-x':
          if (event.data.state === 'held-pending') {
            refs.push(String(event.data.claimRef))
          } else if (event.data.state === 'attested' && claimIsHuman) {
            if (event.data.targetRef === undefined) {
              for (const ref of refs) closed.add(ref)
            } else {
              closed.add(event.data.targetRef)
            }
          }
          break
```

WHY: the mechanical card's `held` and the held-surface derive from
`deriveOpenHeldRefs` (`agent.ts:356,497`) and MUST agree with the fold's ledger
(hold note §4 "the card and the surface agree"). The fold's close becomes
per-ref (centrifuge-index.patch-spec.md), so the loop driver's mechanical
derivation must close per-ref in lockstep: a targeted closure removes exactly
`targetRef`; a target-less attested gate keeps the step-5 gate-matching close.
