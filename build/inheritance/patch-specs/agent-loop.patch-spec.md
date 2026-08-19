# PATCH SPEC — `packages/core/agent-loop/src/agent.ts`

The ∞0′ inheritance (D7): the gate-x inheritance selection, the turnGate
`declaredField`/`declaredDelta` storage, the per-turn reset, the gate-x field/delta
emission change, and the gate-b re-hand. Anchors copied verbatim from the
checkout at `44f6660`.

The `field`/`delta`/`nextAxis` line changes are commission-required single-line
VALUE replacements (the commission names them "REPLACED"); everything else is
additive. No existing code is reordered or deleted. No fold, type, or
known-event-types changes — this is the ONLY code target.

---

## HUNK D1 — the turnGate storage fields + initializer (ADDITIVE + one-line MODIFY)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 83-87):
```
  private readonly turnGate: {
    turnRef: number
    claimRef: number
    emitted: Set<'x' | 'y' | 'z' | 'a' | 'b'>
  } = { turnRef: -1, claimRef: -1, emitted: new Set() }
```

INSERT AFTER the `    emitted: Set<'x' | 'y' | 'z' | 'a' | 'b'>` line (line 86),
BEFORE the `  } = { turnRef: -1, claimRef: -1, emitted: new Set() }` line (line 87):
```ts
    /** The axis field this turn DECLARED at its gate-x — re-handed byte-exact at gate-b. */
    declaredField: { mode?: 'inherited' | 'anchored'; anchor: number }
    /** The surface delta this turn DECLARED at its gate-x — re-handed at gate-b. */
    declaredDelta: number[]
```

MODIFY the initializer line (line 87) — append the two new keys:
```
  } = { turnRef: -1, claimRef: -1, emitted: new Set() }
```
→
```
  } = { turnRef: -1, claimRef: -1, emitted: new Set(), declaredField: { anchor: -1 }, declaredDelta: [] }
```

WHY: the declared axis is turn-local state; gate-b must re-hand what gate-x
declared, so both live on `turnGate`. The inline `{ mode?; anchor }` literal type
avoids a new dependency edge from `agent-loop` onto the centrifuge types package
(the shape is declared inline, matching `session/src/types.ts:409`).

---

## HUNK D2 — per-turn reset of the declared axis (ADDITIVE)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 309-311):
```
    this.turnGate.turnRef = this.session.events.at(-1)?.seq ?? -1
    this.turnGate.claimRef = -1
    this.turnGate.emitted.clear()
```

INSERT AFTER the `    this.turnGate.emitted.clear()` line (line 311):
```ts
    this.turnGate.declaredField = { anchor: -1 }
    this.turnGate.declaredDelta = []
```

WHY: the declared axis is per-turn, so it resets with `claimRef`/`emitted`. A
turn that never admits a claim (early `return false` on an empty first step,
`agent.ts:327-330`) still reaches gate-b in the `finally` and hands
`{ anchor: -1 }` / `[]` — the exact value the pre-D7 code produced from
`claimRef = -1` (no behavior change for that corner).

---

## HUNK D3 — the inheritance selection + declared-axis store (ADDITIVE)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 359-361):
```
              }
            }
            this.turnGate.emitted.add('x')
```

INSERT AFTER the `            }` closing the held-surface block (line 360), BEFORE
`            this.turnGate.emitted.add('x')` (line 361):
```ts
            // ∞0′ INHERITANCE (DESIGN.md §7 line 48 + the ∞0′ resolution): at
            // gate-x the current turn's gate-b does not exist yet (it emits only
            // in the turn's `finally`), so the last `fractal/gate-b` in the log
            // IS the parent's handoff — the fork seed's parent handoff for a
            // seeded first turn, the previous turn's handoff for a later turn.
            // A continuation copies the handed field BYTE-EXACT (inheritance,
            // never accumulation); a true fresh start anchors at the claim's own
            // seq (the §7 fallback's first rung — always ≥ 0, see design note §3).
            const parentHandoff = this.session.events.findLast(event => event.type === 'fractal/gate-b')
            this.turnGate.declaredField = parentHandoff === undefined
              ? { anchor: this.turnGate.claimRef }
              : { ...parentHandoff.data.nextAxis.field }
            // The declared delta (DESIGN.md §7 line 49): the new surface's birth
            // event reference — this turn's claimRef, an event ref. Declared
            // fresh at each x-gate; it never enters the equality test.
            this.turnGate.declaredDelta = [this.turnGate.claimRef]
```

WHY: the inheritance selection is the whole point of D7. It is placed AFTER the
held-surface block (which reads `deriveOpenHeldRefs()` over the same log) and
BEFORE `emitted.add('x')`, so it does not disturb the hold emission ordering and
the values are stored before the gate-x append (D4) reads them.

---

## HUNK D4 — gate-x field/delta emission (MODIFY, commission-required)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 367-369):
```
              claimRef: this.turnGate.claimRef,
              field: { anchor: this.turnGate.claimRef },
              delta: [],
```

MODIFY lines 368-369 — replace the two literals with the declared axis:
```
              field: { anchor: this.turnGate.claimRef },
              delta: [],
```
→
```
              field: this.turnGate.declaredField,
              delta: this.turnGate.declaredDelta,
```

WHY: gate-x now emits the declared field (inherited or anchored) and the declared
delta (`[claimRef]`) instead of the claimRef fabrication and the empty delta.

---

## HUNK D5 — gate-b re-hand (MODIFY, commission-required)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, line 432):
```
            nextAxis: { field: { anchor: this.turnGate.claimRef }, delta: [] },
```

MODIFY line 432 — replace the fabrication with the re-hand:
```
            nextAxis: { field: { anchor: this.turnGate.claimRef }, delta: [] },
```
→
```
            nextAxis: { field: this.turnGate.declaredField, delta: this.turnGate.declaredDelta },
```

WHY: gate-b hands EXACTLY what the turn declared at its gate-x — the re-hand,
never a fresh claimRef fabrication. `nextClaimRef: ''` (line 433) is left alone
(the ∞0′ is step 6's).

---

## NOTE — two stale comments (flag only; Hermes corrects like the hold A17c fix)

Both comments become wrong under D7 and should be corrected (comment-only, no
code semantics):

1. `agent.ts:338-341` — "…so only `anchor` is emitted; `delta` starts empty (the
   host declares nothing)." The `delta` clause is now wrong: delta = `[claimRef]`
   (the fresh surface declaration). Suggested correction: "…so only `anchor` is
   emitted; `delta` declares the new surface's birth event ref (`[claimRef]`)."

2. `agent.ts:419-422` — "`nextAxis`/`nextClaimRef` are the fractal layer's
   handoff, **not the loop driver's** — emitted in minimal form." The
   `nextAxis` clause is now wrong: `nextAxis` IS the loop driver's re-hand of the
   turn's declared axis. Suggested correction: "`nextAxis` re-hands the turn's
   declared axis (D7 ∞0′ inheritance); `nextClaimRef` (the ∞0′) has no
   mechanical source and stays `''`."
