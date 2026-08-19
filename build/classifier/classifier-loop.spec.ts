/**
 * The classifier's LOOP-DRIVER side (build step 6): the three classes, the
 * correction closure, the re-open at S, the mode marking, and the
 * hold-vs-inherited refinement. Covers:
 *   (a) classify-question — a human question → `fractal/classify` class
 *       'question', logged; the turn proceeds normally (never gating).
 *   (b) correction-targets-ref — a human correction targeting an open held ref R
 *       records the attested closure (`state: 'attested'`, `source: 'emergent'`,
 *       `targetRef: R`) and the fold closes EXACTLY R (L3 stays 0).
 *   (d) reopen-at-S — the corrected turn proceeds with the corrected claim as
 *       the new input (full gate chain, turn completes).
 *   (e) mode-marking (live) — the confirmation records `mode: 'anchored'`; the
 *       re-hand carries it; a fork child inherits it byte-exact → STASIS.
 *   (f) hold-refinement — fresh turn 1 holds; fresh turn 2+ does NOT hold; a
 *       seeded first turn does NOT hold; the open turn-1 hold still surfaces.
 *   (g) continuation-class — a continuation (turn 2 inherits) → class
 *       'continuation' (the mechanical distinction from question).
 *   (i) companions-stay-green — a real correction run under the mounted
 *       invariant companions completes without refusal.
 * Mirrors `hold-loop.spec.ts` and `inheritance.spec.ts` (real ReactLoopAgent).
 */

import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { SessionId } from '@deepseek-ai/dsh-session'
import type { FractalCard, SessionEvent } from '@deepseek-ai/dsh-session'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import Centrifuge from '@deepseek-ai/dsh-session-projection-centrifuge'
import * as CentrifugeInvariant from '@deepseek-ai/dsh-session-projection-centrifuge/invariant'
import AgentLoop from '@deepseek-ai/dsh-agent-loop'
import { mountAgentLoopTestDependencies } from '@deepseek-ai/dsh-agent-loop-testkit'
import InvariantRegistry from '@deepseek-ai/dsh-invariants'
import SubagentRuntime, { type SubagentStartRequest } from '@deepseek-ai/dsh-subagent'
import * as Fork from '@deepseek-ai/dsh-subagent-fork-in-process'
import Enforcement from '@deepseek-ai/dsh-session-axis-enforcement'
import { MockAdapter, textResponse } from '../../../core/agent-loop/tests/mock-adapter.ts'

function isGateX(e: SessionEvent): e is Extract<SessionEvent, { type: 'fractal/gate-x' }> {
  return e.type === 'fractal/gate-x'
}

function isGateB(e: SessionEvent): e is Extract<SessionEvent, { type: 'fractal/gate-b' }> {
  return e.type === 'fractal/gate-b'
}

function isClassify(e: SessionEvent): e is Extract<SessionEvent, { type: 'fractal/classify' }> {
  return e.type === 'fractal/classify'
}

function isHeldSurface(e: SessionEvent): e is Extract<SessionEvent, { type: 'fractal/held-surface' }> {
  return e.type === 'fractal/held-surface'
}

function followup(agent: { followup(input: ReturnType<typeof createUserMessage>): void }, text: string): void {
  agent.followup(createUserMessage({
    content: [{ type: 'text', text }],
    source: { kind: 'user' },
  }))
}

/** A human correction targeting a specific held ref (the relay contract). */
function correct(agent: { followup(input: ReturnType<typeof createUserMessage>): void }, ref: string, text: string): void {
  agent.followup(createUserMessage({
    content: [{ type: 'text', text }],
    source: { kind: 'user', correctingRef: ref },
  }))
}

/** A single fresh session through the real loop (no fork transport). */
async function loopHarness(...responses: string[]) {
  const ctx = new Context()
  await mountAgentLoopTestDependencies(ctx)
  await ctx.plugin(SessionProjectionRegistry)
  await ctx.plugin(Centrifuge)
  await ctx.plugin(AgentLoop, { agents: [] })
  ctx.llm.registerAdapter(['mock'], new MockAdapter(responses.map(text => textResponse(text))))
  const parent = ctx.agentLoop.create(SessionId('cls-parent'), { provider: 'mock', model: 'mock' })
  return { ctx, parent }
}

/** A parent + a seeded fork child through the real loop (with enforcement). */
async function descentHarness(parentResponses: string[]) {
  const ctx = new Context()
  await mountAgentLoopTestDependencies(ctx)
  await ctx.plugin(SessionProjectionRegistry)
  await ctx.plugin(Centrifuge)
  await ctx.plugin(Enforcement)
  await ctx.plugin(AgentLoop, { agents: [] })
  await ctx.plugin(SubagentRuntime)
  await ctx.plugin(Fork, { providerName: 'fork' })
  ctx.llm.registerAdapter(['mock'], new MockAdapter([...parentResponses, 'child reply'].map(text => textResponse(text))))
  const parent = ctx.agentLoop.create(SessionId('cls-desc-parent'), { provider: 'mock', model: 'mock' })
  return { ctx, parent }
}

