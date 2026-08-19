# PATCH SPEC — `packages/session/session-projection-centrifuge/src/index.ts`

The hold doctrine's ledger side: the `HeldEntry` schema, the fold-state `held`
type change, the enter/close/dominated transitions, the `handoffAndDeclared`
extraction, the view projection, the L3 scope-update, and the stateVersion bump.
Anchors copied verbatim from the checkout at `50b1879`.

Commission-required MODIFICATIONS are flagged; the extraction (C3+C4) is a
behavior-preserving refactor proven by the step-3 card regression (test i).

---

## HUNK C1 — fold-state `held` type + stale comment (MODIFY, commission-required)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/index.ts

ANCHOR (verbatim, lines 114-115):
```
  /** Held gate refs (empty at mechanical emission; the hold doctrine is step 6). */
  held: string[]
```

REPLACE with:
```ts
  /** Open holds (empty at mechanical emission; the hold doctrine is build step 5). */
  held: HeldEntry[]
```

WHY: the fold state gains the rich ledger (entries with class + coverability);
the comment's "step 6" is stale (build step 5 IS the hold doctrine).

---

## HUNK C2 — the `HeldEntry` schema (additive)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/index.ts

ANCHOR (verbatim, lines 93-99):
```
/** Wire schema of the `fractal/assembly` unit. */
const lineageSchema: ZodType<FractalLineage> = zod.object({
  lineage: zod.array(zod.number().int().nonnegative()),
  depth: zod.number().int().nonnegative(),
})

/** Raw whole-log fold state (plain JSON). */
interface FoldState {
```

INSERT AFTER the lineageSchema `})` (line 97), BEFORE the `/** Raw whole-log
fold state … */` comment (line 99):
```ts

/** One open hold in the fold ledger (build step 5 holds only gate-x). */
export interface HeldEntry {
  /** Durable ref to the held gate — the held claim's seq, stringified. */
  ref: string
  /** The held gate (only 'x' is held in step 5; the union widens when other gates hold). */
  gate: 'x'
  /** The verdict class AT HOLD TIME (null at a fresh start — no handoff). */
  class: FractalVerdict | null
  /** Standing policy may cover STASIS/null only; MOVING/recast/dominated → false. */
  coverable: boolean
}

/** Wire schema of one ledger entry (structure only). */
export const heldEntrySchema: ZodType<HeldEntry> = zod.object({
  ref: zod.string(),
  gate: zod.literal('x'),
  class: zod.union([zod.literal('STASIS'), zod.literal('MOVING'), zod.literal('recast'), zod.null()]),
  coverable: zod.boolean(),
})
```

WHY: the full ledger lives in the fold state only (checkpointed, plain JSON,
structure-only); the card's wire `held` stays `string[]`. `heldEntrySchema` is the
structure-only assertion for test (h). Closed-ness is represented by REMOVAL from
the ledger (no `closed` field) — the close event is durable in the log.

---

## HUNK C3 — extract `handoffAndDeclared` (additive helper)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/index.ts

ANCHOR (verbatim, lines 236-238):
```
/** State → the whole card. The verdict is the ONLY place drift is decided, and it is a reading, not an action. */
function viewFold(state: FoldState): FractalCard {
```

INSERT BEFORE `function viewFold(state: FoldState): FractalCard {` (line 238):
```ts
/** The handoff (last gate-b before the seed boundary) and the declared axis
 *  (first own gate-x, or first gate-x for a fresh log) — the single selection
 *  the card's verdict AND the hold ledger's class/dominated rule share. */
function handoffAndDeclared(state: FoldState): { handoff: FractalAxis | null; declared: FractalAxis | null } {
  const seedEndSeq = state.seedEndSeq
  const handoff: FractalAxis | null = seedEndSeq === null
    ? null
    : state.gateBs.filter(gate => gate.seq < seedEndSeq).at(-1)?.nextAxis ?? null
  const declared: FractalAxis | null = seedEndSeq === null
    ? (() => {
      const first = state.gateXs[0]
      return first === undefined ? null : { field: first.field, delta: first.delta }
    })()
    : (() => {
      const own = state.gateXs.find(gate => gate.seq > seedEndSeq)
      return own === undefined ? null : { field: own.field, delta: own.delta }
    })()
  return { handoff, declared }
}

```

