/**
 * The ∞0′ inheritance (build step D7): the byte-exact axis handoff from parent
 * to child. Covers:
 *   (a) fresh-start-anchored — a fresh log anchors at the claim seq, declares
 *       delta=[claimRef], mode absent, claimRef >= 0 (§7 never-empty);
 *   (b) seeded-inherits — a fork child declares the seed handoff field byte-exact
 *       and stays state 'mechanical' (step-5 behavior untouched);
 *   (c) the-unblock — a REAL fork descent computes STASIS (fields equal, surfaces
 *       differ), lands NO axis-moved, and the child's turn/end completes;
 *   (d) tamper-still-refuses — a seeded child declaring a DIFFERENT anchor still
 *       computes MOVING and step-4 enforcement fires (fail-closed arm);
 *   (e) turn-chain — turn 1 anchored; gate-b re-hands; turn 2 inherits turn 1's
 *       field and declares its own delta;
 *   (f) gate-b-rehand — gate-b hands the turn's DECLARED field/delta, never a
 *       fresh claimRef fabrication;
 *   (g) fold-unchanged — computeVerdict unit expectations (recast/STASIS/MOVING/
 *       null + mode handling);
 *   (h) structure-only — the new emissions carry refs/numbers only; the centrifuge
 *       invariant companion stays green.
 * Mirrors the fork-descent harness (subagent-fork-in-process/tests/
 * multi-subagent.spec.ts) and the step-4 axis / step-5 hold batteries.
 */

import { describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { SessionId } from '@deepseek-ai/dsh-session'
import type { Session, SessionEvent, FractalCard } from '@deepseek-ai/dsh-session'
import SessionStore from '@deepseek-ai/dsh-session'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import Centrifuge, { foldUnit, computeVerdict } from '@deepseek-ai/dsh-session-projection-centrifuge'
import * as CentrifugeInvariant from '@deepseek-ai/dsh-session-projection-centrifuge/invariant'
import { agentEvents, Inbox } from '@deepseek-ai/dsh-agent'
import type { Agent, AgentCancelCause } from '@deepseek-ai/dsh-agent'
import AgentLoop from '@deepseek-ai/dsh-agent-loop'
import { mountAgentLoopTestDependencies } from '@deepseek-ai/dsh-agent-loop-testkit'
import InvariantRegistry from '@deepseek-ai/dsh-invariants'
import SubagentRuntime, { type SubagentStartRequest } from '@deepseek-ai/dsh-subagent'
import * as Fork from '@deepseek-ai/dsh-subagent-fork-in-process'
import Enforcement, { AXIS_DRIFT_REASON } from '@deepseek-ai/dsh-session-axis-enforcement'
import { MockAdapter, textResponse } from '../../../core/agent-loop/tests/mock-adapter.ts'

function isGateX(e: SessionEvent): e is Extract<SessionEvent, { type: 'fractal/gate-x' }> {
  return e.type === 'fractal/gate-x'
}

function isGateB(e: SessionEvent): e is Extract<SessionEvent, { type: 'fractal/gate-b' }> {
  return e.type === 'fractal/gate-b'
}

function followup(agent: { followup(input: ReturnType<typeof createUserMessage>): void }, text: string): void {
  agent.followup(createUserMessage({
    content: [{ type: 'text', text }],
    source: { kind: 'user' },
  }))
}

/** A single fresh session through the real loop (no fork transport). */
async function singleParentHarness(...turns: string[]) {
  const ctx = new Context()
  await mountAgentLoopTestDependencies(ctx)
  await ctx.plugin(SessionProjectionRegistry)
  await ctx.plugin(Centrifuge)
  await ctx.plugin(AgentLoop, { agents: [] })
  ctx.llm.registerAdapter(['mock'], new MockAdapter(turns.map(text => textResponse(text))))
  const parent = ctx.agentLoop.create(SessionId('inh-parent'), { provider: 'mock', model: 'mock' })
  return { ctx, parent }
}

/** A parent + a seeded fork child through the real loop (subagent-fork-in-process). */
async function descentHarness() {
  const ctx = new Context()
  await mountAgentLoopTestDependencies(ctx)
  await ctx.plugin(SessionProjectionRegistry)
  await ctx.plugin(Centrifuge)
  await ctx.plugin(Enforcement)
  await ctx.plugin(AgentLoop, { agents: [] })
  await ctx.plugin(SubagentRuntime)
  await ctx.plugin(Fork, { providerName: 'fork' })
  ctx.llm.registerAdapter(['mock'], new MockAdapter([
    textResponse('parent turn one'),
    textResponse('child reply'),
  ]))
  const parent = ctx.agentLoop.create(SessionId('parent'), { provider: 'mock', model: 'mock' })
  return { ctx, parent }
}

function start(
  ctx: Context,
  provider: string,
  request: Omit<SubagentStartRequest, 'signal'> & { signal?: AbortSignal },
) {
  return ctx.subagents.start(provider, { signal: request.signal ?? new AbortController().signal, ...request })
}

// ---- hand-built harness for the tamper arm (mirrors axis-enforcement.spec.ts) ----

function humanClaim(session: Session, text = 'hi'): void {
  session.append('user/message', createUserMessage({
    content: [{ type: 'text', text }],
    source: { kind: 'user' },
  }), { surfaceOp: 'append' })
}

function gateX(session: Session, anchor: number, delta: number[] = []): void {
  session.append('fractal/gate-x', {
    gate: 'x', state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: anchor,
    field: { anchor }, delta,
  })
}

function gateB(session: Session, anchor: number, delta: number[] = []): void {
  session.append('fractal/gate-b', {
    gate: 'b', state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: anchor,
    artifactRef: anchor, nextAxis: { field: { anchor }, delta }, nextClaimRef: '',
  })
}

function stubAgent(session: Session, cancel: (cause: AgentCancelCause) => void): Agent {
  return {
    id: session.id,
    options: {},
    session,
    inbox: new Inbox(session, { inserted: () => {}, discarded: () => {}, claimed: () => {} }),
    status: 'idle',
    ctx: new Context(),
    send: () => {},
    followup: () => {},
    steer: () => ({ outcome: Promise.resolve({ status: 'rejected' as const }) }),
    inject: () => {},
    cancel,
    runMaintenance: task => task(new AbortController().signal),
    whenIdle: () => Promise.resolve(),
  }
}

async function listenerHarness(): Promise<Context> {
  const ctx = new Context()
  await ctx.plugin(SessionStore)
  await ctx.plugin(SessionProjectionRegistry)
  ctx.sessionProjections.register(foldUnit())
  await ctx.plugin(Enforcement)
  return ctx
}

function parentWithHandoff(ctx: Context): { parent: Session; parentClaim: number } {
  const parent = ctx.sessions.create()
  parent.append('turn/start', { turn: 1 })
  humanClaim(parent, 'parent question')
  const parentClaim = parent.seq - 1
  gateX(parent, parentClaim, [parentClaim])
  gateB(parent, parentClaim, [parentClaim])
  parent.append('turn/end', { turn: 1, reason: { kind: 'completed' } })
  return { parent, parentClaim }
}

describe('(a) fresh-start-anchored', () => {
  it('a fresh log anchors at the claim seq, declares delta=[claimRef], mode absent', async () => {
    const { parent } = await singleParentHarness('fresh turn')
    followup(parent, 'fresh question')
    await parent.whenIdle()

    const gateXEvent = parent.session.events.find(isGateX)
    expect(gateXEvent).toBeTruthy()
    expect(gateXEvent!.data.field.anchor).toBe(gateXEvent!.data.claimRef) // anchored at the claim's own seq
    expect(Object.hasOwn(gateXEvent!.data.field, 'mode')).toBe(false)     // mode absent at mechanical emission
    expect(gateXEvent!.data.delta).toEqual([gateXEvent!.data.claimRef])   // the fresh surface declaration
    expect(gateXEvent!.data.claimRef).toBeGreaterThanOrEqual(0)           // §7 never-empty property
    expect(gateXEvent!.data.state).toBe('held-pending')                   // step-5 fresh-start hold untouched
  })
})

describe('(b) seeded-inherits', () => {
  it('a fork child declares the seed handoff field byte-exact and stays mechanical', async () => {
    const { ctx, parent } = await descentHarness()
    followup(parent, 'parent question')
    await parent.whenIdle()

    const forkRun = await start(ctx, 'fork', { prompt: [{ type: 'text', text: 'fork task' }], parent })
    await forkRun.result
    const child = ctx.agents.get(forkRun.id)!

    const seedEndSeq = child.session.events.findLast(e => e.type === 'session/end-seed')?.seq ?? -1
    const seedHandoff = child.session.events.filter(isGateB).find(e => e.seq < seedEndSeq)
    const ownGateX = child.session.events.filter(isGateX).find(e => e.seq > seedEndSeq)
    expect(seedHandoff).toBeTruthy()
    expect(ownGateX).toBeTruthy()

    // Byte-exact: anchor equal, mode-absence equal, whole field equal.
    expect(ownGateX!.data.field.anchor).toBe(seedHandoff!.data.nextAxis.field.anchor)
    expect(Object.hasOwn(ownGateX!.data.field, 'mode')).toBe(Object.hasOwn(seedHandoff!.data.nextAxis.field, 'mode'))
    expect(ownGateX!.data.field).toEqual(seedHandoff!.data.nextAxis.field)
    expect(ownGateX!.data.state).toBe('mechanical') // seeded continuation → no fresh-start hold

    await forkRun.dispose()
  })
})

describe('(c) the-unblock — a real fork descent computes STASIS and completes', () => {
  it('fields equal, surfaces differ → STASIS; no axis-moved; turn/end completed', async () => {
    const { ctx, parent } = await descentHarness()
    followup(parent, 'parent question')
    await parent.whenIdle()

    const forkRun = await start(ctx, 'fork', { prompt: [{ type: 'text', text: 'fork task' }], parent })
    await forkRun.result
    const child = ctx.agents.get(forkRun.id)!

    // The fold verdict on the seeded child is STASIS (fields equal, deltas differ).
    const card = ctx.sessionProjections.snapshot(child.session).values['fractal/fold'] as FractalCard
    expect(card.verdict).toBe('STASIS')

    // No drift surface; the return was NOT refused.
    expect(child.session.events.some(e => e.type === 'fractal/axis-moved')).toBe(false)
    expect(child.session.events.some(e => e.type === 'turn/end' && e.data.reason.kind === 'aborted')).toBe(false)
    const turnEnd = child.session.events.findLast(e => e.type === 'turn/end')
    expect(turnEnd?.data.reason).toEqual({ kind: 'completed' })

    // The new surface's delta differs from the handoff delta (fields equal, surfaces differ).
    const seedEndSeq = child.session.events.findLast(e => e.type === 'session/end-seed')?.seq ?? -1
    const seedHandoff = child.session.events.filter(isGateB).find(e => e.seq < seedEndSeq)
    const ownGateX = child.session.events.filter(isGateX).find(e => e.seq > seedEndSeq)
    expect(ownGateX!.data.delta).not.toEqual(seedHandoff!.data.nextAxis.delta)

    await forkRun.dispose()
  })
})

describe('(d) tamper-still-refuses — the fail-closed arm', () => {
  it('a seeded child declaring a DIFFERENT anchor → MOVING → axis-moved + refusal', async () => {
    const ctx = await listenerHarness()
    const { parent } = parentWithHandoff(ctx)
    const child = ctx.sessions.fork(parent)
    child.append('turn/start', { turn: 1 })
    humanClaim(child, 'child question')
    const childClaim = child.seq - 1
    gateX(child, childClaim) // a DIFFERENT anchor than the parent's handoff

    const cancel = vi.fn<(cause: AgentCancelCause) => void>()
    const agent = stubAgent(child, cancel)
    await agentEvents(ctx, agent).serial('agent/turn-stopping', {
      turn: 1, signal: new AbortController().signal,
    })

    expect(child.events.some(e => e.type === 'fractal/axis-moved')).toBe(true)
    expect(cancel).toHaveBeenCalledWith({ kind: 'hook', reason: AXIS_DRIFT_REASON })
  })
})

describe('(e) turn-chain — inheritance across turns of one fresh session', () => {
  it('turn 1 anchored; gate-b re-hands; turn 2 inherits turn 1 field; turn 2 delta = its own claim', async () => {
    const { parent } = await singleParentHarness('turn one', 'turn two')
    followup(parent, 'first question')
    await parent.whenIdle()
    followup(parent, 'second question')
    await parent.whenIdle()

    const events = parent.session.events
    const turn1Start = events.find(e => e.type === 'turn/start')!.seq
    const turn2Start = events.findLast(e => e.type === 'turn/start')!.seq
    const gateX1 = events.filter(isGateX).find(e => e.seq > turn1Start && e.seq < turn2Start)!
    const gateB1 = events.filter(isGateB).find(e => e.seq > turn1Start && e.seq < turn2Start)!
    const gateX2 = events.filter(isGateX).find(e => e.seq > turn2Start)!
    const gateB2 = events.filter(isGateB).find(e => e.seq > turn2Start)!

    // Turn 1 anchored at its own claim, declares its own surface.
    expect(gateX1.data.field).toEqual({ anchor: gateX1.data.claimRef })
    expect(gateX1.data.delta).toEqual([gateX1.data.claimRef])
    // Turn 1's gate-b re-hands turn 1's declared field/delta.
    expect(gateB1.data.nextAxis.field).toEqual(gateX1.data.field)
    expect(gateB1.data.nextAxis.delta).toEqual(gateX1.data.delta)
    // Turn 2 inherits turn 1's field byte-exact; declares its own delta.
    expect(gateX2.data.field).toEqual(gateX1.data.field)
    expect(gateX2.data.delta).toEqual([gateX2.data.claimRef])
    // The step-5 fresh-start hold still fires per turn (session-level freshStart).
    expect(gateX2.data.state).toBe('held-pending')
    expect(gateB2.data.nextAxis.field).toEqual(gateX2.data.field)
  })
})

describe('(f) gate-b-rehand — never the claimRef fabrication', () => {
  it('gate-b hands the turn\'s DECLARED field/delta, not a fresh claimRef fabrication', async () => {
    const { parent } = await singleParentHarness('turn one', 'turn two')
    followup(parent, 'first question')
    await parent.whenIdle()
    followup(parent, 'second question')
    await parent.whenIdle()

    const events = parent.session.events
    const turn2Start = events.findLast(e => e.type === 'turn/start')!.seq
    const gateX2 = events.filter(isGateX).find(e => e.seq > turn2Start)!
    const gateB2 = events.filter(isGateB).find(e => e.seq > turn2Start)!

    // The re-hand is byte-equal to the turn's DECLARED field/delta.
    expect(gateB2.data.nextAxis.field).toEqual(gateX2.data.field)
    expect(gateB2.data.nextAxis.delta).toEqual(gateX2.data.delta)
    // Anti-fabrication: turn 2 INHERITED { anchor: claim1 }; the pre-D7 code
    // fabricated { anchor: claim2 } (turn 2's own claim). The re-hand must NOT
    // equal the turn's own claimRef anchor.
    expect(gateB2.data.nextAxis.field.anchor).not.toBe(gateB2.data.claimRef)
  })
})

describe('(g) fold-unchanged — computeVerdict unit expectations', () => {
  it('fields equal + surfaces equal → recast', () => {
    expect(computeVerdict(
      { field: { anchor: 5 }, delta: [1] },
      { field: { anchor: 5 }, delta: [1] },
    )).toBe('recast')
  })

  it('fields equal + surfaces differ → STASIS', () => {
    expect(computeVerdict(
      { field: { anchor: 5 }, delta: [1] },
      { field: { anchor: 5 }, delta: [2] },
    )).toBe('STASIS')
  })

  it('fields differ → MOVING', () => {
    expect(computeVerdict(
      { field: { anchor: 5 }, delta: [1] },
      { field: { anchor: 6 }, delta: [1] },
    )).toBe('MOVING')
  })

  it('null handoff → null', () => {
    expect(computeVerdict(null, { field: { anchor: 5 }, delta: [] })).toBeNull()
  })

  it('mode: absent == absent (anchor compare); differing mode → MOVING', () => {
    // Both mode-less → the comparison reduces to the anchor.
    expect(computeVerdict(
      { field: { anchor: 5 }, delta: [1] },
      { field: { anchor: 5 }, delta: [2] },
    )).toBe('STASIS')
    // Same anchor, different mode → MOVING (mode is part of the field).
    expect(computeVerdict(
      { field: { anchor: 5, mode: 'inherited' }, delta: [1] },
      { field: { anchor: 5, mode: 'anchored' }, delta: [1] },
    )).toBe('MOVING')
    // One side mode-less, the other mode-carrying → MOVING.
    expect(computeVerdict(
      { field: { anchor: 5 }, delta: [1] },
      { field: { anchor: 5, mode: 'inherited' }, delta: [1] },
    )).toBe('MOVING')
  })
})

describe('(h) structure-only — refs/numbers only; companions stay green', () => {
  it('gate-x/gate-b field+delta carry refs/numbers only (no content keys)', async () => {
    const { parent } = await singleParentHarness('fresh turn')
    followup(parent, 'fresh question')
    await parent.whenIdle()

    const gateXEvent = parent.session.events.find(isGateX)!
    const gateBEvent = parent.session.events.find(isGateB)!

    // gate-x: field = { anchor } only; delta = number[] of safe ints; exact key set.
    expect(Object.keys(gateXEvent.data.field).sort()).toEqual(['anchor'])
    expect(Number.isSafeInteger(gateXEvent.data.field.anchor)).toBe(true)
    expect(Array.isArray(gateXEvent.data.delta)).toBe(true)
    expect(gateXEvent.data.delta.every(Number.isSafeInteger)).toBe(true)
    expect(Object.keys(gateXEvent.data).sort()).toEqual(
      ['claimRef', 'delta', 'field', 'gate', 'source', 'state', 'turnRef'],
    )

    // gate-b: nextAxis = { field: { anchor }, delta: number[] }.
    expect(Object.keys(gateBEvent.data.nextAxis.field).sort()).toEqual(['anchor'])
    expect(Array.isArray(gateBEvent.data.nextAxis.delta)).toBe(true)
    expect(gateBEvent.data.nextAxis.delta.every(Number.isSafeInteger)).toBe(true)
  })

  it('the centrifuge invariant companion accepts a real D7 run (stays green)', async () => {
    const ctx = new Context()
    await mountAgentLoopTestDependencies(ctx)
    await ctx.plugin(InvariantRegistry, { enabled: true })
    await ctx.plugin(CentrifugeInvariant) // validates fractal/card + fractal/held-surface at write time
    await ctx.plugin(SessionProjectionRegistry)
    await ctx.plugin(Centrifuge)
    await ctx.plugin(AgentLoop, { agents: [] })
    ctx.llm.registerAdapter(['mock'], new MockAdapter([
      textResponse('turn one'),
      textResponse('turn two'),
    ]))
    const parent = ctx.agentLoop.create(SessionId('inh-invariant'), { provider: 'mock', model: 'mock' })

    followup(parent, 'first question')
    await parent.whenIdle()
    followup(parent, 'second question')
    await parent.whenIdle()

    // Both turns completed and emitted card (+ held-surface on turn 2) without
    // an invariant refusal — the companions accept the D7-era emissions.
    expect(parent.session.events.some(e => e.type === 'turn/end' && e.data.reason.kind === 'aborted')).toBe(false)
    expect(parent.session.events.findLast(e => e.type === 'turn/end')?.data.reason).toEqual({ kind: 'completed' })
    expect(parent.session.events.some(e => e.type === 'fractal/card')).toBe(true)
    expect(parent.session.events.some(e => e.type === 'fractal/held-surface')).toBe(true)
  })
})
