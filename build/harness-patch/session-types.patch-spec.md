# PATCH SPEC — `packages/core/session/src/types.ts`

Additive only. No existing line is modified or deleted. Two hunks: declare the
common `FractalGateBase<G>` shape, then add the five `fractal/gate-*` members to
`SessionEventMap`. Anchors copied verbatim from the checkout.

---

## HUNK T1 — declare the common gate shape

FILE: /home/deploy/deepseek-harness/packages/core/session/src/types.ts

ANCHOR (verbatim, lines 230-236):
```
/**
 * The merge-extensible, append-only source of truth for an agent interaction.
 * Message history is derived from this log. Every event is lossless JSON and
 * sequence numbers stay contiguous, including raw chunks, so persistence can
 * store the canonical log verbatim.
 */
export interface SessionEventMap {
```

INSERT BEFORE `export interface SessionEventMap {`:
```ts
/**
 * Common payload of the fractal-engine gate chain events (`fractal/gate-x` …
 * `fractal/gate-b`). `state`/`source` are emitted `'mechanical'` by the loop
 * driver (the machine never attests — DESIGN.md §5); only a human moves a gate
 * out of `held-pending` (DESIGN.md §6).
 */
export interface FractalGateBase<G extends 'x' | 'y' | 'z' | 'a' | 'b'> {
  /** Which gate. Redundant with the event kind; kept for log-order greps. */
  gate: G
  /** Three-valued confirmation (DESIGN.md §6). Emitted 'mechanical'. */
  state: 'attested' | 'held-pending' | 'mechanical'
  /** Learning-aligner mark (xyzab-one-flow.md). Emitted 'mechanical'. */
  source: 'emergent' | 'mechanical'
  /** Seq of the enclosing `turn/start` event — pins the gate inside the turn bracket. */
  turnRef: number
  /** Seq of the turn's claim (the first `user/message` of the turn). */
  claimRef: number
}
```

WHY: `SessionEventMap` is the appendable event-type source of truth
(`types.ts:236`, `SessionEventType = keyof SessionEventMap` at `types.ts:336`);
extending it is the documented mechanism for durable state
(`docs/architecture.md` § "Where new behavior goes" — *"extend
`SessionEventMap`; render and replay from the log"*). The common shape is shared
by all five events (gate-events-spec.md §2.1).

---

## HUNK T2 — add the five members to SessionEventMap

FILE: /home/deploy/deepseek-harness/packages/core/session/src/types.ts

ANCHOR (verbatim, lines 331-333):
```
   */
  'session/end-seed': Record<string, never>
}
```

INSERT BEFORE the closing `}` (i.e. after the `'session/end-seed'` line):
```ts
  /**
   * Fractal gate x (S→G): the axis token is declared as the claim's seq.
   * `mode` (inherited vs anchored) is the human's x-gate confirmation
   * (DESIGN.md §7) and is absent at mechanical emission. Log-only.
   */
  'fractal/gate-x': FractalGateBase<'x'> & {
    field: { mode?: 'inherited' | 'anchored'; anchor: number }
    delta: number[]
  }
  /** Fractal gate y (G→Q): the confirmed pattern and its self-similar echoes. Log-only. */
  'fractal/gate-y': FractalGateBase<'y'> & { patternRef: number; echoes: number[] }
  /** Fractal gate z (Q→P): the resonant key (φ⋂Ω lock). No mechanical source — emitted empty. Log-only. */
  'fractal/gate-z': FractalGateBase<'z'> & { resonanceRef: string }
  /** Fractal gate a (P→V): the flow direction (∇). No mechanical source — emitted empty. Log-only. */
  'fractal/gate-a': FractalGateBase<'a'> & { gradientRef: string }
  /**
   * Fractal gate b (V→next S): the artifact ref plus the handoff. The loop
   * driver emits the artifact seq and a minimal nextAxis (same field, empty
   * delta); nextClaimRef (the ∞0′) has no mechanical source. Log-only.
   */
  'fractal/gate-b': FractalGateBase<'b'> & {
    artifactRef: number
    nextAxis: { field: { mode?: 'inherited' | 'anchored'; anchor: number }; delta: number[] }
    nextClaimRef: string
  }
```

WHY: the five names and payloads are gate-events-spec.md §2 (DESIGN.md §2–§7).
The reference fields are `number` (event `seq` — `types.ts:408`), not `string`:
the host's only durable event reference is the numeric seq (OPEN POINT 1 in
README.md). They are declared log-only (no `SurfaceOp`), so `append` needs no
surface metadata — exactly like `turn/start`/`step/start`.

NOTE (types not imported here): these members reference `FractalGateBase`
declared in HUNK T1 of the same file; no new imports are required in
`types.ts`.