WHY: the ledger's class-at-hold-time and dominated rule must read the SAME
drift selection as the card's verdict, or the ledger could disagree with the
card. One helper, one selection.

---

## HUNK C4 — viewFold uses the helper + projects refs (MODIFY, behavior-preserving)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/index.ts

ANCHOR (verbatim, lines 239-254):
```
  const seedEndSeq = state.seedEndSeq
  // The parent's handoff is the LAST gate-b before the session's own seed
  // boundary; the declared axis is the FIRST gate-x after it (or the first
  // gate-x for a fresh log with no boundary).
  const handoff: FractalAxis | null = seedEndSeq === null
    ? null
    : state.gateBs.filter(gate => gate.seq < seedEndSeq).at(-1)?.nextAxis ?? null
  const declared: FractalAxis | null = seedEndSeq === null
    ? (() => {
      const first = state.gateXs[0]
      return first === undefined ? null : { field: first.field, delta: first.delta }
    })()
    : (() => {
      const own = state.gateXs.find(gate => gate.seq > seedEndSeq)
      return own === undefined ? null : { field: own.field, delta: own.delta }
    })()
```

REPLACE with (behavior-preserving — same selection, now via the helper):
```ts
  const { handoff, declared } = handoffAndDeclared(state)
```

ANCHOR (verbatim, lines 256-264):
```
  return {
    alphaThread: state.alphaThread,
    inf0Trajectory: state.inf0Trajectory,
    sourceRatios: { emergent: state.sourceEmergent, mechanical: state.sourceMechanical },
    corruption: state.corruption,
    verdict: computeVerdict(handoff, declared),
    held: state.held,
    honestLimit: HONEST_LIMIT,
  }
```

MODIFY the `held:` line (line 262) — replace `held: state.held,` with:
```ts
    held: state.held.map(entry => entry.ref),
```

WHY: the card's wire `held` stays `string[]` (refs only) while the fold state
holds rich `HeldEntry[]`; the projection maps to refs. The handoff/declared
extraction is behavior-preserving (proven by the step-3 card battery in test i).

---

## HUNK C5 — the gate-x handler: enter / close / dominated (MODIFY, commission-required)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/index.ts

ANCHOR (verbatim, lines 180-194):
```
    case 'fractal/gate-x': {
      const claimIsHuman = state.claimIsHuman
      const l3 = event.data.source === 'mechanical' && event.data.state !== 'mechanical'
      return {
        ...state,
        gateXs: [...state.gateXs, { seq: event.seq, field: event.data.field, delta: event.data.delta, claimRef: event.data.claimRef }],
        sourceEmergent: state.sourceEmergent + (event.data.source === 'emergent' ? 1 : 0),
        sourceMechanical: state.sourceMechanical + (event.data.source === 'mechanical' ? 1 : 0),
        corruption: {
          ...state.corruption,
          L1: state.corruption.L1 + (claimIsHuman ? 0 : 1),
          L3: state.corruption.L3 + (l3 ? 1 : 0),
        },
      }
    }
```

