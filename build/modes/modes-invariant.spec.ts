// (i) structure-only: `fractal/run-mode` and `fractal/card-minimal` carry no
// reconstructable content — asserted through the centrifuge invariant companion
// (which validates the write-time shape: mechanical envelope, exact key set,
// run-mode domain, the collapsed-card literal flag, and the full six elements'
// ABSENCE). Mirrors classifier-invariant.spec.ts / hold-invariant.spec.ts.
import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import * as CentrifugeInvariant from '@deepseek-ai/dsh-session-projection-centrifuge/invariant'
import InvariantRegistry, { InvariantError } from '@deepseek-ai/dsh-invariants'
import SessionStore, { SessionId } from '@deepseek-ai/dsh-session'

async function setup(): Promise<Context> {
  const ctx = new Context()
  await ctx.plugin(SessionStore)
  await ctx.plugin(InvariantRegistry, { enabled: true })
  await ctx.plugin(CentrifugeInvariant)
  return ctx
}

describe('fractal/run-mode structure-only invariant', () => {
  it('accepts a structure-only declaration (a fixed literal)', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('run-mode-valid'))
    expect(() => {
      session.append('fractal/run-mode', { runMode: 'code' })
    }).not.toThrow()
    expect(session.events.at(-1)?.type).toBe('fractal/run-mode')
  })

  it('rejects a bad domain and a content key', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('run-mode-domain'))
    expect(() => {
      session.append('fractal/run-mode', { runMode: 'SHOULD-NOT-EXIST' } as never)
    }).toThrow(/runMode must be standard\|code\|minimal\|creator/)
    expect(() => {
      session.append('fractal/run-mode', { runMode: 'code', reason: 'the human said so' } as never)
    }).toThrow(/unexpected key/)
    expect(session.seq).toBe(0)
  })

  it('rejects a non-object payload', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('run-mode-nonobject'))
    expect(() => {
      session.append('fractal/run-mode', 'code' as never)
    }).toThrow(/must be an object/)
    expect(session.seq).toBe(0)
  })
})

describe('fractal/card-minimal structure-only invariant', () => {
  const valid = {
    verdict: null,
    corruption: { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 },
    heldCount: 0,
    resonance: { emergent: 0, mechanical: 1 },
    proposal: true,
    state: 'mechanical',
    source: 'mechanical',
    turnRef: 0,
  }

  it('accepts the collapsed shape', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('card-minimal-valid'))
    expect(() => {
      session.append('fractal/card-minimal', valid)
    }).not.toThrow()
    expect(session.events.at(-1)?.type).toBe('fractal/card-minimal')
  })

  it('rejects the full six elements (they must be ABSENT in Minimal mode)', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('card-minimal-full'))
    expect(() => {
      session.append('fractal/card-minimal', {
        ...valid,
        alphaThread: [], inf0Trajectory: [], sourceRatios: { emergent: 0, mechanical: 1 },
        held: [], honestLimit: 'Exact-pattern verdict — resonance is human.',
      } as never)
    }).toThrow(/unexpected key/)
    expect(session.seq).toBe(0)
  })

  it('rejects a missing proposal flag and a non-mechanical envelope', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('card-minimal-envelope'))
    expect(() => {
      session.append('fractal/card-minimal', { ...valid, proposal: undefined } as never)
    }).toThrow(/missing key/)
    expect(() => {
      session.append('fractal/card-minimal', { ...valid, state: 'attested', source: 'emergent' } as never)
    }).toThrow(/envelope must be state\/source mechanical/)
    expect(session.seq).toBe(0)
  })
})