function start(
  ctx: Context,
  provider: string,
  request: Omit<SubagentStartRequest, 'signal'> & { signal?: AbortSignal },
) {
  return ctx.subagents.start(provider, { signal: request.signal ?? new AbortController().signal, ...request })
}

describe('(a) classify-question', () => {
  it('a human question → class question, logged; the turn proceeds normally (never gating)', async () => {
    const { ctx, parent } = await loopHarness('turn one')
    followup(parent, 'a question')
    await parent.whenIdle()

    const classify = parent.session.events.find(isClassify)
    expect(classify).toBeTruthy()
    expect(classify!.data.class).toBe('question')
    expect(classify!.data.targetRef).toBeUndefined()   // no target on a question

    // Never gating: the gate-x is still held-pending (question → anchored holds),
    // and the turn completed normally.
    const gateX = parent.session.events.find(isGateX)
    expect(gateX?.data.state).toBe('held-pending')
    expect(parent.session.events.findLast(e => e.type === 'turn/end')?.data.reason).toEqual({ kind: 'completed' })
    expect(ctx.sessionProjections.snapshot(parent.session).values['fractal/fold']).toBeTruthy()
  })
})

describe('(b) correction-targets-ref', () => {
  it('a correction targeting an open held ref records the closure; the fold closes EXACTLY that ref', async () => {
    const { ctx, parent } = await loopHarness('turn one', 'turn two')
    followup(parent, 'first question')
    await parent.whenIdle()

    const gateX1 = parent.session.events.find(isGateX)!
    expect(gateX1.data.state).toBe('held-pending')   // turn 1 anchored → holds
    const ref = String(gateX1.data.claimRef)

    correct(parent, ref, 'I attest that held gate')
    await parent.whenIdle()

    const turn2Start = parent.session.events.findLast(e => e.type === 'turn/start')!.seq
    const classify = parent.session.events.filter(isClassify).find(e => e.seq > turn2Start)!
    expect(classify.data.class).toBe('correction')
    expect(classify.data.targetRef).toBe(ref)

    // The closure gate-x of the correction turn.
    const gateX2 = parent.session.events.filter(isGateX).find(e => e.seq > turn2Start)!
    expect(gateX2.data.state).toBe('attested')
    expect(gateX2.data.source).toBe('emergent')
    expect(gateX2.data.targetRef).toBe(ref)

    // The fold closed exactly ref (the only open hold); L3 stayed 0.
    const card = ctx.sessionProjections.snapshot(parent.session).values['fractal/fold'] as FractalCard
    expect(card.held).toEqual([])
    expect(card.corruption.L3).toBe(0)
  })
})

describe('(d) reopen-at-S', () => {
  it('the corrected turn proceeds with the corrected claim as the new input', async () => {
    const { parent } = await loopHarness('turn one', 'turn two')
    followup(parent, 'first question')
    await parent.whenIdle()
    const ref = String(parent.session.events.find(isGateX)!.data.claimRef)

    correct(parent, ref, 'the correction reopens the cycle at that S')
    await parent.whenIdle()

    const events = parent.session.events
    const turn2Start = events.findLast(e => e.type === 'turn/start')!.seq
    const gateX2 = events.filter(isGateX).find(e => e.seq > turn2Start)!

    // The correction is the NEW claim: its own claimRef, a fresh surface delta.
    expect(gateX2.data.claimRef).not.toBe(Number(ref))
    expect(gateX2.data.delta).toEqual([gateX2.data.claimRef])
    // The full gate chain ran on the corrected input (x→y→z→a→b), turn completed.
    expect(events.some(e => e.type === 'fractal/gate-y' && e.seq > turn2Start)).toBe(true)
    expect(events.some(e => e.type === 'fractal/gate-z' && e.seq > turn2Start)).toBe(true)
    expect(events.some(e => e.type === 'fractal/gate-a' && e.seq > turn2Start)).toBe(true)
    expect(events.some(e => e.type === 'fractal/gate-b' && e.seq > turn2Start)).toBe(true)
    expect(events.findLast(e => e.type === 'turn/end')?.data.reason).toEqual({ kind: 'completed' })
  })
})

describe('(e) mode-marking (live)', () => {
  it('the confirmation records mode anchored; it propagates through the re-hand to a STASIS descent', async () => {
    const { ctx, parent } = await descentHarness(['parent turn one', 'parent turn two'])
    followup(parent, 'first question')
    await parent.whenIdle()
    const ref = String(parent.session.events.find(isGateX)!.data.claimRef)

    correct(parent, ref, 'I attest the fresh declaration')
    await parent.whenIdle()

    const turn2Start = parent.session.events.findLast(e => e.type === 'turn/start')!.seq
    const gateX2 = parent.session.events.filter(isGateX).find(e => e.seq > turn2Start)!
    expect(gateX2.data.field.mode).toBe('anchored')   // the human's confirmation mark

    // The re-hand carries the marked field.
    const gateB2 = parent.session.events.filter(isGateB).find(e => e.seq > turn2Start)!
    expect(gateB2.data.nextAxis.field.mode).toBe('anchored')

    // The next descent inherits the mode byte-exact → STASIS.
    const forkRun = await start(ctx, 'fork', { prompt: [{ type: 'text', text: 'fork task' }], parent })
    await forkRun.result
    const child = ctx.agents.get(forkRun.id)!
    const card = ctx.sessionProjections.snapshot(child.session).values['fractal/fold'] as FractalCard
    expect(card.verdict).toBe('STASIS')

    await forkRun.dispose()
  })
})

