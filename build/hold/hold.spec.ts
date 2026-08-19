/**
 * The hold doctrine's ledger (build step 5): enter on `held-pending`, the single
 * close rule (a `'attested'` gate-x in a human-claim turn), the dominated marking
 * (the movement rule as an invariant), the L3 scope-update (held-pending does NOT
 * count L3; attested still does), and checkpoint/restore survival (reload +
 * detach). Mirrors `centrifuge.spec.ts`.
 */

import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import SessionStore from '@deepseek-ai/dsh-session'
import type { Session } from '@deepseek-ai/dsh-session'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import { foldUnit, assemblyUnit } from '@deepseek-ai/dsh-session-projection-centrifuge'
import type { FractalCard } from '@deepseek-ai/dsh-session'

function humanClaim(session: Session, text = 'hi'): void {
  session.append('user/message', createUserMessage({
    content: [{ type: 'text', text }],
    source: { kind: 'user' },
  }), { surfaceOp: 'append' })
}

function pluginClaim(session: Session, text = 'machine question'): void {
  session.append('user/message', createUserMessage({
    content: [{ type: 'text', text }],
    source: { kind: 'plugin', plugin: 'test' },
  }), { surfaceOp: 'append' })
}

function gateX(
  session: Session,
  anchor: number,
  state: 'attested' | 'held-pending' | 'mechanical' = 'mechanical',
  delta: number[] = [],
): void {
  session.append('fractal/gate-x', {
    gate: 'x', state, source: 'mechanical', turnRef: 0, claimRef: anchor,
    field: { anchor }, delta,
  })
}

function gateB(session: Session, anchor: number, nextClaimRef = '', delta: number[] = []): void {
  session.append('fractal/gate-b', {
    gate: 'b', state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: anchor,
    artifactRef: anchor, nextAxis: { field: { anchor }, delta }, nextClaimRef,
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

/** A parent with one completed turn whose gate-b hands off `parentClaim`. */
function parentWithHandoff(ctx: Context): { parent: Session; parentClaim: number } {
  const parent = ctx.sessions.create()
  parent.append('turn/start', { turn: 1 })
  humanClaim(parent, 'parent question')
  const parentClaim = parent.seq - 1
  gateX(parent, parentClaim)
  gateB(parent, parentClaim, '')
  parent.append('turn/end', { turn: 1, reason: { kind: 'completed' } })
  return { parent, parentClaim }
}

describe('the hold ledger — enter on held-pending + the L3 scope-update', () => {
  it('a fresh-start hold enters the ledger, carries the ref, and does NOT count L3', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session, 'fresh question')
    const claim = session.seq - 1
    gateX(session, claim, 'held-pending')
    gateB(session, claim, '')
    session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    const value = card(ctx.sessionProjections.snapshot(session).values)
    expect(value.held).toEqual([String(claim)])  // the ledger's ref rides the card
    expect(value.corruption.L3).toBe(0)          // held-pending is NOT false authority
    expect(value.verdict).toBeNull()             // fresh start: no handoff
  })

  it('a machine-emitted attested gate STILL counts L3 (the scope-updated predicate)', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session, 'hi')
    const claim = session.seq - 1
    gateX(session, claim, 'attested')  // the machine narrating certification it lacks
    const value = card(ctx.sessionProjections.snapshot(session).values)
    expect(value.corruption.L3).toBe(1)
  })
})

describe('the close rule — the ONLY close path', () => {
  it('closes a hold on an attested gate-x in a human-claim turn', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session, 'fresh')
    const claim1 = session.seq - 1
    gateX(session, claim1, 'held-pending')
    session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    session.append('turn/start', { turn: 2 })
    humanClaim(session, 'I attest it')
    const claim2 = session.seq - 1
    gateX(session, claim2, 'attested')   // the human's attestation of the held gate
    session.append('turn/end', { turn: 2, reason: { kind: 'completed' } })

    const value = card(ctx.sessionProjections.snapshot(session).values)
    expect(value.held).toEqual([])        // the hold closed (removed from the ledger)
  })

  it('does NOT close on an attested gate-x in a machine-claim turn', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session, 'fresh')
    const claim1 = session.seq - 1
    gateX(session, claim1, 'held-pending')
    session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    session.append('turn/start', { turn: 2 })
    pluginClaim(session, 'machine question')   // claimIsHuman === false
    const claim2 = session.seq - 1
    gateX(session, claim2, 'attested')
    session.append('turn/end', { turn: 2, reason: { kind: 'completed' } })

    const value = card(ctx.sessionProjections.snapshot(session).values)
    expect(value.held).toEqual([String(claim1)])   // still open
  })

  it('a held-pending or mechanical gate-x never closes a hold', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session, 'fresh')
    const claim1 = session.seq - 1
    gateX(session, claim1, 'held-pending')
    session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    session.append('turn/start', { turn: 2 })
    humanClaim(session, 'second')
    const claim2 = session.seq - 1
    gateX(session, claim2, 'held-pending')   // machine-proposed, not attested
    session.append('turn/end', { turn: 2, reason: { kind: 'completed' } })

    const value = card(ctx.sessionProjections.snapshot(session).values)
    expect(value.held).toEqual([String(claim1), String(claim2)])   // both still open
  })
})

