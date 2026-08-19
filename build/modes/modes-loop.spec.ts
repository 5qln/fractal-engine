/**
 * The four run modes' LOOP-DRIVER side (build step 7, DESIGN.md §8). Covers:
 *   (a) standard-default — no declaration → 'standard'; the full card emits,
 *       the loop driver never writes `fractal/run-mode`.
 *   (b) mode-declaration — the pure fold table (absent/valid/invalid) + the
 *       declaration is logged + invariant-validated (via the companion).
 *   (c) code-mode — no hold fires, no correction targeting, gate-x always
 *       mechanical, the classification stays question/continuation.
 *   (d) minimal-mode — the collapsed card (verdict+corruption+heldCount+
 *       resonance+proposal), the full six elements ABSENT.
 *   (e) creator-run — the full card emits, holds/corrections work normally,
 *       and the run decides NOTHING about cell-ness (no activation).
 * Mirrors `classifier-loop.spec.ts` (real ReactLoopAgent).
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
import { resolveRunMode } from '../../../core/agent-loop/src/agent.ts'
import { MockAdapter, textResponse } from '../../../core/agent-loop/tests/mock-adapter.ts'

function isGateX(e: SessionEvent): e is Extract<SessionEvent, { type: 'fractal/gate-x' }> {
  return e.type === 'fractal/gate-x'
}

function isCard(e: SessionEvent): e is Extract<SessionEvent, { type: 'fractal/card' }> {
  return e.type === 'fractal/card'
}

function isCardMinimal(e: SessionEvent): e is Extract<SessionEvent, { type: 'fractal/card-minimal' }> {
  return e.type === 'fractal/card-minimal'
}

function isRunMode(e: SessionEvent): e is Extract<SessionEvent, { type: 'fractal/run-mode' }> {
  return e.type === 'fractal/run-mode'
}

function followup(agent: { followup(input: ReturnType<typeof createUserMessage>): void }, text: string): void {
  agent.followup(createUserMessage({
    content: [{ type: 'text', text }],
    source: { kind: 'user' },
  }))
}

async function loopHarness(...responses: string[]) {
  const ctx = new Context()
  await mountAgentLoopTestDependencies(ctx)
  await ctx.plugin(SessionProjectionRegistry)
  await ctx.plugin(Centrifuge)
  await ctx.plugin(AgentLoop, { agents: [] })
  ctx.llm.registerAdapter(['mock'], new MockAdapter(responses.map(text => textResponse(text))))
  const parent = ctx.agentLoop.create(SessionId('mode-parent'), { provider: 'mock', model: 'mock' })
  return { ctx, parent }
}

describe('(b) mode-declaration — the pure fold table', () => {
  it('absent → standard; valid → the declared mode; invalid → standard (never an error)', () => {
    const absent = [] as unknown as SessionEvent[]
    expect(resolveRunMode(absent)).toBe('standard')

    const declared = [{ type: 'fractal/run-mode', data: { runMode: 'code' } }] as unknown as SessionEvent[]
    expect(resolveRunMode(declared)).toBe('code')

    const invalid = [{ type: 'fractal/run-mode', data: { runMode: 'bogus' } }] as unknown as SessionEvent[]
    expect(resolveRunMode(invalid)).toBe('standard')

    const lastWins = [
      { type: 'fractal/run-mode', data: { runMode: 'minimal' } },
      { type: 'fractal/run-mode', data: { runMode: 'creator' } },
    ] as unknown as SessionEvent[]
    expect(resolveRunMode(lastWins)).toBe('creator')
  })

  it('the declaration is logged as a durable fractal/ event (never by the loop driver)', async () => {
    const { parent } = await loopHarness('turn one')
    // No declaration: the loop driver must NOT have written one.
    expect(parent.session.events.some(isRunMode)).toBe(false)

    parent.session.append('fractal/run-mode', { runMode: 'code' })
    expect(parent.session.events.some(isRunMode)).toBe(true)   // the authoring surface logged it
    expect(parent.session.events.filter(isRunMode).at(-1)?.data.runMode).toBe('code')
  })
})

describe('(a) standard-default', () => {
  it('no declaration → standard: the full card emits, the turn holds normally', async () => {
    const { ctx, parent } = await loopHarness('turn one')
    followup(parent, 'a standard question')
    await parent.whenIdle()

    const gateX = parent.session.events.find(isGateX)!
    expect(gateX.data.state).toBe('held-pending')   // standard anchored → holds

    const card = parent.session.events.find(isCard)!
    expect(card).toBeTruthy()
    expect(parent.session.events.find(isCardMinimal)).toBeUndefined()   // full card, not collapsed

    const fold = ctx.sessionProjections.snapshot(parent.session).values['fractal/fold'] as FractalCard
    expect(fold.held).toEqual([String(gateX.data.claimRef)])
  })
})

describe('(c) code-mode', () => {
  it('no hold fires; gate-x is always mechanical; a human claim classifies question/continuation, never correction', async () => {
    const { parent } = await loopHarness('turn one', 'turn two')
    parent.session.append('fractal/run-mode', { runMode: 'code' })
    followup(parent, 'first code question')
    await parent.whenIdle()
    followup(parent, 'second code question')
    await parent.whenIdle()

    const events = parent.session.events
    const turn1Start = events.find(e => e.type === 'turn/start')!.seq
    const turn2Start = events.findLast(e => e.type === 'turn/start')!.seq
    const gateX1 = events.filter(isGateX).find(e => e.seq > turn1Start && e.seq < turn2Start)!
    const gateX2 = events.filter(isGateX).find(e => e.seq > turn2Start)!

    // Code mode never holds and never closes: both gate-x are mechanical.
    expect(gateX1.data.state).toBe('mechanical')
    expect(gateX1.data.source).toBe('mechanical')
    expect(gateX2.data.state).toBe('mechanical')
    expect(gateX2.data.source).toBe('mechanical')

    // No hold → no held-surface, and the card's held is empty.
    expect(events.some(e => e.type === 'fractal/held-surface')).toBe(false)
    expect(events.find(isCard)!.data.held).toEqual([])

    // Classification: anchored → 'question' (turn 1), inherited → 'continuation'
    // (turn 2); NEVER 'correction' (correction targeting is suppressed in Code).
    const classify1 = events.find(e => e.type === 'fractal/classify' && e.seq < turn2Start)!
    const classify2 = events.findLast(e => e.type === 'fractal/classify')!
    expect(classify1.data.class).toBe('question')
    expect(classify2.data.class).toBe('continuation')
    expect(events.filter(e => e.type === 'fractal/classify').some(e => e.data.class === 'correction')).toBe(false)
  })

  it('a correctingRef claim is NOT a correction in Code mode (no targeting)', async () => {
    const { parent } = await loopHarness('turn one', 'turn two')
    parent.session.append('fractal/run-mode', { runMode: 'code' })
    followup(parent, 'first code question')
    await parent.whenIdle()
    // A claim carrying a correctingRef in Code mode: ignored (no held gates exist).
    parent.followup(createUserMessage({
      content: [{ type: 'text', text: 'a correction attempt' }],
      source: { kind: 'user', correctingRef: '1' },
    }))
    await parent.whenIdle()

    const events = parent.session.events
    const turn2Start = events.findLast(e => e.type === 'turn/start')!.seq
    const gateX2 = events.filter(isGateX).find(e => e.seq > turn2Start)!
    expect(gateX2.data.state).toBe('mechanical')   // never 'attested'
    expect(gateX2.data.source).toBe('mechanical')   // never 'emergent'
    expect(gateX2.data.targetRef).toBeUndefined()
  })
})

describe('(d) minimal-mode', () => {
  it('the card collapses to verdict+corruption+heldCount+resonance+proposal; the full elements are ABSENT', async () => {
    const { ctx, parent } = await loopHarness('turn one')
    parent.session.append('fractal/run-mode', { runMode: 'minimal' })
    followup(parent, 'a minimal question')
    await parent.whenIdle()

    const events = parent.session.events
    const minimal = events.find(isCardMinimal)!
    expect(minimal).toBeTruthy()
    expect(events.find(isCard)).toBeUndefined()   // no full card in Minimal mode

    // Exact collapsed shape.
    expect(Object.keys(minimal.data).sort()).toEqual(
      ['corruption', 'heldCount', 'proposal', 'resonance', 'source', 'state', 'turnRef', 'verdict'],
    )
    expect(minimal.data.verdict).toBeNull()
    expect(minimal.data.corruption).toEqual({ L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 })
    expect(minimal.data.heldCount).toBe(1)   // turn 1 anchored → one open hold
    expect(minimal.data.resonance).toEqual({ emergent: 0, mechanical: 1 })   // the x-gate is mechanical
    expect(minimal.data.proposal).toBe(true)
    expect(minimal.data.state).toBe('mechanical')
    expect(minimal.data.source).toBe('mechanical')

    // The full six elements are absent.
    expect('alphaThread' in minimal.data).toBe(false)
    expect('inf0Trajectory' in minimal.data).toBe(false)
    expect('sourceRatios' in minimal.data).toBe(false)
    expect('held' in minimal.data).toBe(false)
    expect('honestLimit' in minimal.data).toBe(false)

    // The fold projection is unchanged (always the full six-element card).
    const fold = ctx.sessionProjections.snapshot(parent.session).values['fractal/fold'] as FractalCard
    expect(fold.held).toEqual([String(events.find(isGateX)!.data.claimRef)])
  })
})

describe('(e) creator-run', () => {
  it('the run records the full card and works normally (holds + correction); it decides NOTHING about cell-ness', async () => {
    const { parent } = await loopHarness('turn one', 'turn two')
    parent.session.append('fractal/run-mode', { runMode: 'creator' })
    followup(parent, 'an authoring question')
    await parent.whenIdle()

    // Full card (not collapsed), the hold fires, and no boot/cell event is emitted.
    expect(parent.session.events.find(isCard)).toBeTruthy()
    expect(parent.session.events.find(isCardMinimal)).toBeUndefined()
    expect(parent.session.events.find(isGateX)!.data.state).toBe('held-pending')

    // No cell-ness decision on the run side: no boot-reader event, no refusal, no activation.
    const eventTypes = new Set(parent.session.events.map(e => e.type))
    expect(eventTypes.has('fractal/boot-refusal')).toBe(false)
  })
})
