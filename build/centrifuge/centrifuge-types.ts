/**
 * Pure types of the centrifuge projection domain: the ONE home of the
 * `fractal/fold` and `fractal/assembly` projection-key declarations plus the
 * axis-token and lineage payload vocabulary, free of this package's host-side
 * value imports (cordis events, zod). Mirrors `dsh-tool-todo/src/types.ts` and
 * `dsh-goal/src/types.ts`: the package root re-exports this outlet
 * (`export type * from './types.ts'`) so aggregate programs consuming the
 * declarations still receive the `SessionProjectionMap` merge.
 *
 * @module @deepseek-ai/dsh-session-projection-centrifuge/types
 */

import type { FractalCard } from '@deepseek-ai/dsh-session'

export type { FractalCard } from '@deepseek-ai/dsh-session'

/**
 * The axis field (DESIGN.md §7): the invariant of the openness. `mode` is the
 * human's x-gate confirmation and is absent at mechanical emission; `anchor` is
 * the durable reference at the field's birth. The loop driver always emits
 * `fractal/gate-x` with the claim's event seq as `anchor`, so the §7 fallback
 * chain (claim event ref → session id → goal id) collapses to its first rung
 * in the mechanical fold — see design-note.md "Deviations".
 */
export interface FractalField {
  mode?: 'inherited' | 'anchored'
  anchor: number
}

/**
 * The axis token (DESIGN.md §7): the invariant `field` plus the declared
 * per-surface references `delta` (ordered, de-duplicated, possibly empty).
 * `delta` never enters the MOVING test; it distinguishes `recast` from
 * `STASIS` once fields are equal.
 */
export interface FractalAxis {
  field: FractalField
  delta: number[]
}

/**
 * The descent lineage (DESIGN.md §5 "lineage-linked"): the ordered chain of
 * claim-event refs from the root cell to this cell, one per seed level. The
 * `fractal/assembly` unit reconstructs it from the log's `session/end-seed`
 * boundaries and the `fractal/gate-x` claims. `depth === lineage.length`.
 */
export interface FractalLineage {
  /** Ordered claim refs, root-first, self last. */
  lineage: number[]
  /** Number of cells in the descent chain. */
  depth: number
}

declare module '@deepseek-ai/dsh-session-projection/types' {
  interface SessionProjectionMap {
    /**
     * The per-session signature card (DESIGN.md §5), folded from the session's
     * gate chain — a reading of the log, never a second authority.
     */
    'fractal/fold': FractalCard
    /** The descent lineage chain reconstructed from seed boundaries and claims. */
    'fractal/assembly': FractalLineage
  }
}
