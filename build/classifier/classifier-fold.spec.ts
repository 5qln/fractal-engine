/**
 * The classifier's FOLD side (build step 6): the per-ref close rule and the
 * L3-honesty of the human-word closure. Covers:
 *   (c) L3-honesty — the human-word closure (`source: 'emergent'` +
 *       `state: 'attested'`) does NOT increment L3; a machine-attested gate
 *       (`source: 'mechanical'` + `state: 'attested'`) still DOES.
 *   (b) correction-targets-ref (fold) — a correction targeting ONE open
 *       HeldEntry.ref closes EXACTLY that entry; a target-less attested gate
 *       keeps the step-5 gate-matching close.
 *   (e) mode-marking (fold) — the confirmed field's mode propagates through
 *       computeVerdict (STASIS when both sides carry it; MOVING when a mode-less
 *       side meets a mode-carrying side; the 'inherited' arm is symmetric).
 * Mirrors `hold.spec.ts` (hand-built fold events over the centrifuge registry).
 */

import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import SessionStore from '@deepseek-ai/dsh-session'
import type { Session } from '@deepseek-ai/dsh-session'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import { foldUnit, assemblyUnit, computeVerdict } from '@deepseek-ai/dsh-session-projection-centrifuge'
import type { FractalCard } from '@deepseek-ai/dsh-session'

function humanClaim(session: Session, text = 'hi'): void {
  session.append('user/message', createUserMessage({
    content: [{ type: 'text', text }],
    source: { kind: 'user' },
  }), { surfaceOp: 'append' })
}

interface GateXExtra {
  source?: 'emergent' | 'mechanical'
  targetRef?: string
  mode?: 'inherited' | 'anchored'
}

function gateX(
  session: Session,
  anchor: number,
  state: 'attested' | 'held-pending' | 'mechanical' = 'mechanical',
  delta: number[] = [],
  extra: GateXExtra = {},
): void {
  session.append('fractal/gate-x', {
    gate: 'x', state, source: extra.source ?? 'mechanical', turnRef: 0, claimRef: anchor,
    field: { ...(extra.mode === undefined ? {} : { mode: extra.mode }), anchor },
    delta,
    ...(extra.targetRef === undefined ? {} : { targetRef: extra.targetRef }),
  })
}

function gateB(session: Session, anchor: number, delta: number[] = [], mode?: 'inherited' | 'anchored'): void {
  session.append('fractal/gate-b', {
    gate: 'b', state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: anchor,
    artifactRef: anchor, nextAxis: { field: { ...(mode === undefined ? {} : { mode }), anchor }, delta }, nextClaimRef: '',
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

describe('(c) L3-honesty — the human-word closure is not false authority', () => {
  it('a `source: emergent` + `state: attested` closure does NOT increment L3 and closes the target', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session, 'fresh question')
    const claim1 = session.seq - 1
    gateX(session, claim1, 'held-pending')
    gateB(session, claim1)
    session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    session.append('turn/start', { turn: 2 })
    humanClaim(session, 'I attest it')
    const claim2 = session.seq - 1
    gateX(session, claim2, 'attested', [], { source: 'emergent', targetRef: String(claim1), mode: 'anchored' })
    session.append('turn/end', { turn: 2, reason: { kind: 'completed' } })

    const value = card(ctx.sessionProjections.snapshot(session).values)
    expect(value.held).toEqual([])        // the closure closed the targeted ref
    expect(value.corruption.L3).toBe(0)   // the emergent closure is NOT false authority
  })

  it('a machine-emitted attested gate STILL increments L3 (source mechanical)', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session, 'hi')
    const claim = session.seq - 1
    gateX(session, claim, 'attested')  // source 'mechanical' + state 'attested'
    const value = card(ctx.sessionProjections.snapshot(session).values)
    expect(value.corruption.L3).toBe(1)   // the false-authority arm stays load-bearing
  })
})

describe('(b) correction-targets-ref — the per-ref close', () => {
  it('a correction targeting ONE open ref closes EXACTLY that entry (the other stays open)', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session, 'q1')
    const claim1 = session.seq - 1
    gateX(session, claim1, 'held-pending')
    session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    session.append('turn/start', { turn: 2 })
    humanClaim(session, 'q2')
    const claim2 = session.seq - 1
    gateX(session, claim2, 'held-pending')
    session.append('turn/end', { turn: 2, reason: { kind: 'completed' } })

    session.append('turn/start', { turn: 3 })
    humanClaim(session, 'correct q1')
    const claim3 = session.seq - 1
    gateX(session, claim3, 'attested', [], { source: 'emergent', targetRef: String(claim1) })
    session.append('turn/end', { turn: 3, reason: { kind: 'completed' } })

    const value = card(ctx.sessionProjections.snapshot(session).values)
    expect(value.held).toEqual([String(claim2)])   // claim1 closed, claim2 stays open
  })

  it('a target-less attested gate keeps the step-5 gate-matching close (closes all)', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session, 'q1')
    const claim1 = session.seq - 1
    gateX(session, claim1, 'held-pending')
    session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    session.append('turn/start', { turn: 2 })
    humanClaim(session, 'q2')
    const claim2 = session.seq - 1
    gateX(session, claim2, 'held-pending')
    session.append('turn/end', { turn: 2, reason: { kind: 'completed' } })

    session.append('turn/start', { turn: 3 })
    humanClaim(session, 'attest all')
    const claim3 = session.seq - 1
    gateX(session, claim3, 'attested')   // no targetRef → step-5 close-all
    session.append('turn/end', { turn: 3, reason: { kind: 'completed' } })

    const value = card(ctx.sessionProjections.snapshot(session).values)
    expect(value.held).toEqual([])
  })
})

describe('(e) mode-marking (fold) — the verdict interplay', () => {
  it('a confirmed field (mode anchored) computes STASIS across the descent', () => {
    expect(computeVerdict(
      { field: { anchor: 5, mode: 'anchored' }, delta: [1] },
      { field: { anchor: 5, mode: 'anchored' }, delta: [2] },
    )).toBe('STASIS')   // both sides carry the mode → fields equal → STASIS
  })

  it('a mode-carrying side versus a mode-less side computes MOVING (the fail-closed arm)', () => {
    expect(computeVerdict(
      { field: { anchor: 5, mode: 'anchored' }, delta: [1] },
      { field: { anchor: 5 }, delta: [2] },
    )).toBe('MOVING')   // 'anchored' vs undefined → fields differ
  })

  it('the inherited arm is symmetric', () => {
    expect(computeVerdict(
      { field: { anchor: 5, mode: 'inherited' }, delta: [1] },
      { field: { anchor: 5, mode: 'inherited' }, delta: [2] },
    )).toBe('STASIS')
  })

  it('a confirmed INHERITED declaration closes per-ref, L3 stays 0', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session, 'continuation')
    const claim1 = session.seq - 1
    gateX(session, claim1, 'held-pending', [], { mode: 'inherited' })   // hand-crafted inherited hold
    session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    session.append('turn/start', { turn: 2 })
    humanClaim(session, 'confirm the continuation')
    const claim2 = session.seq - 1
    gateX(session, claim2, 'attested', [], { source: 'emergent', targetRef: String(claim1), mode: 'inherited' })
    session.append('turn/end', { turn: 2, reason: { kind: 'completed' } })

    const value = card(ctx.sessionProjections.snapshot(session).values)
    expect(value.held).toEqual([])
    expect(value.corruption.L3).toBe(0)
  })
})
