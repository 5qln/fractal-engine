/**
 * The centrifuge projection domain (DESIGN.md §5): the `fractal/fold` unit (the
 * per-session signature card) and the `fractal/assembly` unit (the descent
 * lineage), registered on `ctx.sessionProjections` as pure synchronous
 * mathematics. A reading of the log, never a second authority — the units hold
 * no subscriptions, own no attestation channel, and never write back into the
 * log. The card checkpoint EVENT (`fractal/card`) is the loop driver's own
 * mechanical emission (agent-loop patch), not this package's output.
 *
 * The three prohibitions are structural here:
 *   (a) never attests — this module registers only on the projection seam and
 *       references no attestation channel; the served card carries `verdict`
 *       (a computed reading) but no attestation field.
 *   (b) never acts on MOVING — the verdict is computed in `view` and exported
 *       for tests only; no code in this package branches on it (the assembly
 *       unit does not read it, and nothing enforces it — step 4 does).
 *   (c) never stores content — state holds refs (seqs), counts, and the
 *       verdict only; no message text, model output, or prompt content.
 *
 * @module @deepseek-ai/dsh-session-projection-centrifuge
 */

import type { Context } from '@deepseek-ai/cordis'
import { z as zod } from 'zod'
import type { ZodType } from 'zod'
import type { FractalCard, FractalCorruption, FractalVerdict, SessionEvent } from '@deepseek-ai/dsh-session'
// Type-only: applies the cordis Context merge for `ctx.sessionProjections`.
import type {} from '@deepseek-ai/dsh-session-projection'
import type { ProjectionDefinition } from '@deepseek-ai/dsh-session-projection'
// The `fractal/fold` / `fractal/assembly` key declarations live in src/types.ts;
// this re-export keeps the module edge in the emitted index.d.ts so aggregate
// programs consuming the declarations still receive the SessionProjectionMap merge.
import type { FractalAxis, FractalField, FractalLineage } from './types.ts'
export type * from './types.ts'

export const name = 'session-projection-centrifuge'
/** This package consumes no mandatory service: it mounts only when the registry is composed. */
export const inject: string[] = []

/** The fixed honest limit, stated on the card itself (DESIGN.md §7). */
export const HONEST_LIMIT = 'Exact-pattern verdict — resonance is human.' as const

/** The five corruption codes, all zero for the empty log (kernel line 9). */
const ZERO_CORRUPTION: FractalCorruption = { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 }

/**
 * The exact verdicts (DESIGN.md §7), computed on DECLARED tokens, never on
 * meaning: MOVING iff the fields differ; recast iff fields equal and surfaces
 * (delta sets) equal; STASIS iff fields equal and surfaces differ. `null` when
 * there is nothing to compare (a fresh start with no parent handoff, or before
 * the session's own x-gate).
 *
 * Field equality is byte-exact on the resolved `{ mode, anchor }`; `mode` is
 * absent at mechanical emission so the comparison reduces to the anchor (the
 * field's birth reference). Surface equality compares the de-duplicated delta
 * SETS (order-insensitive).
 */
export function computeVerdict(handoff: FractalAxis | null, declared: FractalAxis | null): FractalVerdict | null {
  if (handoff === null || declared === null) return null
  const fieldsEqual = handoff.field.anchor === declared.field.anchor
    && (handoff.field.mode ?? null) === (declared.field.mode ?? null)
  if (!fieldsEqual) return 'MOVING'
  return setEquals(handoff.delta, declared.delta) ? 'recast' : 'STASIS'
}

/** Order-insensitive, de-duplicated equality over the declared delta sets. */
function setEquals(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false
  const seen = new Set(a)
  return b.every(ref => seen.has(ref))
}

/** Wire schema of the `fractal/fold` unit: the whole card, structure only. */
const cardSchema: ZodType<FractalCard> = zod.object({
  alphaThread: zod.array(zod.number().int().nonnegative()),
  inf0Trajectory: zod.array(zod.string()),
  sourceRatios: zod.object({
    emergent: zod.number().int().nonnegative(),
    mechanical: zod.number().int().nonnegative(),
  }),
  corruption: zod.object({
    L1: zod.number().int().nonnegative(),
    L2: zod.number().int().nonnegative(),
    L3: zod.number().int().nonnegative(),
    L4: zod.number().int().nonnegative(),
    V0: zod.number().int().nonnegative(),
  }),
  verdict: zod.union([zod.literal('STASIS'), zod.literal('MOVING'), zod.literal('recast'), zod.null()]),
  held: zod.array(zod.string()),
  honestLimit: zod.literal(HONEST_LIMIT),
})

