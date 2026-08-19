// (f) creator-boot (DESIGN.md §8 line 60): the EXACT boot predicate —
// attested && zero held-pending → cell; attested && holds → not cell;
// unattested → not cell; the refusal reason is structure-only; and the
// no-verdict-read proof (two cards differing ONLY in verdict read identically).
import { describe, expect, it } from 'vitest'
import { bootRefusalPayload, isCell, readAuthoringRun, refusalReason, runAttested } from '@deepseek-ai/dsh-session-creator-boot'
import type { FractalCard, SessionEvent } from '@deepseek-ai/dsh-session'

function gateX(state: 'attested' | 'held-pending' | 'mechanical', source: 'emergent' | 'mechanical'): SessionEvent {
  return {
    seq: 1, time: 0, type: 'fractal/gate-x',
    data: { gate: 'x', state, source, turnRef: 0, claimRef: 1, field: { anchor: 1 }, delta: [1] },
  } as SessionEvent
}

function card(held: string[], verdict: FractalCard['verdict'] = null): FractalCard {
  return {
    alphaThread: [], inf0Trajectory: [],
    sourceRatios: { emergent: 0, mechanical: 0 },
    corruption: { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 },
    verdict, held,
    honestLimit: 'Exact-pattern verdict — resonance is human.',
  }
}

describe('the boot predicate (VERBATIM)', () => {
  it('attested && zero held-pending → cell', () => {
    expect(isCell(true, 0)).toBe(true)
  })

  it('attested && held-pending > 0 → not a cell', () => {
    expect(isCell(true, 1)).toBe(false)
    expect(isCell(true, 3)).toBe(false)
  })

  it('unattested (any held count) → not a cell', () => {
    expect(isCell(false, 0)).toBe(false)
    expect(isCell(false, 2)).toBe(false)
  })
})

describe('runAttested — only the HUMAN closure counts', () => {
  it('state attested + source emergent → attested', () => {
    expect(runAttested([gateX('attested', 'emergent')])).toBe(true)
  })

  it('a machine-attested gate (source mechanical) does NOT count (L3 arm)', () => {
    expect(runAttested([gateX('attested', 'mechanical')])).toBe(false)
    expect(runAttested([gateX('held-pending', 'mechanical')])).toBe(false)
  })
})

describe('readAuthoringRun — the three arms + the no-verdict-read proof', () => {
  const attestedLog = [gateX('attested', 'emergent')]
  const unattestedLog = [gateX('held-pending', 'mechanical')]

  it('attested card, zero holds → cell', () => {
    const read = readAuthoringRun(attestedLog, card([]))
    expect(read.cell).toBe(true)
    expect(read.attested).toBe(true)
    expect(read.heldPendingCount).toBe(0)
    expect(refusalReason(read)).toBeUndefined()
  })

  it('attested but a held gate remains → not a cell (attested-but-held)', () => {
    const read = readAuthoringRun(attestedLog, card(['7']))
    expect(read.cell).toBe(false)
    expect(refusalReason(read)).toBe('attested-but-held')
  })

  it('unattested → not a cell (unattested)', () => {
    const read = readAuthoringRun(unattestedLog, card([]))
    expect(read.cell).toBe(false)
    expect(refusalReason(read)).toBe('unattested')
  })

  it('NEVER reads the verdict: two cards differing only in verdict read identically', () => {
    const moving = readAuthoringRun(attestedLog, card([], 'MOVING'))
    const stasis = readAuthoringRun(attestedLog, card([], 'STASIS'))
    expect(moving).toEqual(stasis)
    // And a non-cell arm too: the refusal is a function of attested+held only.
    expect(readAuthoringRun(attestedLog, card(['7'], 'MOVING'))).toEqual(readAuthoringRun(attestedLog, card(['7'], 'STASIS')))
  })

  it('the report is structure-only: booleans + a count (no verdict, no content)', () => {
    const read = readAuthoringRun(attestedLog, card(['7'], 'MOVING'))
    expect(Object.keys(read).sort()).toEqual(['attested', 'cell', 'heldPendingCount'])
    expect(typeof read.cell).toBe('boolean')
    expect(typeof read.attested).toBe('boolean')
    expect(Number.isSafeInteger(read.heldPendingCount)).toBe(true)
  })
})

describe('the refusal is logged honestly (structure-only)', () => {
  it('a not-a-cell artifact produces the boot-refusal payload; a cell produces none', () => {
    const attestedLog = [gateX('attested', 'emergent')]
    const unattestedLog = [gateX('held-pending', 'mechanical')]

    // cell → no refusal.
    expect(bootRefusalPayload(readAuthoringRun(attestedLog, card([])), 's1')).toBeUndefined()

    // unattested → refusal.
    const unattested = bootRefusalPayload(readAuthoringRun(unattestedLog, card([])), 's1')!
    expect(Object.keys(unattested).sort()).toEqual(
      ['artifactRef', 'heldPendingCount', 'reason', 'source', 'state'],
    )
    expect(unattested).toEqual({
      artifactRef: 's1', reason: 'unattested', heldPendingCount: 0,
      state: 'mechanical', source: 'mechanical',
    })

    // attested-but-held → refusal (the count is carried, never content).
    const held = bootRefusalPayload(readAuthoringRun(attestedLog, card(['7', '8'])), 's2')!
    expect(held.reason).toBe('attested-but-held')
    expect(held.heldPendingCount).toBe(2)
    expect(held.artifactRef).toBe('s2')
    expect(held.state).toBe('mechanical')
    expect(held.source).toBe('mechanical')
  })
})
