#!/usr/bin/env python3
"""Apply commission #7 (hold doctrine) patches to the dsh checkout at 50b1879.
Two-phase: verify every anchor (exact count) FIRST; apply only if all verified.
Any failure aborts with zero files written."""
import sys, shutil

H = "/home/deploy/deepseek-harness"
BUILD = "/home/deploy/fractal-engine/build/hold"

AGENT = f"{H}/packages/core/agent-loop/src/agent.ts"
CFG = f"{H}/packages/session/session-projection-centrifuge/src/index.ts"
INV = f"{H}/packages/session/session-projection-centrifuge/src/invariant.ts"
TYPES = f"{H}/packages/core/session/src/types.ts"
KET = f"{H}/packages/core/session/src/known-event-types.ts"
PKG = f"{H}/packages/session/session-projection-centrifuge/package.json"

HUNKS = [
# ---------------- agent.ts (bottom-up) ----------------
(AGENT, "A6", """            corruption: { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 },
            verdict: null,
            held: [],
            honestLimit: 'Exact-pattern verdict — resonance is human.',""",
"""            corruption: { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 },
            verdict: null,
            held: this.deriveOpenHeldRefs(),
            honestLimit: 'Exact-pattern verdict — resonance is human.',""", 1),
(AGENT, "A4", """            this.session.append('fractal/gate-x', {
              gate: 'x',
              state: 'mechanical',""",
"""            this.session.append('fractal/gate-x', {
              gate: 'x',
              state: this.freshStart ? 'held-pending' : 'mechanical',""", 1),
(AGENT, "A3", """            if (this.turnGate.claimRef < 0 && decision.messages.length > 0) {
              this.turnGate.claimRef = this.session.seq - decision.messages.length
            }
            this.turnGate.emitted.add('x')""",
"""            if (this.turnGate.claimRef < 0 && decision.messages.length > 0) {
              this.turnGate.claimRef = this.session.seq - decision.messages.length
            }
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
            this.turnGate.emitted.add('x')""", 1),
(AGENT, "A5", """    return decision.kind === 'reject' ? decision : { ...decision, assembly }
  }

  /** Open one turn before claiming its first proposed step. */""",
"""    return decision.kind === 'reject' ? decision : { ...decision, assembly }
  }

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

  /** Open one turn before claiming its first proposed step. */""", 1),
(AGENT, "A2", """    const lastTurn = session.events.findLast(event => event.type === 'turn/start')?.data.turn ?? 0
    this.phase = { kind: 'idle', lastTurn }""",
"""    const lastTurn = session.events.findLast(event => event.type === 'turn/start')?.data.turn ?? 0
    // A fresh session has no `session/end-seed`: the seed boundary is appended
    // only when a seed is supplied (session/src/index.ts:545-546). A fork child's
    // log is the parent's events plus one end-seed, so it is a SEEDED continuation
    // (no fresh-start hold there — inheritance verification is step 4's enforcement).
    this.freshStart = !session.events.some(event => event.type === 'session/end-seed')
    this.phase = { kind: 'idle', lastTurn }""", 1),
(AGENT, "A1", """  private readonly turnGate: {
    turnRef: number
    claimRef: number
    emitted: Set<'x' | 'y' | 'z' | 'a' | 'b'>
  } = { turnRef: -1, claimRef: -1, emitted: new Set() }""",
"""  private readonly turnGate: {
    turnRef: number
    claimRef: number
    emitted: Set<'x' | 'y' | 'z' | 'a' | 'b'>
  } = { turnRef: -1, claimRef: -1, emitted: new Set() }
  /** Fresh start (no `session/end-seed` in the log) → the machine declares-and-holds at gate-x. */
  private readonly freshStart: boolean""", 1),
# ---------------- centrifuge index.ts (bottom-up) ----------------
(CFG, "C8", """  apply: applyFold,
  view: viewFold,
  stateVersion: 1,
})""",
"""  apply: applyFold,
  view: viewFold,
  stateVersion: 2,
})""", 1),
(CFG, "C7", """ *   L3 false authority  — a `fractal/gate-*` with `source: mechanical` but a
 *                         non-mechanical `state` (machine-narrated certification)""",
""" *   L3 false authority  — a `fractal/gate-*` with `source: mechanical` but
 *                         `state: 'attested'` (machine-narrated certification)""", 1),
(CFG, "C4b", "    held: state.held,", "    held: state.held.map(entry => entry.ref),", 1),
(CFG, "C4a", """function viewFold(state: FoldState): FractalCard {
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
    })()""",
"""function viewFold(state: FoldState): FractalCard {
  const { handoff, declared } = handoffAndDeclared(state)""", 1),
(CFG, "C5", """    case 'fractal/gate-x': {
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
    }""",
"""    case 'fractal/gate-x': {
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
    }""", 1),
(CFG, "C6", """      const l3 = event.data.source === 'mechanical' && event.data.state !== 'mechanical'""",
"""      const l3 = event.data.source === 'mechanical' && event.data.state === 'attested'""", 4),
(CFG, "C3", """/** State → the whole card. The verdict is the ONLY place drift is decided, and it is a reading, not an action. */
function viewFold(state: FoldState): FractalCard {""",
"""/** The handoff (last gate-b before the seed boundary) and the declared axis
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
function viewFold(state: FoldState): FractalCard {""", 1),
(CFG, "C2", """/** Wire schema of the `fractal/assembly` unit. */
const lineageSchema: ZodType<FractalLineage> = zod.object({
  lineage: zod.array(zod.number().int().nonnegative()),
  depth: zod.number().int().nonnegative(),
})""",
"""/** Wire schema of the `fractal/assembly` unit. */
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
})""", 1),
(CFG, "C1", """  /** Held gate refs (empty at mechanical emission; the hold doctrine is step 6). */
  held: string[]""",
"""  /** Open holds (empty at mechanical emission; the hold doctrine is build step 5). */
  held: HeldEntry[]""", 1),
# ---------------- types.ts ----------------
(TYPES, "S1", """    /** The verdict that fired — always 'MOVING' (this event exists only on drift). */
    verdict: 'MOVING'
  }
}""",
"""    /** The verdict that fired — always 'MOVING' (this event exists only on drift). */
    verdict: 'MOVING'
  }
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
}""", 1),
# ---------------- known-event-types.ts ----------------
(KET, "K1", """  'fractal/gate-z',
  'goal/change',""",
"""  'fractal/gate-z',
  'fractal/held-surface',
  'goal/change',""", 1),
# ---------------- invariant.ts ----------------
(INV, "I1+I2", """/** Validate the package-owned event fields and ignore unrelated events. */
function validateEvent(event: SessionEvent, fail: InvariantFailure): void {
  if (event.type === 'fractal/card') validateCard(event.data, fail)
}""",
"""const HELD_SURFACE_KEYS = ['count', 'held', 'source', 'state', 'turnRef']

/** Validate one held-surface payload: envelope, exact key set, structure-only. */
function validateHeldSurface(value: unknown, fail: InvariantFailure): void {
  if (typeof value !== 'object' || value === null) {
    fail('fractal/held-surface payload must be an object')
    return
  }
  const surface = value as Record<string, unknown>
  const keys = Object.keys(surface).sort()
  for (const key of keys) {
    if (!HELD_SURFACE_KEYS.includes(key)) fail(`fractal/held-surface carries unexpected key ${JSON.stringify(key)}`)
  }
  for (const key of HELD_SURFACE_KEYS) {
    if (!Object.hasOwn(surface, key)) fail(`fractal/held-surface is missing key ${JSON.stringify(key)}`)
  }
  if (surface.state !== 'mechanical' || surface.source !== 'mechanical') {
    fail('fractal/held-surface envelope must be state/source mechanical')
  }
  if (!isNonNegativeInt(surface.turnRef)) fail('fractal/held-surface turnRef must be a non-negative int')
  if (!Array.isArray(surface.held) || !surface.held.every(item => typeof item === 'string')) {
    fail('fractal/held-surface held must be an array of strings (refs)')
  }
  if (!isNonNegativeInt(surface.count) || surface.count !== (surface.held as unknown[]).length) {
    fail('fractal/held-surface count must be a non-negative int equal to held.length')
  }
}

const HELD_ENTRY_KEYS = ['class', 'coverable', 'gate', 'ref']
const HELD_CLASS_DOMAIN: readonly unknown[] = ['STASIS', 'MOVING', 'recast', null]

/** Validate one ledger entry's shape: refs/classes/verdicts only, no content. */
export function validateHeldEntry(value: unknown, fail: InvariantFailure): void {
  if (typeof value !== 'object' || value === null) {
    fail('held entry must be an object')
    return
  }
  const entry = value as Record<string, unknown>
  const keys = Object.keys(entry).sort()
  for (const key of keys) {
    if (!HELD_ENTRY_KEYS.includes(key)) fail(`held entry carries unexpected key ${JSON.stringify(key)}`)
  }
  for (const key of HELD_ENTRY_KEYS) {
    if (!Object.hasOwn(entry, key)) fail(`held entry is missing key ${JSON.stringify(key)}`)
  }
  if (typeof entry.ref !== 'string' || entry.ref === '') fail('held entry ref must be a non-empty string')
  if (entry.gate !== 'x') fail('held entry gate must be "x" (build step 5)')
  if (!HELD_CLASS_DOMAIN.includes(entry.class)) {
    fail(`held entry class must be null or an exact verdict, got ${JSON.stringify(entry.class)}`)
  }
  if (typeof entry.coverable !== 'boolean') fail('held entry coverable must be a boolean')
}

/** Validate the package-owned event fields and ignore unrelated events. */
function validateEvent(event: SessionEvent, fail: InvariantFailure): void {
  if (event.type === 'fractal/card') validateCard(event.data, fail)
  if (event.type === 'fractal/held-surface') validateHeldSurface(event.data, fail)
}""", 1),
# ---------------- package.json ----------------
(PKG, "P1", """    "./types": {
      "types": "./lib/types/types.d.ts",
      "default": "./lib/types/types.js"
    },
    "./package.json": "./package.json\"""",
"""    "./types": {
      "types": "./lib/types/types.d.ts",
      "default": "./lib/types/types.js"
    },
    "./invariant": {
      "types": "./lib/types/invariant.d.ts",
      "default": "./lib/invariant.js"
    },
    "./package.json": "./package.json\"""", 1),
(PKG, "P2", """"files": [
    "lib/index.js",
    "lib/types/**/*.js",
    "lib/types/**/*.d.ts"
  ],""",
""""files": [
    "lib/index.js",
    "lib/invariant.js",
    "lib/types/**/*.js",
    "lib/types/**/*.d.ts"
  ],""", 1),
(PKG, "P3", """  "peerDependencies": {
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/dsh-session-projection": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^"
  },""",
"""  "peerDependencies": {
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/dsh-session-projection": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^",
    "@deepseek-ai/dsh-invariants": "workspace:^"
  },""", 1),
(PKG, "P4", """  "devDependencies": {
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/dsh-session-projection": "workspace:^",
    "@deepseek-ai/dsh-llm": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^"
  }""",
"""  "devDependencies": {
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/dsh-session-projection": "workspace:^",
    "@deepseek-ai/dsh-llm": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^",
    "@deepseek-ai/dsh-agent": "workspace:^",
    "@deepseek-ai/dsh-agent-loop": "workspace:^",
    "@deepseek-ai/dsh-agent-loop-testkit": "workspace:^",
    "@deepseek-ai/dsh-invariants": "workspace:^",
    "@deepseek-ai/dsh-subagent": "workspace:^",
    "@deepseek-ai/dsh-subagent-fork-in-process": "workspace:^"
  }""", 1),
]

def main():
    files = {}
    for path, label, old, new, want in HUNKS:
        if path not in files:
            with open(path, encoding="utf-8") as f:
                files[path] = f.read()
        text = files[path]
        got = text.count(old)
        status = "OK" if got == want else f"MISMATCH want={want} got={got}"
        print(f"{label:8} {status}  ({path.split('/packages/')[1]})")
        if got != want:
            return 1
    # Phase 2: apply
    for path, label, old, new, want in HUNKS:
        files[path] = files[path].replace(old, new, want)
    for path, text in files.items():
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
    # Copy the three reference test specs into the centrifuge package tests/
    dst = f"{H}/packages/session/session-projection-centrifuge/tests"
    for name in ("hold.spec.ts", "hold-invariant.spec.ts", "hold-loop.spec.ts"):
        shutil.copy(f"{BUILD}/{name}", f"{dst}/{name}")
        print(f"COPIED    {name} -> {dst}")
    print("APPLY: OK — all hunks verified and applied, test files copied")
    return 0

sys.exit(main())
