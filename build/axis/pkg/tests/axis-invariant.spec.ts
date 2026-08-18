// (e) structure-only: the `fractal/axis-moved` surface event carries no
// reconstructable content — asserted through the package's invariant companion,
// which validates the write-time shape (mechanical envelope, exact key set,
// MOVING verdict domain) and refuses any payload that carries content.
//
// Mirrors packages/session/session-title/tests/invariant.spec.ts (manual
// invariant tree: the companion and the invariant service are mounted
// explicitly, so the write-time check is exercised deterministically).
import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import * as AxisEnforcementInvariantCompanion from '@deepseek-ai/dsh-session-axis-enforcement/invariant'
import InvariantRegistry, { InvariantError } from '@deepseek-ai/dsh-invariants'
import SessionStore, { SessionId } from '@deepseek-ai/dsh-session'

async function setup(): Promise<Context> {
  const ctx = new Context()
  await ctx.plugin(SessionStore)
  await ctx.plugin(InvariantRegistry, { enabled: true })
  await ctx.plugin(AxisEnforcementInvariantCompanion)
  return ctx
}

describe('fractal/axis-moved structure-only invariant', () => {
  it('accepts the structure-only envelope (mechanical, MOVING, int turnRef)', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('axis-invariant-valid'))
    expect(() => {
      session.append('fractal/axis-moved', {
        state: 'mechanical', source: 'mechanical', turnRef: 0, verdict: 'MOVING',
      })
    }).not.toThrow()
    expect(session.events.at(-1)?.type).toBe('fractal/axis-moved')
  })

  it('rejects a payload that carries reconstructable content', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('axis-invariant-content'))
    const malformed = {
      state: 'mechanical', source: 'mechanical', turnRef: 0, verdict: 'MOVING',
      content: 'drifted text', prompt: 'the question that drifted',
    }
    expect(() => {
      // Cast: a non-type-safe writer (or a forward-compat event) must still be
      // refused before the log changes.
      session.append('fractal/axis-moved', malformed as never)
    }).toThrow(expect.objectContaining<Partial<InvariantError>>({
      code: 'INVARIANT',
      packageName: '@deepseek-ai/dsh-session-axis-enforcement',
    }))
    expect(session.seq).toBe(0)
  })

  it('rejects a non-MOVING verdict and a non-mechanical envelope', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('axis-invariant-domain'))
    expect(() => {
      session.append('fractal/axis-moved', {
        state: 'mechanical', source: 'mechanical', turnRef: 0, verdict: 'STASIS',
      } as never)
    }).toThrow(/verdict must be 'MOVING'/)
    expect(() => {
      session.append('fractal/axis-moved', {
        state: 'attested', source: 'emergent', turnRef: 0, verdict: 'MOVING',
      } as never)
    }).toThrow(/envelope must be state\/source mechanical/)
    expect(session.seq).toBe(0)
  })
})
