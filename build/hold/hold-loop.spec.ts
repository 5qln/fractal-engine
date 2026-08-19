/**
 * The hold doctrine's loop-driver side (build step 5): a fresh start emits
 * `fractal/gate-x` with `state: 'held-pending'` (and the fold ledger + card carry
 * the ref, L3 stays 0), a seeded continuation stays `mechanical` (no ledger entry
 * of its own), and open holds surface at the next human turn BEFORE the new
 * gate-x (gating nothing). Mirrors the fork-descent harness in
 * `session-axis-enforcement/tests/axis-enforcement.spec.ts`.
 */

import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { SessionId } from '@deepseek-ai/dsh-session'
import type { FractalCard, SessionEvent } from '@deepseek-ai/dsh-session'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import Centrifuge from '@deepseek-ai/dsh-session-projection-centrifuge'
import AgentLoop from '@deepseek-ai/dsh-agent-loop'
import { mountAgentLoopTestDependencies } from '@deepseek-ai/dsh-agent-loop-testkit'
import SubagentRuntime, { type SubagentStartRequest } from '@deepseek-ai/dsh-subagent'
import * as Fork from '@deepseek-ai/dsh-subagent-fork-in-process'
import { MockAdapter, textResponse } from '../../../core/agent-loop/tests/mock-adapter.ts'

function isGateX(e: SessionEvent): e is Extract<SessionEvent, { type: 'fractal/gate-x' }> {
  return e.type === 'fractal/gate-x'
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

/** A single parent through the real loop (no fork transport). */
async function singleParentHarness(...turns: string[]) {
  const ctx = new Context()
  await mountAgentLoopTestDependencies(ctx)
  await ctx.plugin(SessionProjectionRegistry)
  await ctx.plugin(Centrifuge)
  await ctx.plugin(AgentLoop, { agents: [] })
  ctx.llm.registerAdapter(['mock'], new MockAdapter(turns.map(text => textResponse(text))))
  const parent = ctx.agentLoop.create(SessionId('hold-parent'), { provider: 'mock', model: 'mock' })
  return { ctx, parent }
}

/** A parent + a seeded fork child through the real loop (subagent-fork-in-process). */
async function descentHarness() {
  const ctx = new Context()
  await mountAgentLoopTestDependencies(ctx)
  await ctx.plugin(SessionProjectionRegistry)
  await ctx.plugin(Centrifuge)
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

describe('(a) fresh-start hold', () => {
  it('a fresh log emits gate-x held-pending; the ledger gains the entry; the card carries the ref; L3 stays 0', async () => {
    const { ctx, parent } = await singleParentHarness('fresh turn')
    followup(parent, 'fresh question')
    await parent.whenIdle()

    const gateX = parent.session.events.find(isGateX)
    expect(gateX?.data.state).toBe('held-pending')

    // The loop driver's mechanical card carries the ref (refs only).
    const cardEvent = parent.session.events.findLast(event => event.type === 'fractal/card')
    expect(cardEvent?.data.held).toEqual([String(gateX?.data.claimRef)])

    // The fold ledger gained the entry, projected to the card's held refs; L3 did NOT increment.
    const card = ctx.sessionProjections.snapshot(parent.session).values['fractal/fold'] as FractalCard
    expect(card.held).toEqual([String(gateX?.data.claimRef)])
    expect(card.corruption.L3).toBe(0)
  })
})

describe('(b) seeded no-hold', () => {
  it('a seeded continuation emits gate-x mechanical and adds no ledger entry of its own', async () => {
    const { ctx, parent } = await descentHarness()
    followup(parent, 'parent question')
    await parent.whenIdle()

    const forkRun = await start(ctx, 'fork', { prompt: [{ type: 'text', text: 'fork task' }], parent })
    await forkRun.result
    const child = ctx.agents.get(forkRun.id)!

    const seedEndSeq = child.session.events.findLast(event => event.type === 'session/end-seed')?.seq ?? -1
    const ownGateX = child.session.events.find((event): event is Extract<SessionEvent, { type: 'fractal/gate-x' }> =>
      isGateX(event) && event.seq > seedEndSeq)
    expect(ownGateX?.data.state).toBe('mechanical')   // inherited axis → no fresh-start hold

    const card = ctx.sessionProjections.snapshot(child.session).values['fractal/fold'] as FractalCard
    expect(card.held).not.toContain(String(ownGateX?.data.claimRef))   // its own gate-x added no entry

    await forkRun.dispose()
  })
})

describe('(e) surfaces-first', () => {
  it('open holds surface at the next human turn, before the new gate-x, and gate nothing', async () => {
    const { parent } = await singleParentHarness('turn one', 'turn two')
    // Turn 1: fresh start → gate-x held-pending (an open hold).
    followup(parent, 'first question')
    await parent.whenIdle()
    // Turn 2: a new human claim → the hold surfaces before the new gate-x.
    followup(parent, 'second question')
    await parent.whenIdle()

    const events = parent.session.events
    const turn2Start = events.findLast(event => event.type === 'turn/start')!.seq
    const surface = events.find((event): event is Extract<SessionEvent, { type: 'fractal/held-surface' }> =>
      isHeldSurface(event) && event.seq > turn2Start)
    const turn2GateX = events.find((event): event is Extract<SessionEvent, { type: 'fractal/gate-x' }> =>
      isGateX(event) && event.seq > turn2Start)

    expect(surface).toBeTruthy()
    expect(turn2GateX).toBeTruthy()
    expect(surface!.seq).toBeLessThan(turn2GateX!.seq)   // BEFORE the new gate-x (seq order)
    expect(surface!.data.held.length).toBeGreaterThan(0) // the open hold ref(s)

    // Gates nothing: the turn completed normally (no abort, no cancel).
    const turnEnd = events.findLast(event => event.type === 'turn/end')
    expect(turnEnd?.data.reason).toEqual({ kind: 'completed' })
  })
})
