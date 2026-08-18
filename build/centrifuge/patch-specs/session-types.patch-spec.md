# PATCH SPEC — `packages/core/session/src/types.ts`

Additive only. No existing line is modified or deleted. Two hunks: declare the
`FractalCard` schema types (the six elements + the honest limit), then add the
log-only `fractal/card` member to `SessionEventMap`. Anchors copied verbatim
from the checkout at `221c7a1`.

---

## HUNK S1 — declare the card schema types

FILE: /home/deploy/deepseek-harness/packages/core/session/src/types.ts

ANCHOR (verbatim, lines 251-255):
```
  /** Seq of the turn's claim (the first `user/message` of the turn). */
  claimRef: number
}

export interface SessionEventMap {
```

INSERT AFTER the `}` that closes `FractalGateBase` (line 253), BEFORE
`export interface SessionEventMap {` (line 255):
```ts
/**
 * The exact axis-check verdicts (DESIGN.md §7). `recast` is the third exact
 * arm ("fields equal and surfaces equal"); `null` is the mechanical-emission
 * value (no drift computed by the loop driver — the projection computes it).
 */
export type FractalVerdict = 'STASIS' | 'MOVING' | 'recast'

/** Source tally across the gate chain (xyzab-one-flow.md learning aligner). */
export interface FractalSourceRatios {
  /** Gates marked emergent (the current carried the transition). */
  emergent: number
  /** Gates marked mechanical (the agent forced the transition). */
  mechanical: number
}

/** The five corruption codes (kernel line 9; 5qln taxonomy — detection is a proposal). */
export interface FractalCorruption {
  /** L1 steering — an AI/machine-authored question appears as the claim (S). */
  L1: number
  /** L2 ghost-origination — the cycle injects its own evidence/calibration. */
  L2: number
  /** L3 false authority — a structural pass narrated as certification. */
  L3: number
  /** L4 decoration — a full gate chain with no behavioral trial. */
  L4: number
  /** V∅ dead-ending — promotion/return without a recorded ∞0′. */
  V0: number
}

/**
 * The signature card (DESIGN.md §5): six elements, structure only — refs,
 * counts, and a verdict; never reconstructable content (DESIGN.md §5 line 32).
 * `honestLimit` is a fixed doctrine constant (DESIGN.md §7 line 53), not data.
 */
export interface FractalCard {
  /** α thread: ordered durable refs of the α chain (`fractal/gate-y` patternRef seqs). */
  alphaThread: number[]
  /** ∞0′ trajectory: ordered durable refs of the return questions (`fractal/gate-b` nextClaimRef). */
  inf0Trajectory: string[]
  /** Source ratios (emergent:mechanical), derived from the log. */
  sourceRatios: FractalSourceRatios
  /** Corruption count, derived from the log per the five codes. */
  corruption: FractalCorruption
  /** The STASIS/MOVING/recast verdict; null at mechanical emission. */
  verdict: FractalVerdict | null
  /** The held list: refs to held gates; empty at mechanical emission. */
  held: string[]
  /** The honest limit, stated on the card itself (fixed constant). */
  honestLimit: 'Exact-pattern verdict — resonance is human.'
}
```

WHY: `FractalCard` is the whole-value payload of the `fractal/card` event
(HUNK S2) and the wire value of the `fractal/fold` projection key. It lives in
`session/types.ts` because the session event type table is the core vocabulary
every domain package imports (the same reason `TodoItem` lives here at
`types.ts:189-194` and `tool-todo/src/types.ts:11` imports it).

---

## HUNK S2 — add the `fractal/card` member to SessionEventMap

FILE: /home/deploy/deepseek-harness/packages/core/session/src/types.ts

ANCHOR (verbatim, lines 372-377):
```
  'fractal/gate-b': FractalGateBase<'b'> & {
    artifactRef: number
    nextAxis: { field: { mode?: 'inherited' | 'anchored'; anchor: number }; delta: number[] }
    nextClaimRef: string
  }
}
```

INSERT BEFORE the closing `}` of `SessionEventMap` (i.e. after the
`'fractal/gate-b'` member, line 376):
```ts
  /**
   * The signature card checkpoint (DESIGN.md §5): the loop driver's mechanical
   * whole-value card, emitted before `turn/end` inside the turn bracket.
   * Log-only — no `SurfaceOp`, never model history (exactly like the gates).
   * `verdict` is `null` here: the loop driver computes no drift (the projection
   * does — DESIGN.md §5 "a reading of the log, never a second authority").
   */
  'fractal/card': FractalCard & {
    state: 'mechanical'
    source: 'mechanical'
    /** Seq of the enclosing `turn/start` — pins the card inside the bracket. */
    turnRef: number
  }
```

WHY: the card checkpoint must be a durable log event so the card is readable
from the log itself (DESIGN.md §3 — the trace of a run IS the gate chain). It is
log-only (no `SurfaceOp`), so `append` needs no surface metadata, exactly like
`turn/start`/`step/start`/`fractal/gate-*`.

NOTE: `FractalCard` is declared in HUNK S1 of this same file; no new imports are
required in `types.ts`.