/** Wire schema of the `fractal/assembly` unit. */
const lineageSchema: ZodType<FractalLineage> = zod.object({
  lineage: zod.array(zod.number().int().nonnegative()),
  depth: zod.number().int().nonnegative(),
})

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

/** Raw whole-log fold state (plain JSON). */
interface FoldState {
  /** Every `fractal/gate-x` seen, with its seq (seed and own alike). */
  gateXs: Array<{ seq: number; field: FractalField; delta: number[]; claimRef: number }>
  /** Every `fractal/gate-b` seen, with its seq and handoff. */
  gateBs: Array<{ seq: number; nextAxis: FractalAxis; nextClaimRef: string }>
  /** Seq of the LAST `session/end-seed` (the session's own seed boundary), or null for a fresh log. */
  seedEndSeq: number | null
  /** α thread: ordered `fractal/gate-y` patternRef seqs. */
  alphaThread: number[]
  /** ∞0′ trajectory: non-empty `fractal/gate-b` nextClaimRef values. */
  inf0Trajectory: string[]
  sourceEmergent: number
  sourceMechanical: number
  corruption: FractalCorruption
  /** Open holds (empty at mechanical emission; the hold doctrine is build step 5). */
  held: HeldEntry[]
  /** Per-turn corruption windows. */
  claimSeen: boolean
  claimIsHuman: boolean
  turnHasToolCall: boolean
}

function initFold(): FoldState {
  return {
    gateXs: [],
    gateBs: [],
    seedEndSeq: null,
    alphaThread: [],
    inf0Trajectory: [],
    sourceEmergent: 0,
    sourceMechanical: 0,
    corruption: { ...ZERO_CORRUPTION },
    held: [],
    claimSeen: false,
    claimIsHuman: true,
    turnHasToolCall: false,
  }
}

/**
 * The `fractal/fold` unit: folds the session's gate chain into the six card
 * elements. Returns the SAME state reference for any event that is not part of
 * the fold (the drive gates the change feed on `Object.is`).
 *
 * Corruption detection (PROPOSAL — see design-note.md "Corruption count"):
 *   L1 steering         — a turn's claim `user/message` has a non-human source
 *   L2 ghost-origination— a non-claim `user/message` with a `plugin` source
 *   L3 false authority  — a `fractal/gate-*` with `source: mechanical` but
 *                         `state: 'attested'` (machine-narrated certification)
 *   L4 decoration       — a `fractal/gate-b` return whose turn had no tool call
 *   V∅ dead-ending      — a `fractal/gate-b` with an empty `nextClaimRef`
 */
