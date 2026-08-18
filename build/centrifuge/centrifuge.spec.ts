/**
 * Centrifuge projection units: the exact verdict mechanics (DESIGN.md §7), the
 * six-element card fold (structure-only, no content), the corruption-count
 * derivations (PROPOSAL), the descent lineage reconstruction, and the
 * lineage link across a fork. Mirrors `session-projection/tests/registry.spec.ts`.
 */

import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import SessionStore from '@deepseek-ai/dsh-session'
import type { Session } from '@deepseek-ai/dsh-session'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import { computeVerdict, foldUnit, assemblyUnit } from '@deepseek-ai/dsh-session-projection-centrifuge'
import type { FractalAxis, FractalLineage } from '@deepseek-ai/dsh-session-projection-centrifuge/types'
import type { FractalCard } from '@deepseek-ai/dsh-session'

/** A human claim (`user/message` with a `user` source). */
function humanClaim(session: Session, text = 'hi'): void {
  session.append('user/message', createUserMessage({
    content: [{ type: 'text', text }],
    source: { kind: 'user' },
  }), { surfaceOp: 'append' })
}

/** A machine-injected message (`plugin` source). */
function pluginMessage(session: Session, text = 'evidence'): void {
  session.append('user/message', createUserMessage({
    content: [{ type: 'text', text }],
    source: { kind: 'plugin', plugin: 'test' },
  }), { surfaceOp: 'append' })
}

function gateX(session: Session, anchor: number, delta: number[] = []): void {
  session.append('fractal/gate-x', {
    gate: 'x', state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: anchor,
    field: { anchor }, delta,
  })
}

function gateB(session: Session, anchor: number, nextClaimRef = '', delta: number[] = []): void {
  session.append('fractal/gate-b', {
    gate: 'b', state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: anchor,
    artifactRef: anchor, nextAxis: { field: { anchor }, delta }, nextClaimRef,
  })
}

function gateY(session: Session, patternRef: number): void {
  session.append('fractal/gate-y', {
    gate: 'y', state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: 0, patternRef, echoes: [],
  })
}

async function harness(): Promise<{ ctx: Context; session: Session }> {
  const ctx = new Context()
  await ctx.plugin(SessionStore)
  await ctx.plugin(SessionProjectionRegistry)
  ctx.sessionProjections.register(foldUnit())
  ctx.sessionProjections.register(assemblyUnit())
  return { ctx, session: ctx.sessions.create() }
}

function card(values: Partial<Record<string, unknown>>): FractalCard {
  return values['fractal/fold'] as FractalCard
}

function lineage(values: Partial<Record<string, unknown>>): FractalLineage {
  return values['fractal/assembly'] as FractalLineage
}

describe('computeVerdict (DESIGN.md §7 — compute, do not enforce)', () => {
  const inherited: FractalAxis = { field: { mode: 'inherited', anchor: 1 }, delta: [] }
  const anchored: FractalAxis = { field: { mode: 'anchored', anchor: 2 }, delta: [] }
  const sameFieldOtherSurface: FractalAxis = { field: { mode: 'inherited', anchor: 1 }, delta: [5] }

  it('is null with no handoff or no declared axis', () => {
    expect(computeVerdict(null, inherited)).toBeNull()
    expect(computeVerdict(inherited, null)).toBeNull()
  })

  it('is MOVING iff the fields differ (delta never enters the MOVING test)', () => {
    expect(computeVerdict(inherited, anchored)).toBe('MOVING')
    expect(computeVerdict(inherited, { field: { mode: 'inherited', anchor: 1 }, delta: [1, 2, 3] })).not.toBe('MOVING')
  })

  it('is recast iff fields equal and surfaces (delta sets) equal', () => {
    expect(computeVerdict(inherited, { field: { mode: 'inherited', anchor: 1 }, delta: [] })).toBe('recast')
    // Set equality is order-insensitive.
    expect(computeVerdict(
      { field: { mode: 'inherited', anchor: 1 }, delta: [1, 2] },
      { field: { mode: 'inherited', anchor: 1 }, delta: [2, 1] },
    )).toBe('recast')
  })

  it('is STASIS iff fields equal and surfaces differ', () => {
    expect(computeVerdict(inherited, sameFieldOtherSurface)).toBe('STASIS')
  })
})