describe('the movement rule — dominated marking, as an invariant', () => {
  it('marks a MOVING-class entry never-coverable at entry', async () => {
    const { ctx } = await harness()
    const { parent } = parentWithHandoff(ctx)
    const child = ctx.sessions.fork(parent)
    child.append('turn/start', { turn: 1 })
    humanClaim(child, 'child question')
    const childClaim = child.seq - 1
    gateX(child, childClaim, 'held-pending')   // drifts from the parent handoff

    const value = card(ctx.sessionProjections.snapshot(child).values)
    expect(value.verdict).toBe('MOVING')
    expect(value.held).toEqual([String(childClaim)])   // still surfaced

    const foldVal = ctx.sessionProjections.checkpoint(child)['fractal/fold']?.val as
      { held: Array<{ ref: string; class: unknown; coverable: boolean }> } | undefined
    expect(foldVal?.held[0]).toMatchObject({ ref: String(childClaim), class: 'MOVING', coverable: false })
  })

  it('dominates a held entry whose fold verdict later computes MOVING, and stays surfaced', async () => {
    const { ctx } = await harness()
    // Parent: a fresh-start hold (class null, coverable true).
    const parent = ctx.sessions.create()
    parent.append('turn/start', { turn: 1 })
    humanClaim(parent, 'fresh parent')
    const parentClaim = parent.seq - 1
    gateX(parent, parentClaim, 'held-pending')
    gateB(parent, parentClaim, '')
    parent.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    // Child: forks the parent (seed re-folds the hold), then drifts → MOVING.
    const child = ctx.sessions.fork(parent)
    child.append('turn/start', { turn: 1 })
    humanClaim(child, 'child question')
    const childClaim = child.seq - 1
    gateX(child, childClaim, 'mechanical')

    const foldVal = ctx.sessionProjections.checkpoint(child)['fractal/fold']?.val as
      { held: Array<{ ref: string; class: unknown; coverable: boolean }> } | undefined
    expect(foldVal?.held.map(entry => entry.ref)).toEqual([String(parentClaim)])   // the inherited hold
    expect(foldVal?.held[0]?.class).toBeNull()      // class-at-hold-time: fresh, no handoff
    expect(foldVal?.held[0]?.coverable).toBe(false) // dominated by the child's drift, stays surfaced
    // The child's own gate-x (mechanical) added NO ledger entry of its own.
    expect(foldVal?.held.map(entry => entry.ref)).not.toContain(String(childClaim))
  })

  it('STASIS-class stays the coverable class', async () => {
    const { ctx } = await harness()
    const { parent, parentClaim } = parentWithHandoff(ctx)
    const child = ctx.sessions.fork(parent)
    child.append('turn/start', { turn: 1 })
    humanClaim(child, 'child question')
    gateX(child, parentClaim, 'held-pending', [7])   // same anchor, different delta → STASIS

    const foldVal = ctx.sessionProjections.checkpoint(child)['fractal/fold']?.val as
      { held: Array<{ ref: string; class: unknown; coverable: boolean }> } | undefined
    expect(foldVal?.held[0]).toMatchObject({ ref: String(parentClaim), class: 'STASIS', coverable: true })
  })
})

describe('checkpoint survival — reload + detach', () => {
  it('(c) the turn/end checkpoint carries the ledger; restore reconstructs the open holds', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session, 'fresh')
    const claim = session.seq - 1
    gateX(session, claim, 'held-pending')
    gateB(session, claim, '')
    session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    const checkpoint = ctx.sessionProjections.checkpoint(session)
    const foldVal = checkpoint['fractal/fold']?.val as { held: Array<{ ref: string }> } | undefined
    expect(foldVal?.held.map(entry => entry.ref)).toEqual([String(claim)])

    // Re-initialize from the checkpoint (the projection-cache restore recipe).
    const restored = ctx.sessionProjections.restore(checkpoint, session.events, 0)
    expect((restored.snapshot.values['fractal/fold'] as FractalCard).held).toEqual([String(claim)])

    // The ledger is LOG-DERIVED too: a fresh refold (empty checkpoint) reaches the same refs.
    const refolded = ctx.sessionProjections.restore({}, session.events, 0)
    expect((refolded.snapshot.values['fractal/fold'] as FractalCard).held).toEqual([String(claim)])
  })

  it('(d) the detach durable row carries the ledger as plain JSON (structure-only)', async () => {
    const { ctx, session } = await harness()
    session.append('turn/start', { turn: 1 })
    humanClaim(session, 'fresh')
    const claim = session.seq - 1
    gateX(session, claim, 'held-pending')
    gateB(session, claim, '')
    session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })

    const rows = ctx.sessionProjections.checkpoint(session)   // what flushSoft→write→checkpoint persists
    const foldRow = rows['fractal/fold']
    expect(foldRow?.ver).toBe(2)   // stateVersion bumped (A14: held shape changed)

    // The durable form is a detached structured clone (plain JSON) — serializable.
    const val = JSON.parse(JSON.stringify(foldRow?.val)) as { held: Array<Record<string, unknown>> }
    expect(val.held).toHaveLength(1)
    expect(val.held[0]).toEqual({ ref: String(claim), gate: 'x', class: null, coverable: true })
  })
})
