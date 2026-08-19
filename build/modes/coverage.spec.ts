// (g) standing-policy coverage (DESIGN.md §6 line 41): the `coverableRefs`
// predicate reads the fold ledger's `coverable` flag — coverable (STASIS/null)
// refs covered; MOVING/recast/dominated refused; MOVING dominates (the fold's
// dominated rule flips coverable false); coverage never moves the gate (pure)
// and never emits attested. The fold's coverable computation is step-5-proven
// (hold battery 20/20) and re-asserted here at the fold level via `foldUnit`.
import { describe, expect, it } from 'vitest'
import { coverableRefs, foldUnit } from '@deepseek-ai/dsh-session-projection-centrifuge'
import type { HeldEntry } from '@deepseek-ai/dsh-session-projection-centrifuge'
import type { SessionEvent } from '@deepseek-ai/dsh-session'

function evt(seq: number, type: string, data: unknown): SessionEvent {
  return { seq, time: 0, type, data } as SessionEvent
}

function gateB(seq: number, anchor: number, delta: number[]): SessionEvent {
  return evt(seq, 'fractal/gate-b', {
    gate: 'b', state: 'mechanical', source: 'mechanical', turnRef: seq, claimRef: seq,
    artifactRef: seq, nextAxis: { field: { anchor }, delta }, nextClaimRef: '',
  })
}

function gateX(seq: number, state: 'held-pending' | 'mechanical', anchor: number): SessionEvent {
  return evt(seq, 'fractal/gate-x', {
    gate: 'x', state, source: 'mechanical', turnRef: seq, claimRef: seq,
    field: { anchor }, delta: [seq],
  })
}

describe('coverableRefs — the exact predicate', () => {
  it('returns only the coverable refs (STASIS/null), excluding MOVING/recast/dominated', () => {
    const held: HeldEntry[] = [
      { ref: '1', gate: 'x', class: 'STASIS', coverable: true },
      { ref: '2', gate: 'x', class: null, coverable: true },
      { ref: '3', gate: 'x', class: 'MOVING', coverable: false },
      { ref: '4', gate: 'x', class: 'recast', coverable: false },
      { ref: '5', gate: 'x', class: 'STASIS', coverable: false },   // dominated
    ]
    expect(coverableRefs(held)).toEqual(['1', '2'])
  })

  it('is pure: it never mutates the ledger (coverage never moves the gate)', () => {
    const held: HeldEntry[] = [{ ref: '1', gate: 'x', class: 'STASIS', coverable: true }]
    const before = JSON.stringify(held)
    coverableRefs(held)
    expect(JSON.stringify(held)).toBe(before)   // the open entry is unchanged
  })

  it('never emits attested: it returns refs, not events (no state/source/attested)', () => {
    const refs = coverableRefs([{ ref: '1', gate: 'x', class: 'STASIS', coverable: true }])
    expect(refs).toEqual(['1'])
    expect(refs.every(ref => typeof ref === 'string')).toBe(true)
  })
})

describe('the fold coverable flag (re-asserted via foldUnit)', () => {
  const unit = foldUnit()

  it('STASIS-class and null-class holds enter coverable; MOVING-class enters refused', () => {
    // Seeded: parent handoff anchor 7; child declares anchor 7 → STASIS.
    let stasis = unit.init()
    stasis = unit.apply(stasis, evt(5, 'session/end-seed', {}))
    stasis = unit.apply(stasis, gateB(4, 7, [100]))
    stasis = unit.apply(stasis, gateX(6, 'held-pending', 7))
    expect(stasis.held).toHaveLength(1)
    expect(stasis.held[0]!.coverable).toBe(true)
    expect(coverableRefs(stasis.held)).toEqual(['6'])

    // Seeded: child declares anchor 9 (drift) → MOVING → coverable false at entry.
    let moving = unit.init()
    moving = unit.apply(moving, evt(5, 'session/end-seed', {}))
    moving = unit.apply(moving, gateB(4, 7, [100]))
    moving = unit.apply(moving, gateX(6, 'held-pending', 9))
    expect(moving.held[0]!.coverable).toBe(false)
    expect(coverableRefs(moving.held)).toEqual([])

    // Fresh (no seed): null verdict → coverable true.
    let fresh = unit.init()
    fresh = unit.apply(fresh, gateX(1, 'held-pending', 1))
    expect(fresh.held[0]!.coverable).toBe(true)
    expect(coverableRefs(fresh.held)).toEqual(['1'])
  })

  it('MOVING dominates: a later drift flips a previously coverable hold to refused', () => {
    let state = unit.init()
    // Parent holds (fresh, null → coverable true), then the seed boundary and
    // handoff arrive, then the child's own gate-x drifts → MOVING.
    state = unit.apply(state, gateX(3, 'held-pending', 7))
    state = unit.apply(state, gateB(4, 7, [100]))
    state = unit.apply(state, evt(5, 'session/end-seed', {}))
    expect(state.held[0]!.coverable).toBe(true)   // still coverable before the drift
    state = unit.apply(state, gateX(6, 'mechanical', 9))   // child drifts → MOVING
    expect(state.held[0]!.coverable).toBe(false)           // dominated → refused
    expect(coverableRefs(state.held)).toEqual([])          // still surfaced, never coverable
  })
})
