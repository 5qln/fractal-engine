// (i) structure-only: the `fractal/classify` event and the closure gate-x carry
// no reconstructable content — asserted through the centrifuge invariant
// companion (which validates the classify write-time shape: mechanical envelope,
// exact key set, class domain, target-ref presence iff correction) plus a direct
// key-set assertion on the closure gate-x.
//
// Mirrors packages/session/session-projection-centrifuge/tests/hold-invariant.spec.ts.
import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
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

describe('fractal/classify structure-only invariant', () => {
  it('accepts a structure-only correction (class + targetRef)', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('classify-correct-valid'))
    expect(() => {
      session.append('fractal/classify', {
        state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: 3,
        class: 'correction', targetRef: '3',
      })
    }).not.toThrow()
    expect(session.events.at(-1)?.type).toBe('fractal/classify')
  })

  it('accepts a structure-only question (no targetRef)', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('classify-question-valid'))
    expect(() => {
      session.append('fractal/classify', {
        state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: 3,
        class: 'question',
      })
    }).not.toThrow()
  })

  it('rejects a payload that carries reconstructable content', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('classify-content'))
    const malformed = {
      state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: 3,
      class: 'question', content: 'the human question text',
    }
    expect(() => {
      session.append('fractal/classify', malformed as never)
    }).toThrow(expect.objectContaining<Partial<InvariantError>>({
      code: 'INVARIANT',
      packageName: '@deepseek-ai/dsh-session-projection-centrifuge',
    }))
    expect(session.seq).toBe(0)
  })

  it('rejects a bad class domain and a non-mechanical envelope', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('classify-domain'))
    expect(() => {
      session.append('fractal/classify', {
        state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: 3,
        class: 'SHOULD-NOT-EXIST',
      } as never)
    }).toThrow(/class must be question\|correction\|continuation/)
    expect(() => {
      session.append('fractal/classify', {
        state: 'attested', source: 'emergent', turnRef: 0, claimRef: 3,
        class: 'question',
      } as never)
    }).toThrow(/envelope must be state\/source mechanical/)
    expect(session.seq).toBe(0)
  })

  it('rejects a correction missing targetRef and a question carrying targetRef', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('classify-target'))
    // The type allows `targetRef?`; the runtime validator enforces "iff correction".
    expect(() => {
      session.append('fractal/classify', {
        state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: 3,
        class: 'correction',
      })
    }).toThrow(/missing key/)
    expect(() => {
      session.append('fractal/classify', {
        state: 'mechanical', source: 'mechanical', turnRef: 0, claimRef: 3,
        class: 'question', targetRef: '3',
      })
    }).toThrow(/unexpected key/)
    expect(session.seq).toBe(0)
  })
})

describe('the closure gate-x structure-only shape', () => {
  it('the closure carries refs/numbers/literals only (no content keys)', async () => {
    const ctx = new Context()
    await ctx.plugin(SessionStore)
    const session = ctx.sessions.create(SessionId('closure-structure'))
    session.append('turn/start', { turn: 1 })
    session.append('user/message', createUserMessage({
      content: [{ type: 'text', text: 'correction' }],
      source: { kind: 'user', correctingRef: '7' },
    }), { surfaceOp: 'append' })
    const claim = session.seq - 1
    const turnRef = session.events.findLast(e => e.type === 'turn/start')!.seq
    session.append('fractal/gate-x', {
      gate: 'x', state: 'attested', source: 'emergent', turnRef, claimRef: claim,
      field: { anchor: 7, mode: 'anchored' }, delta: [claim], targetRef: '7',
    })

    const gateX = session.events.findLast(e => e.type === 'fractal/gate-x')!
    expect(Object.keys(gateX.data).sort()).toEqual(
      ['claimRef', 'delta', 'field', 'gate', 'source', 'state', 'targetRef', 'turnRef'],
    )
    expect(Object.keys(gateX.data.field).sort()).toEqual(['anchor', 'mode'])
    expect(typeof gateX.data.targetRef).toBe('string')
    expect(Number.isSafeInteger(gateX.data.claimRef)).toBe(true)
    expect(Number.isSafeInteger(gateX.data.turnRef)).toBe(true)
    expect(Array.isArray(gateX.data.delta)).toBe(true)
    expect(gateX.data.delta.every(Number.isSafeInteger)).toBe(true)
    expect(gateX.data.source).toBe('emergent')
    expect(gateX.data.state).toBe('attested')
  })
})