describe('fractal/fold — the six-element card, structure only', () => {
  it('serves the empty card before any gate', async () => {
    const { ctx, session } = await harness()
    const value = card(ctx.sessionProjections.snapshot(session).values)
    expect(value).toEqual({
      alphaThread: [],
      inf0Trajectory: [],
      sourceRatios: { emergent: 0, mechanical: 0 },
      corruption: { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 },
      verdict: null,
      held: [],
      honestLimit: 'Exact-pattern verdict — resonance is human.',
    })
  })

  it('accumulates the six elements over a human turn (no content anywhere)', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session)
    gateX(session, session.seq - 1) // claimRef = the claim seq
    gateY(session, 99)
    session.append('fractal/gate-z', { gate: 'z', state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: 0, resonanceRef: '' })
    session.append('fractal/gate-a', { gate: 'a', state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: 0, gradientRef: '' })
    gateB(session, session.seq - 1, 'the-next-question')
    session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    const value = card(ctx.sessionProjections.snapshot(session).values)
    expect(value.alphaThread).toEqual([99])
    expect(value.inf0Trajectory).toEqual(['the-next-question'])
    expect(value.sourceRatios.mechanical).toBe(5) // x, y, z, a, b all mechanical
    expect(value.sourceRatios.emergent).toBe(0)
    expect(value.verdict).toBeNull() // fresh start: no handoff
    expect(value.held).toEqual([])
    // Structure only: every field is a ref, count, or verdict — no text/content.
    expect(Object.keys(value).sort()).toEqual([
      'alphaThread', 'corruption', 'held', 'honestLimit', 'inf0Trajectory', 'sourceRatios', 'verdict',
    ])
  })

  it('derives the corruption count per the five codes (PROPOSAL)', async () => {
    const { ctx, session } = await harness()
    // L1: a machine-authored claim (plugin source) opens the turn.
    session.append('turn/start', { turn: 1 })
    pluginMessage(session, 'machine question')
    gateX(session, session.seq - 1)
    // L2: a non-claim plugin message = ghost-origination.
    pluginMessage(session, 'self evidence')
    // L3: a gate narrated as attested by the machine.
    session.append('fractal/gate-z', { gate: 'z', state: 'attested', source: 'mechanical', turnRef: 0, claimRef: 0, resonanceRef: '' })
    // L4 + V0: a full return with no tool call and an empty nextClaimRef.
    gateB(session, session.seq - 1, '')
    session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    const value = card(ctx.sessionProjections.snapshot(session).values)
    expect(value.corruption).toEqual({ L1: 1, L2: 1, L3: 1, L4: 1, V0: 1 })
  })
})

describe('fractal/assembly — descent lineage', () => {
  it('is a single claim for a fresh session', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session)
    gateX(session, session.seq - 1)
    const value = lineage(ctx.sessionProjections.snapshot(session).values)
    expect(value.depth).toBe(1)
    expect(value.lineage).toEqual([session.seq - 2])
  })

  it('links a fork child to its parent (lineage reference)', async () => {
    const { ctx, session } = await harness()
    // Parent: a full turn with a handoff out (gate-b).
    session.append('turn/start', { turn: 1 })
    humanClaim(session, 'parent question')
    const parentClaim = session.seq - 1
    gateX(session, parentClaim)
    gateB(session, parentClaim, '')
    session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    const parentValues = ctx.sessionProjections.snapshot(session).values
    const parentLineage = lineage(parentValues)
    expect(parentLineage.lineage).toEqual([parentClaim])

    // Child: fork the parent (seed = parent log + session/end-seed), then open
    // its own turn with its own claim.
    const child = ctx.sessions.fork(session)
    child.append('turn/start', { turn: 1 })
    humanClaim(child, 'child question')
    const childClaim = child.seq - 1
    gateX(child, childClaim)

    const childValues = ctx.sessionProjections.snapshot(child).values
    const childLineage = lineage(childValues)
    const childCard = card(childValues)

    // Lineage reference: the child's chain links to the parent's claim.
    expect(childLineage.depth).toBe(2)
    expect(childLineage.lineage).toEqual([parentClaim, childClaim])
    expect(childLineage.lineage[0]).toBe(parentLineage.lineage[0])
    // The fold read the parent's handoff (gate-b nextAxis) from the seed: the
    // child's declared field (own claim) drifted from the handed field (parent
    // claim), so the mechanical verdict is MOVING (compute, not enforce).
    expect(childCard.verdict).toBe('MOVING')
  })
})

describe('checkpoint rows (the disposal write the projection-cache calls)', () => {
  it('checkpoints the fold and assembly state as plain-JSON rows', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session)
    const claimSeq = session.seq - 1
    gateX(session, claimSeq)
    gateB(session, session.seq - 1, '')
    session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    const rows = ctx.sessionProjections.checkpoint(session)
    // The durable disposal write (`session/disposed` -> cache.write ->
    // registry.checkpoint) covers these rows at the live-to-cold moment.
    expect(rows['fractal/fold']?.ver).toBe(1)
    expect(rows['fractal/assembly']?.ver).toBe(1)
    expect(rows['fractal/fold']?.val).toBeTruthy()
    expect(rows['fractal/assembly']?.val).toEqual({ levels: [[claimSeq]] })
  })
})
