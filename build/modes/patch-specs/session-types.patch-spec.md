# PATCH SPEC — `packages/core/session/src/types.ts`

Additive only. No existing line is modified or deleted. Three hunks: (S1) the
`RunMode` type, (S2) the `FractalCardMinimal` interface, (S3) the three new
`SessionEventMap` members (`fractal/run-mode`, `fractal/card-minimal`,
`fractal/boot-refusal`).

---

## HUNK S1 — `RunMode` type (after `FractalVerdict`)

FILE: /home/deploy/deepseek-harness/packages/core/session/src/types.ts

ANCHOR (verbatim, line 260):
```
export type FractalVerdict = 'STASIS' | 'MOVING' | 'recast'
```

INSERT AFTER line 260:
```ts
/**
 * The four run modes (DESIGN.md §8). Distinct from {@link FractalField.mode}
 * (the FIELD's `inherited | anchored` confirmation): `runMode` is the run-level
 * presentation/attestation mode, declared once per run by a `fractal/run-mode`
 * event (last-wins; absent/invalid → 'standard').
 */
export type RunMode = 'standard' | 'code' | 'minimal' | 'creator'
```

WHY: one home for the literal union so the loop driver and the boot reader both
import it from `@deepseek-ai/dsh-session` (no duplication, no drift).

---

## HUNK S2 — `FractalCardMinimal` interface (after `FractalCard`)

FILE: /home/deploy/deepseek-harness/packages/core/session/src/types.ts

ANCHOR (verbatim, lines 303-304):
```
  /** The honest limit, stated on the card itself (fixed constant). */
  honestLimit: 'Exact-pattern verdict — resonance is human.'
}
```

INSERT AFTER line 304:
```ts

/**
 * The Minimal-mode collapsed card (DESIGN.md §8 line 59): verdict + corruption +
 * held count + resonance, flagged as proposal. The full card's six elements are
 * ABSENT here by construction — the shape is a distinct event type, never a
 * widened {@link FractalCard}. Structure only: refs, counts, literals.
 */
export interface FractalCardMinimal {
  /** The exact verdict; null at mechanical emission (the loop driver computes no drift). */
  verdict: FractalVerdict | null
  /** The five corruption codes (all zero at mechanical emission, as on the full card). */
  corruption: FractalCorruption
  /** The held COUNT (a number), not the held list (structure-only). */
  heldCount: number
  /** Resonance = the source ratios (emergent:mechanical) — the only mechanical candidate. */
  resonance: FractalSourceRatios
  /** The proposal flag — the collapse is flagged as proposal (mechanical marking, not disposition). */
  proposal: true
}
```

WHY: the Minimal card is a second shape; the full `FractalCard` is fixed (the
existing invariant refuses a relaxed key set), so the collapsed shape is its own
interface consumed by the `fractal/card-minimal` event.

---

## HUNK S3 — three new `SessionEventMap` members (after `fractal/classify`)

FILE: /home/deploy/deepseek-harness/packages/core/session/src/types.ts

ANCHOR (verbatim, lines 508-511):
```
    class: 'question' | 'correction' | 'continuation'
    /** The correction's target ref (String(claimRef)); present ONLY when class === 'correction'. */
    targetRef?: string
  }
```

INSERT AFTER line 511 (before the `SessionEventMap` closing brace at line 512):
```ts
  /**
   * The run-mode declaration (DESIGN.md §8, build step 7): declared once per
   * run by the run's authoring surface BEFORE the first turn, never by the loop
   * driver, never derived from content. Log-only, no `SurfaceOp`, never model
   * history (exactly like the gates and the card). The LAST event wins; absent
   * or an invalid value → the reader fails open to 'standard' (never an error).
   * Structure-only: one fixed literal.
   */
  'fractal/run-mode': { runMode: RunMode }
  /**
   * The Minimal-mode collapsed card (DESIGN.md §8 line 59, build step 7):
   * emitted by the loop driver INSTEAD of `fractal/card` when `runMode ===
   * 'minimal'`. The full six elements are absent; `proposal: true` flags the
   * collapse as a proposal (mechanical marking, not disposition). Log-only, no
   * `SurfaceOp`, never model history. `verdict` is `null` here (the loop driver
   * computes no drift — the projection does).
   */
  'fractal/card-minimal': FractalCardMinimal & {
    state: 'mechanical'
    source: 'mechanical'
    /** Seq of the enclosing `turn/start` — pins the card inside the bracket. */
    turnRef: number
  }
  /**
   * The Creator boot-refusal (DESIGN.md §8 line 60, build step 7): logged by
   * the boot reader when an artifact is NOT a cell at next boot. Structure-only:
   * a ref, a fixed literal, a count — never a verdict, never content.
   */
  'fractal/boot-refusal': {
    state: 'mechanical'
    source: 'mechanical'
    /** The artifact's authoring session id (a durable ref). */
    artifactRef: string
    /** WHY: the run was never attested, or attested but a held gate remains. */
    reason: 'unattested' | 'attested-but-held'
    /** The held-pending count at refusal time. */
    heldPendingCount: number
  }
```

WHY: the three events the mode machinery emits. All are log-only (none is in
`SurfaceEventType`, `types.ts:522-525`), so none carries a `SurfaceOp` and none
enters model history — the established fractal-event pattern.