REPLACE with:
```ts
    case 'fractal/gate-x': {
      const claimIsHuman = state.claimIsHuman
      const isHeldPending = event.data.state === 'held-pending'
      const isAttested = event.data.state === 'attested'
      // L3 scope-update (build step 5): false authority is machine-emitted
      // 'attested' only; machine-emitted 'held-pending' is the hold doctrine's
      // honest mark, never L3.
      const l3 = event.data.source === 'mechanical' && event.data.state === 'attested'
      let nextState: FoldState = {
        ...state,
        gateXs: [...state.gateXs, { seq: event.seq, field: event.data.field, delta: event.data.delta, claimRef: event.data.claimRef }],
        sourceEmergent: state.sourceEmergent + (event.data.source === 'emergent' ? 1 : 0),
        sourceMechanical: state.sourceMechanical + (event.data.source === 'mechanical' ? 1 : 0),
        corruption: {
          ...state.corruption,
          L1: state.corruption.L1 + (claimIsHuman ? 0 : 1),
          L3: state.corruption.L3 + (l3 ? 1 : 0),
        },
      }
      // The handoff/declared selection, computed AFTER this gate-x is recorded
      // so a held gate-x is itself the declared axis when it is the session's
      // own first gate-x.
      const { handoff, declared } = handoffAndDeclared(nextState)
      const verdict = computeVerdict(handoff, declared)
      // Enter the hold ledger on held-pending (the machine proposes; only the
      // human closes it).
      if (isHeldPending) {
        nextState = {
          ...nextState,
          held: [...nextState.held, {
            ref: String(event.data.claimRef),
            gate: 'x',
            class: verdict,
            coverable: verdict === 'STASIS' || verdict === null,
          }],
        }
      }
      // Close rule (the ONLY close path): an attested gate-x in a human-claim
      // turn closes the open x-holds. The machine never emits 'attested'.
      if (isAttested && claimIsHuman) {
        nextState = { ...nextState, held: nextState.held.filter(entry => entry.gate !== 'x') }
      }
      // Dominated rule (the movement rule as an invariant): once the fold
      // verdict computes MOVING, every open hold is dominated (never coverable,
      // still surfaced). Marks only — never a drift action (step 4 owns that).
      if (verdict === 'MOVING') {
        nextState = {
          ...nextState,
          held: nextState.held.map(entry => entry.coverable ? { ...entry, coverable: false } : entry),
        }
      }
      return nextState
    }
```

WHY: the fold's `apply()` becomes the ledger writer — enter on `held-pending`,
the single close rule (guarded by `claimIsHuman`), and the dominated marking.

---

## HUNK C6 — L3 scope-update in gate-y / gate-z / gate-a / gate-b (MODIFY, 4 occurrences)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/index.ts

The line `      const l3 = event.data.source === 'mechanical' && event.data.state !== 'mechanical'`
appears verbatim in the `fractal/gate-y` handler (line 196), the
`fractal/gate-z`/`fractal/gate-a` handler (line 207), and the `fractal/gate-b`
handler (line 216). MODIFY all THREE remaining occurrences (the gate-x occurrence
is already replaced by HUNK C5):

FROM:
```ts
      const l3 = event.data.source === 'mechanical' && event.data.state !== 'mechanical'
```

TO:
```ts
      const l3 = event.data.source === 'mechanical' && event.data.state === 'attested'
```

(3 occurrences: lines 196, 207, 216.)

WHY: same scope-update as C5 — machine-emitted `'held-pending'` is the hold
doctrine's honest mark, not false authority; only machine-emitted `'attested'`
is the machine narrating certification it does not have.

---

## HUNK C7 — the L3 doc comment (MODIFY, commission-required)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/index.ts

ANCHOR (verbatim, lines 147-148):
```
 *   L3 false authority  — a `fractal/gate-*` with `source: mechanical` but a
 *                         non-mechanical `state` (machine-narrated certification)
```

REPLACE with:
```ts
 *   L3 false authority  — a `fractal/gate-*` with `source: mechanical` but
 *                         `state: 'attested'` (machine-narrated certification)
```

WHY: keep the doc comment in sync with the scope-updated predicate. The corruption
mapping stays a PROPOSAL overall (step-3 design-note §4.2); this is its L3 arm.

---

## HUNK C8 — fold `stateVersion` 1 → 2 (MODIFY, required by the shape change)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/index.ts

ANCHOR (verbatim, lines 267-274):
```
export const foldUnit = (): ProjectionDefinition<'fractal/fold', FoldState> => ({
  key: 'fractal/fold',
  schema: cardSchema,
  init: initFold,
  apply: applyFold,
  view: viewFold,
  stateVersion: 1,
})
```

MODIFY line 273 — replace `  stateVersion: 1,` with:
```ts
  stateVersion: 2,
```

WHY: the fold state's `held` changes shape (`string[]` → `HeldEntry[]`). The
checkpoint row's `val` is the raw state (`session-projection/src/index.ts:278`
`structuredClone(cell.state)`), and `restore`/`viewCheckpoint` discard a
ver-mismatched row and re-fold (`:304,327,364`). Without the bump a stale step-3
row (`ver: 1`, `held: string[]`) would restore as the new shape and break.
(Amendment A14.)