describe('(f) hold-refinement', () => {
  it('fresh turn 1 holds (anchored); fresh turn 2+ does NOT hold (inherited); turn-1 hold still surfaces', async () => {
    const { parent } = await loopHarness('turn one', 'turn two')
    followup(parent, 'first question')
    await parent.whenIdle()
    followup(parent, 'second question')
    await parent.whenIdle()

    const events = parent.session.events
    const turn1Start = events.find(e => e.type === 'turn/start')!.seq
    const turn2Start = events.findLast(e => e.type === 'turn/start')!.seq
    const gateX1 = events.filter(isGateX).find(e => e.seq > turn1Start && e.seq < turn2Start)!
    const gateX2 = events.filter(isGateX).find(e => e.seq > turn2Start)!

    expect(gateX1.data.state).toBe('held-pending')   // anchored → holds
    expect(gateX2.data.state).toBe('mechanical')      // inherited → no hold

    // The open turn-1 hold still surfaces at turn 2, before the new gate-x.
    const surface = events.filter(isHeldSurface).find(e => e.seq > turn2Start)!
    expect(surface.seq).toBeLessThan(gateX2.seq)
    expect(surface.data.held).toEqual([String(gateX1.data.claimRef)])
  })

  it('a seeded first turn does NOT hold (inherited, mechanical)', async () => {
    const { ctx, parent } = await descentHarness(['parent question'])
    followup(parent, 'parent question')
    await parent.whenIdle()

    const forkRun = await start(ctx, 'fork', { prompt: [{ type: 'text', text: 'fork task' }], parent })
    await forkRun.result
    const child = ctx.agents.get(forkRun.id)!

    const seedEndSeq = child.session.events.findLast(e => e.type === 'session/end-seed')?.seq ?? -1
    const ownGateX = child.session.events.filter(isGateX).find(e => e.seq > seedEndSeq)!
    expect(ownGateX.data.state).toBe('mechanical')   // inherited axis → no fresh-start hold

    await forkRun.dispose()
  })
})

describe('(g) continuation-class', () => {
  it('a continuation (turn 2 inherits) is classified continuation', async () => {
    const { parent } = await loopHarness('turn one', 'turn two')
    followup(parent, 'first question')
    await parent.whenIdle()
    followup(parent, 'second question')
    await parent.whenIdle()

    const turn2Start = parent.session.events.findLast(e => e.type === 'turn/start')!.seq
    const classify2 = parent.session.events.filter(isClassify).find(e => e.seq > turn2Start)!
    expect(classify2.data.class).toBe('continuation')
    expect(classify2.data.targetRef).toBeUndefined()
    // The mechanical distinction from question: turn 2 has a parent handoff
    // (turn 1's gate-b) → inherited → continuation (turn 1 was anchored → question).
    const classify1 = parent.session.events.filter(isClassify).find(e => e.seq < turn2Start)!
    expect(classify1.data.class).toBe('question')
  })
})

describe('(i) companions-stay-green', () => {
  it('a real correction run under the mounted invariant companions completes without refusal', async () => {
    const ctx = new Context()
    await mountAgentLoopTestDependencies(ctx)
    await ctx.plugin(InvariantRegistry, { enabled: true })
    await ctx.plugin(CentrifugeInvariant)   // validates fractal/card + held-surface + classify
    await ctx.plugin(SessionProjectionRegistry)
    await ctx.plugin(Centrifuge)
    await ctx.plugin(AgentLoop, { agents: [] })
    ctx.llm.registerAdapter(['mock'], new MockAdapter([
      textResponse('turn one'),
      textResponse('turn two'),
    ]))
    const parent = ctx.agentLoop.create(SessionId('cls-invariant'), { provider: 'mock', model: 'mock' })

    followup(parent, 'first question')
    await parent.whenIdle()
    const ref = String(parent.session.events.find(isGateX)!.data.claimRef)
    correct(parent, ref, 'I attest it')
    await parent.whenIdle()

    // No invariant refusal: the turn ended completed, the card + classify + closure
    // all emitted without tripping the companions.
    expect(parent.session.events.some(e => e.type === 'turn/end' && e.data.reason.kind === 'aborted')).toBe(false)
    expect(parent.session.events.findLast(e => e.type === 'turn/end')?.data.reason).toEqual({ kind: 'completed' })
    expect(parent.session.events.some(e => e.type === 'fractal/card')).toBe(true)
    expect(parent.session.events.some(e => e.type === 'fractal/classify')).toBe(true)
  })
})
