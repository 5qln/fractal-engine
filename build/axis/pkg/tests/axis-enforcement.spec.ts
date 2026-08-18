/**
 * The axis-check enforcement seam (build step 4): the single reader of the fold
 * verdict and its one sanctioned action. Covers:
 *   (a) enforcement-fires — a real fork descent with a MOVING child refuses the
 *       child's return (aborted, not completed) and lands the structure-only
 *       `fractal/axis-moved` surface event in the child's log;
 *   (b) stasis-flows — a STASIS child changes nothing (no surface event, no
 *       abort), and a fresh start (null verdict) changes nothing;
 *   (d) fail-closed (runtime) — the aborted turn yields no attested artifact.
 * Mirrors the fork-descent harness (subagent-fork-in-process/tests/
 * multi-subagent.spec.ts), the fused-dispatch harness (core/agent/tests/
 * agent.spec.ts), and the projection harness (centrifuge.spec.ts).
 */

import { describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { SessionId } from '@deepseek-ai/dsh-session'
import type { Session } from '@deepseek-ai/dsh-session'
import SessionStore from '@deepseek-ai/dsh-session'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import Centrifuge, { foldUnit } from '@deepseek-ai/dsh-session-projection-centrifuge'
import { agentEvents, Inbox } from '@deepseek-ai/dsh-agent'
import type { Agent, AgentCancelCause } from '@deepseek-ai/dsh-agent'
import AgentLoop from '@deepseek-ai/dsh-agent-loop'
import { mountAgentLoopTestDependencies } from '@deepseek-ai/dsh-agent-loop-testkit'
import SubagentRuntime, { type SubagentStartRequest } from '@deepseek-ai/dsh-subagent'
import * as Fork from '@deepseek-ai/dsh-subagent-fork-in-process'
import Enforcement, { AXIS_DRIFT_REASON } from '@deepseek-ai/dsh-session-axis-enforcement'
import { MockAdapter, textResponse } from '../../../core/agent-loop/tests/mock-adapter.ts'

/** A human claim (`user/message` with a `user` source). */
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

function gateB(session: Session, anchor: number): void {
  session.append('fractal/gate-b', {
    gate: 'b', state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: anchor,
    artifactRef: anchor, nextAxis: { field: { anchor }, delta: [] }, nextClaimRef: '',
  })
}

/** A minimal agent bound to a hand-built session, with an observable cancel. */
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

/** Direct-listener harness: session + projection registry + fold + enforcement. */
async function listenerHarness(): Promise<Context> {
  const ctx = new Context()
  await ctx.plugin(SessionStore)
  await ctx.plugin(SessionProjectionRegistry)
  ctx.sessionProjections.register(foldUnit())
  await ctx.plugin(Enforcement)
  return ctx
}

/** A parent with one completed turn whose gate-b hands off `parentClaim`. */
function parentWithHandoff(ctx: Context): { parent: Session; parentClaim: number } {
  const parent = ctx.sessions.create()
  parent.append('turn/start', { turn: 1 })
  humanClaim(parent, 'parent question')
  const parentClaim = parent.seq - 1
  gateX(parent, parentClaim)
  gateB(parent, parentClaim)
  parent.append('turn/end', { turn: 1, reason: { kind: 'completed' } })
  return { parent, parentClaim }
}

describe('the enforcement listener (the single reader of the verdict)', () => {
  it('(a) MOVING refuses the return: surface event + abort', async () => {
    const ctx = await listenerHarness()
    const { parent, parentClaim } = parentWithHandoff(ctx)
    const child = ctx.sessions.fork(parent)
    child.append('turn/start', { turn: 1 })
    humanClaim(child, 'child question')
    const childClaim = child.seq - 1
    gateX(child, childClaim) // the child's own field anchor drifts from the parent's handoff

    const cancel = vi.fn<(cause: AgentCancelCause) => void>()
    const agent = stubAgent(child, cancel)
    await agentEvents(ctx, agent).serial('agent/turn-stopping', {
      turn: 1, signal: new AbortController().signal,
    })

    const axis = child.events.find(event => event.type === 'fractal/axis-moved')
    expect(axis).toBeTruthy()
    expect(axis?.data).toEqual({
      state: 'mechanical',
      source: 'mechanical',
      turnRef: child.events.findLast(event => event.type === 'turn/start')?.seq,
      verdict: 'MOVING',
    })
    expect(cancel).toHaveBeenCalledWith({ kind: 'hook', reason: AXIS_DRIFT_REASON })
  })

  it('(b) STASIS changes nothing: no surface event, no abort', async () => {
    const ctx = await listenerHarness()
    const { parent, parentClaim } = parentWithHandoff(ctx)
    const child = ctx.sessions.fork(parent)
    child.append('turn/start', { turn: 1 })
    humanClaim(child, 'child question')
    // STASIS: the child declares the SAME field anchor as the parent's handoff,
    // but a different delta set (fields equal, surfaces differ).
    gateX(child, parentClaim, [7])

    const cancel = vi.fn<(cause: AgentCancelCause) => void>()
    const agent = stubAgent(child, cancel)
    await agentEvents(ctx, agent).serial('agent/turn-stopping', {
      turn: 1, signal: new AbortController().signal,
    })

    expect(child.events.some(event => event.type === 'fractal/axis-moved')).toBe(false)
    expect(cancel).not.toHaveBeenCalled()
  })

  it('a fresh start (null verdict) changes nothing', async () => {
    const ctx = await listenerHarness()
    const session = ctx.sessions.create()
    session.append('turn/start', { turn: 1 })
    humanClaim(session, 'fresh question')
    gateX(session, session.seq - 1) // no seed boundary → no handoff → null verdict

    const cancel = vi.fn<(cause: AgentCancelCause) => void>()
    const agent = stubAgent(session, cancel)
    await agentEvents(ctx, agent).serial('agent/turn-stopping', {
      turn: 1, signal: new AbortController().signal,
    })

    expect(session.events.some(event => event.type === 'fractal/axis-moved')).toBe(false)
    expect(cancel).not.toHaveBeenCalled()
  })
})

describe('a real fork descent (subagent-fork-in-process)', () => {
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

  it('(a) a MOVING child aborts its return and lands the structure-only surface event', async () => {
    const { ctx, parent } = await descentHarness()

    parent.followup(createUserMessage({ content: [{ type: 'text', text: 'parent q1' }], source: { kind: 'user' } }))
    await parent.whenIdle()

    const forkRun = await start(ctx, 'fork', { prompt: [{ type: 'text', text: 'fork task' }], parent })
    const forkResult = await forkRun.result
    const forkChild = ctx.agents.get(forkRun.id)!

    // The child's return was refused: the run stops aborted, never completed.
    expect(forkResult.stopReason).toBe('aborted')

    // The surface event landed, structure-only, inside the child's log.
    const axisEvents = forkChild.session.events.filter(event => event.type === 'fractal/axis-moved')
    expect(axisEvents).toHaveLength(1)
    const surface = axisEvents[0]!
    expect(Object.keys(surface.data).sort()).toEqual(['source', 'state', 'turnRef', 'verdict'])
    expect(surface.data).toMatchObject({ state: 'mechanical', source: 'mechanical', verdict: 'MOVING' })
    expect(Number.isSafeInteger(surface.data.turnRef)).toBe(true)

    // The child's turn refused the return: aborted, with the fixed hook cause.
    const turnEnd = forkChild.session.events.findLast(event => event.type === 'turn/end')
    expect(turnEnd?.data.reason).toEqual({ kind: 'aborted', reason: { kind: 'hook', reason: AXIS_DRIFT_REASON } })

    // (d) fail-closed: the aborted turn yields no attested artifact.
    const attestation = forkChild.session.events.filter(event =>
      event.type.startsWith('approval/') || event.type.startsWith('command/') || event.type.startsWith('permission/'))
    expect(attestation).toHaveLength(0)

    await forkRun.dispose()
  })

  it('the parent (fresh start) is unaffected by its own turn-stopping', async () => {
    const { parent } = await descentHarness()
    parent.followup(createUserMessage({ content: [{ type: 'text', text: 'parent q1' }], source: { kind: 'user' } }))
    await parent.whenIdle()

    // The parent's own log carries no surface event and its turn completed.
    expect(parent.session.events.some(event => event.type === 'fractal/axis-moved')).toBe(false)
    const turnEnd = parent.session.events.findLast(event => event.type === 'turn/end')
    expect(turnEnd?.data.reason).toEqual({ kind: 'completed' })
  })
})
