# PATCH SPEC — `packages/core/session/src/types.ts`

Additive only. No existing line is modified or deleted. One hunk: add the
log-only `fractal/axis-moved` member to `SessionEventMap`. Anchors copied
verbatim from the checkout at `7a7c424`.

---

## HUNK A1 — add the `fractal/axis-moved` member to SessionEventMap

FILE: /home/deploy/deepseek-harness/packages/core/session/src/types.ts

ANCHOR (verbatim, lines 435-441):
```
  'fractal/card': FractalCard & {
    state: 'mechanical'
    source: 'mechanical'
    /** Seq of the enclosing `turn/start` — pins the card inside the bracket. */
    turnRef: number
  }
}
```

INSERT AFTER the `  }` that closes the `'fractal/card'` member (line 440),
BEFORE the closing `}` of `SessionEventMap` (line 441):
```ts
  /**
   * The axis-check surface event (DESIGN.md §5 "surfaces the drift", §7
   * "stop-and-surface", build step 4). Emitted by the enforcement listener —
   * the single sanctioned reader of the fold verdict — when a child's return
   * is refused for a MOVING verdict. Log-only, no `SurfaceOp`, never model
   * history (exactly like the gates and the card). Structure-only: `turnRef`
   * is a seq (a ref), `verdict` is a fixed literal, the envelope is
   * mechanical. The drift's exact field anchors live in the log itself
   * (the parent's `fractal/gate-b.nextAxis.field` and the child's
   * `fractal/gate-x.field`); this event marks the moment and the verdict.
   */
  'fractal/axis-moved': {
    state: 'mechanical'
    source: 'mechanical'
    /** Seq of the child's enclosing `turn/start` — pins the drift inside the child's bracket. */
    turnRef: number
    /** The verdict that fired — always 'MOVING' (this event exists only on drift). */
    verdict: 'MOVING'
  }
```

WHY: the enforcement's stop-and-surface action must be a durable log event so
the drift is "logged, un-papered, waiting" (DESIGN.md §5). It is log-only (no
`SurfaceOp`), so `append` needs no surface metadata, exactly like `turn/start`,
`step/start`, `fractal/gate-*`, and `fractal/card`. The payload is the minimal
structure-only drift marker; the field anchors themselves remain durable in the
gate-x/gate-b events already in the log (prohibition (c): never store content).

NOTE: the `fractal/axis-moved` literal is added to
`KNOWN_SESSION_EVENT_TYPES` by `known-event-types.patch-spec.md`. The
enforcement listener that appends it is the new package in
`axis-enforcement-package.patch-spec.md`.
