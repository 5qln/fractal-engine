# PATCH SPEC — `packages/core/agent-loop/src/agent.ts`

The hold doctrine's loop-driver side: the `freshStart` field, the gate-x state
change (`mechanical` → `held-pending` on a fresh start), the `fractal/held-surface`
emission before gate-x, the `deriveOpenHeldRefs` helper, and the card's `held`
derivation. Anchors copied verbatim from the checkout at `50b1879`.

The gate-x `state` change and the card `held` change are commission-required
MODIFICATIONS (single lines); everything else is additive. No existing code is
reordered or deleted.

---

## HUNK A1 — declare the `freshStart` field

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 83-87):
```
  private readonly turnGate: {
    turnRef: number
    claimRef: number
    emitted: Set<'x' | 'y' | 'z' | 'a' | 'b'>
  } = { turnRef: -1, claimRef: -1, emitted: new Set() }
```

INSERT AFTER the `} = { turnRef: -1, claimRef: -1, emitted: new Set() }` line
(line 87):
```ts
  /** Fresh start (no `session/end-seed` in the log) → the machine declares-and-holds at gate-x. */
  private readonly freshStart: boolean
```

WHY: the fresh-vs-seeded fact is session-level and constant for the session's
life, so it is a readonly field assigned once in the constructor (A2).

---

## HUNK A2 — assign `freshStart` in the constructor

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 101-102):
```
    const lastTurn = session.events.findLast(event => event.type === 'turn/start')?.data.turn ?? 0
    this.phase = { kind: 'idle', lastTurn }
```

INSERT AFTER the `lastTurn` line (line 101), BEFORE `this.phase = …` (line 102):
```ts
    // A fresh session has no `session/end-seed`: the seed boundary is appended
    // only when a seed is supplied (session/src/index.ts:545-546,
    // `if (seed !== undefined && this.log.at(-1)?.type !== 'session/end-seed')
    // this.append('session/end-seed', {})`). A fork child's log is the parent's
    // events plus one end-seed, so it is a SEEDED continuation (no fresh-start
    // hold there — inheritance verification is step 4's enforcement).
    this.freshStart = !session.events.some(event => event.type === 'session/end-seed')
```

WHY: cites the exact mechanical check the commission names ("the session log has
no `session/end-seed`") against `session.events` (the `Session.events` getter at
`session/src/index.ts:559-562`).

---

## HUNK A3 — emit `fractal/held-surface` before the new gate-x

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 303-306):
```
            if (this.turnGate.claimRef < 0 && decision.messages.length > 0) {
              this.turnGate.claimRef = this.session.seq - decision.messages.length
            }
            this.turnGate.emitted.add('x')
```

INSERT AFTER the `            }` closing the claimRef capture (line 305),
BEFORE `            this.turnGate.emitted.add('x')` (line 306):
```ts
            // Hold doctrine (DESIGN.md §6): surface the open holds INSIDE this
            // turn's bracket, BEFORE the new gate-x (before the new work), when
            // the claim is human-authored. Log-only, gates nothing.
            if (decision.messages[0]?.source.kind === 'user') {
              const openHolds = this.deriveOpenHeldRefs()
              if (openHolds.length > 0) {
                this.session.append('fractal/held-surface', {
                  state: 'mechanical',
                  source: 'mechanical',
                  turnRef: this.turnGate.turnRef,
                  held: openHolds,
                  count: openHolds.length,
                })
              }
            }
```

WHY: there is NO `agent/turn-starting` seam (`packages/core/agent/src/runtime-types.ts`
seam list has no turn-starting), so the surface rides the claim-admission site
exactly like the gates. It is emitted before `emitted.add('x')` and before the
gate-x `append` (A4), so its seq is below the new gate-x's seq — proven by test
(e)'s seq-order assertion. The `emitted.has('x')` guard (outer block) bounds it to
once per turn.

---

## HUNK A4 — gate-x `state` change (MODIFY, commission-required)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 307-310):
```
            this.session.append('fractal/gate-x', {
              gate: 'x',
              state: 'mechanical',
```

MODIFY line 309 — replace the literal with the fresh-start conditional:
```ts
              state: this.freshStart ? 'held-pending' : 'mechanical',
```

WHY: the machine's first non-mechanical `state` emission (DESIGN.md §6). At a
fresh start the machine declares the axis at gate-x and HOLDS (proposes
`held-pending`; only the human closes it); a seeded continuation inherits the
axis and stays `mechanical`.

---

## HUNK A5 — the `deriveOpenHeldRefs` helper (additive method)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 251-255):
```
    return decision.kind === 'reject' ? decision : { ...decision, assembly }
  }

  /** Open one turn before claiming its first proposed step. */
  private async turn(): Promise<boolean> {
```

INSERT AFTER `  }` (line 252), BEFORE `  /** Open one turn before claiming its
first proposed step. */` (line 254):
```ts

  /** Derive the mechanically open held refs: held-pending gate-x refs minus any
   *  closed by a later attested gate-x in a human-claim turn. Refs only. */
  private deriveOpenHeldRefs(): string[] {
    const refs: string[] = []
    const closed = new Set<string>()
    let claimIsHuman = false
    let claimSeen = false
    for (const event of this.session.events) {
      switch (event.type) {
        case 'turn/start':
          claimIsHuman = false
          claimSeen = false
          break
        case 'user/message':
          if (!claimSeen) {
            claimIsHuman = event.data.source.kind === 'user'
            claimSeen = true
          }
          break
        case 'fractal/gate-x':
          if (event.data.state === 'held-pending') {
            refs.push(String(event.data.claimRef))
          } else if (event.data.state === 'attested' && claimIsHuman) {
            for (const ref of refs) closed.add(ref)
          }
          break
        default:
          break
      }
    }
    return refs.filter(ref => !closed.has(ref))
  }
```

WHY: the same inline "derive from `this.session.events`" pattern the α thread and
∞0′ trajectory already use in the card block. "minus closed" is mechanical: a
held-pending gate-x is closed by a LATER attested gate-x in a human-claim turn.
In live step 5 nothing emits `'attested'` (the machine emits only `'mechanical'`/
`'held-pending'`), so "minus closed" is vacuous and the refs equal the fold's open
ledger refs.

---

## HUNK A6 — card `held` derivation (MODIFY, commission-required)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 418-421):
```
            corruption: { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 },
            verdict: null,
            held: [],
            honestLimit: 'Exact-pattern verdict — resonance is human.',
```

MODIFY line 420 — replace the hardcoded `[]` with the mechanical derivation:
```ts
            held: this.deriveOpenHeldRefs(),
```

WHY: the card event's sixth element carries the mechanically derived OPEN holds
(refs only), instead of the step-3 hardcode. The card's `held` stays `string[]`
(the wire schema is unchanged); the rich ledger (class + coverable) lives only in
the fold state.

NOTE (types not imported here): `fractal/held-surface` is declared in
`session-types.patch-spec.md` HUNK S1; the `append` call is literal-keyed and
type-checks with no new imports in `agent.ts`. `this.deriveOpenHeldRefs()` reads
`this.session.events` (typed `readonly SessionEvent[]` via the getter at
`session/src/index.ts:559-562`), so no `SessionEvent` import is added.
