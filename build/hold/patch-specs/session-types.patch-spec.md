# PATCH SPEC — `packages/core/session/src/types.ts`

Additive only. One hunk: add the log-only `fractal/held-surface` member to
`SessionEventMap`. Anchor copied verbatim from the checkout at `50b1879`.

---

## HUNK S1 — add the `fractal/held-surface` member to SessionEventMap

FILE: /home/deploy/deepseek-harness/packages/core/session/src/types.ts

ANCHOR (verbatim, lines 457-460):
```
    /** The verdict that fired — always 'MOVING' (this event exists only on drift). */
    verdict: 'MOVING'
  }
}
```

INSERT AFTER the `  }` that closes the `'fractal/axis-moved'` member (line 459),
BEFORE the closing `}` of `SessionEventMap` (line 460):
```ts
  /**
   * The hold-doctrine surface event (DESIGN.md §6 "the held list surfaces at
   * the next human turn, before the new work", build step 5). Emitted by the
   * loop driver at the claim-admission site, INSIDE the new turn's bracket and
   * BEFORE the new `fractal/gate-x`, when the turn's claim is human-authored
   * and open holds exist. Log-only, no `SurfaceOp`, never model history
   * (exactly like the gates and the card). Structure-only: `turnRef` is a seq,
   * `held` is refs (String(claimRef)), `count` is a count — never
   * reconstructable content. It gates NOTHING (a ledger state, never a
   * permission): the turn completes normally regardless.
   */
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
```

WHY: the hold doctrine requires the held list to surface at the next human turn
before the new work (DESIGN.md §6 line 40). The event is log-only (no
`SurfaceOp`), so `append` needs no surface metadata, exactly like `turn/start`,
`fractal/gate-*`, `fractal/card`, and `fractal/axis-moved`. The payload is the
minimal structure-only surface marker (refs + count); the per-entry
class/coverable lives in the fold's projection snapshot, never re-derived by the
loop driver (step-3 D2, "never a second authority").

NOTE: the `fractal/held-surface` literal is added to
`KNOWN_SESSION_EVENT_TYPES` by `known-event-types.patch-spec.md`. The loop driver
that appends it is changed by `agent-loop.patch-spec.md`.