function applyFold(state: FoldState, event: SessionEvent): FoldState {
  switch (event.type) {
    case 'session/end-seed': {
      if (state.seedEndSeq === event.seq) return state
      return { ...state, seedEndSeq: event.seq }
    }
    case 'turn/start': {
      return { ...state, claimSeen: false, claimIsHuman: true, turnHasToolCall: false }
    }
    case 'user/message': {
      const source = event.data.source
      if (!state.claimSeen) {
        // The first user/message of a turn is the claim (S). Its source decides
        // whether the spark was human-verbatim (L1).
        const claimIsHuman = source.kind === 'user'
        if (state.claimIsHuman === claimIsHuman) return { ...state, claimSeen: true }
        return { ...state, claimSeen: true, claimIsHuman }
      }
      // A later machine-injected message is the cycle writing its own evidence.
      if (source.kind === 'plugin') {
        return { ...state, corruption: { ...state.corruption, L2: state.corruption.L2 + 1 } }
      }
      return state
    }
    case 'tool/call': {
      if (state.turnHasToolCall) return state
      return { ...state, turnHasToolCall: true }
    }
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
      // Per-ref (step 6): a correction targets ONE open HeldEntry.ref and closes
      // EXACTLY that entry; a target-less attested gate (the step-5 shape, or a
      // machine-attested corrupt log) keeps the step-5 gate-matching close.
      if (isAttested && claimIsHuman) {
        nextState = {
          ...nextState,
          held: event.data.targetRef === undefined
            ? []
            : nextState.held.filter(entry => entry.ref !== event.data.targetRef),
        }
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
    case 'fractal/gate-y': {
      const l3 = event.data.source === 'mechanical' && event.data.state === 'attested'
      return {
        ...state,
        alphaThread: [...state.alphaThread, event.data.patternRef],
        sourceEmergent: state.sourceEmergent + (event.data.source === 'emergent' ? 1 : 0),
        sourceMechanical: state.sourceMechanical + (event.data.source === 'mechanical' ? 1 : 0),
        corruption: { ...state.corruption, L3: state.corruption.L3 + (l3 ? 1 : 0) },
      }
    }
    case 'fractal/gate-z':
    case 'fractal/gate-a': {
      const l3 = event.data.source === 'mechanical' && event.data.state === 'attested'
      return {
        ...state,
        sourceEmergent: state.sourceEmergent + (event.data.source === 'emergent' ? 1 : 0),
        sourceMechanical: state.sourceMechanical + (event.data.source === 'mechanical' ? 1 : 0),
        corruption: { ...state.corruption, L3: state.corruption.L3 + (l3 ? 1 : 0) },
      }
    }
    case 'fractal/gate-b': {
      const l3 = event.data.source === 'mechanical' && event.data.state === 'attested'
      const nextClaimRef = event.data.nextClaimRef
      return {
        ...state,
        gateBs: [...state.gateBs, { seq: event.seq, nextAxis: event.data.nextAxis, nextClaimRef }],
        inf0Trajectory: nextClaimRef === '' ? state.inf0Trajectory : [...state.inf0Trajectory, nextClaimRef],
        sourceEmergent: state.sourceEmergent + (event.data.source === 'emergent' ? 1 : 0),
        sourceMechanical: state.sourceMechanical + (event.data.source === 'mechanical' ? 1 : 0),
        corruption: {
          ...state.corruption,
          L3: state.corruption.L3 + (l3 ? 1 : 0),
          L4: state.corruption.L4 + (state.turnHasToolCall ? 0 : 1),
          V0: state.corruption.V0 + (nextClaimRef === '' ? 1 : 0),
        },
      }
    }
    default:
      return state
  }
}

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

/** State → the whole card. The verdict is the ONLY place drift is decided, and it is a reading, not an action. */
function viewFold(state: FoldState): FractalCard {
  const { handoff, declared } = handoffAndDeclared(state)

  return {
    alphaThread: state.alphaThread,
    inf0Trajectory: state.inf0Trajectory,
    sourceRatios: { emergent: state.sourceEmergent, mechanical: state.sourceMechanical },
    corruption: state.corruption,
    verdict: computeVerdict(handoff, declared),
    held: state.held.map(entry => entry.ref),
    honestLimit: HONEST_LIMIT,
  }
}

export const foldUnit = (): ProjectionDefinition<'fractal/fold', FoldState> => ({
  key: 'fractal/fold',
  schema: cardSchema,
  init: initFold,
  apply: applyFold,
  view: viewFold,
  stateVersion: 2,
})

/** Raw lineage fold state (plain JSON): one level per seed boundary. */
interface AssemblyState {
  /** Per-seed-level first claims (root-first). */
  levels: number[][]
}

function initAssembly(): AssemblyState {
  return { levels: [[]] }
}

/**
 * The `fractal/assembly` unit: reconstructs the descent lineage from
 * `session/end-seed` boundaries (one level per seed) and each level's first
 * `fractal/gate-x` claim. Returns the SAME reference for unrelated events.
 */
function applyAssembly(state: AssemblyState, event: SessionEvent): AssemblyState {
  switch (event.type) {
    case 'session/end-seed':
      return { levels: [...state.levels, []] }
    case 'fractal/gate-x': {
      const last = state.levels.at(-1)
      if (last === undefined || last.length > 0) return state // already claimed this level
      return { levels: [...state.levels.slice(0, -1), [event.data.claimRef]] }
    }
    default:
      return state
  }
}

function viewAssembly(state: AssemblyState): FractalLineage {
  const lineage: number[] = []
  for (const level of state.levels) {
    const first = level[0]
    if (first !== undefined) lineage.push(first)
  }
  return { lineage, depth: lineage.length }
}

export const assemblyUnit = (): ProjectionDefinition<'fractal/assembly', AssemblyState> => ({
  key: 'fractal/assembly',
  schema: lineageSchema,
  init: initAssembly,
  apply: applyAssembly,
  view: viewAssembly,
  stateVersion: 1,
})

/**
 * Register the fold and assembly units when the session-projection seam is
 * composed (headless assemblies without the registry stay unaffected). The
 * registration is an effect on the calling fiber, exactly like `dsh-tool-todo`.
 * @param ctx - registrant context.
 */
export function apply(ctx: Context): void {
  ctx.inject(['sessionProjections'], (projectionCtx) => {
    projectionCtx.sessionProjections.register(foldUnit())
    projectionCtx.sessionProjections.register(assemblyUnit())
  })
}

export default apply
