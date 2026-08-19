# PATCH SPEC — `packages/core/session/src/types.ts`

Additive only. Two hunks: (1) add the optional `targetRef` field to the
`fractal/gate-x` payload; (2) add the log-only `fractal/classify` member to
`SessionEventMap`. Anchors copied verbatim from the checkout at `e86602a`.

---

## HUNK S1 — gate-x `targetRef?` (additive field)

FILE: /home/deploy/deepseek-harness/packages/core/session/src/types.ts

ANCHOR (verbatim, lines 408-411):
```
  'fractal/gate-x': FractalGateBase<'x'> & {
    field: { mode?: 'inherited' | 'anchored'; anchor: number }
    delta: number[]
  }
```

REPLACE with:
```ts
  'fractal/gate-x': FractalGateBase<'x'> & {
    field: { mode?: 'inherited' | 'anchored'; anchor: number }
    delta: number[]
    /**
     * The held ref the human's word attests (String(claimRef) of the held
     * gate-x). Present ONLY on the correction closure (`state: 'attested'`,
     * `source: 'emergent'`) — the per-ref close target. Absent at mechanical
     * and held-pending emission.
     */
    targetRef?: string
  }
```

WHY: the fold's per-ref close rule must know WHICH open `HeldEntry.ref` to
remove. The closure gate-x carries the target as a ref (String of a seq);
structure-only, never content.

---

## HUNK S2 — add the `fractal/classify` member to SessionEventMap

FILE: /home/deploy/deepseek-harness/packages/core/session/src/types.ts

ANCHOR (verbatim, lines 471-481 — the end of the `fractal/held-surface` member):
```
  'fractal/held-surface': {
    state: 'mechanical'
    source: 'mechanical'
    /** Seq of the enclosing `turn/start` — pins the surface inside the new turn's bracket. */
    turnRef: number
    /** The open held refs (String(claimRef) of held-pending gates), refs only. */
    held: string[]
    /** Number of open holds — always `held.length`. */
    count: number
  }
}
```

INSERT AFTER the `  }` that closes the `'fractal/held-surface'` member (line
480), BEFORE the closing `}` of `SessionEventMap` (line 481):
```ts
  /**
   * The classifier proposal (DESIGN.md §6 line 42 "proposed by a classifier,
   * never gating", build step 6). Emitted by the loop driver at the
   * claim-admission site, inside the turn bracket, before the new
   * `fractal/gate-x`, for every HUMAN claim (the turn's first `user/message`
   * with `source.kind === 'user'`). A PROPOSAL only: it never branches the
   * loop driver's control flow, never blocks, redirects, or reorders the
   * turn. Log-only, no `SurfaceOp`, never model history (exactly like the
   * gates and the card). Structure-only: `turnRef`/`claimRef` are seqs,
   * `class` is a fixed literal, `targetRef` is a ref (String(claimRef)) —
   * never reconstructable content.
   */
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

WHY: the classification is a LOGGED PROPOSAL (commission rule 1), so it is a
first-class durable log record. Log-only (no `SurfaceOp`), exactly like
`turn/start`, `fractal/gate-*`, `fractal/card`, `fractal/axis-moved`, and
`fractal/held-surface`.

NOTE: the `fractal/classify` literal is added to `KNOWN_SESSION_EVENT_TYPES` by
`known-event-types.patch-spec.md` (A12 — run `pnpm run gen-persistence-catalog`
and adopt its output as canonical). The loop driver that appends it is changed
by `agent-loop.patch-spec.md`.
