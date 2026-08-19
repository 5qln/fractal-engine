// (h) structure-only: the `fractal/held-surface` event and the fold ledger
// entry carry no reconstructable content — asserted through the centrifuge
// invariant companion, which validates the write-time shape (mechanical
// envelope, exact key set, refs/counts/classes/verdicts only) and refuses any
// payload that carries content.
//
// Mirrors packages/session/session-title/tests/invariant.spec.ts and
// packages/session/session-axis-enforcement/tests/axis-invariant.spec.ts.
import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import * as CentrifugeInvariant from '@deepseek-ai/dsh-session-projection-centrifuge/invariant'
import InvariantRegistry, { InvariantError } from '@deepseek-ai/dsh-invariants'
import type { InvariantFailure } from '@deepseek-ai/dsh-invariants'
import SessionStore, { SessionId } from '@deepseek-ai/dsh-session'

async function setup(): Promise<Context> {
  const ctx = new Context()
  await ctx.plugin(SessionStore)
  await ctx.plugin(InvariantRegistry, { enabled: true })
  await ctx.plugin(CentrifugeInvariant)
  return ctx
}

/** Collect the first violation a throwing `fail` raises (matches `InvariantFailure = (message) => never`). */
function collect(check: (fail: InvariantFailure) => void): string[] {
  const failures: string[] = []
  const fail: InvariantFailure = (message) => {
    failures.push(message)
    throw new Error(message)
  }
  try {
    check(fail)
  } catch {
    // the first violation throws; collect it and stop
  }
  return failures
}

describe('fractal/held-surface structure-only invariant', () => {
  it('accepts the structure-only surface (refs + count, mechanical)', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('hold-surface-valid'))
    expect(() => {
      session.append('fractal/held-surface', {
        state: 'mechanical', source: 'mechanical', turnRef: 0, held: ['3'], count: 1,
      })
    }).not.toThrow()
    expect(session.events.at(-1)?.type).toBe('fractal/held-surface')
  })

  it('rejects a payload that carries reconstructable content', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('hold-surface-content'))
    const malformed = {
      state: 'mechanical', source: 'mechanical', turnRef: 0, held: ['3'], count: 1,
      content: 'the held question text', prompt: 'model prompt',
    }
    expect(() => {
      session.append('fractal/held-surface', malformed as never)
    }).toThrow(expect.objectContaining<Partial<InvariantError>>({
      code: 'INVARIANT',
      packageName: '@deepseek-ai/dsh-session-projection-centrifuge',
    }))
    expect(session.seq).toBe(0)   // the log did not change
  })

  it('rejects a non-mechanical envelope and a count/held mismatch', async () => {
    const ctx = await setup()
    const session = ctx.sessions.create(SessionId('hold-surface-domain'))
    expect(() => {
      session.append('fractal/held-surface', {
        state: 'attested', source: 'emergent', turnRef: 0, held: ['3'], count: 1,
      } as never)
    }).toThrow(/envelope must be state\/source mechanical/)
    expect(() => {
      session.append('fractal/held-surface', {
        state: 'mechanical', source: 'mechanical', turnRef: 0, held: ['3'], count: 7,
      } as never)
    }).toThrow(/count must be a non-negative int equal to held\.length/)
    expect(session.seq).toBe(0)
  })
})

describe('the ledger entry structure-only shape (validateHeldEntry)', () => {
  it('accepts a structure-only entry (ref/gate/class/coverable)', () => {
    expect(collect(fail => CentrifugeInvariant.validateHeldEntry(
      { ref: '3', gate: 'x', class: null, coverable: true }, fail,
    ))).toEqual([])
  })

  it('rejects an entry that carries reconstructable content', () => {
    const failures = collect(fail => CentrifugeInvariant.validateHeldEntry(
      { ref: '3', gate: 'x', class: null, coverable: true, content: 'the question text' }, fail,
    ))
    expect(failures.some(message => message.includes('unexpected key'))).toBe(true)
  })

  it('rejects a bad gate and a bad class domain', () => {
    const gateFailures = collect(fail => CentrifugeInvariant.validateHeldEntry(
      { ref: '3', gate: 'y', class: null, coverable: true }, fail,
    ))
    expect(gateFailures.some(message => message.includes('gate must be "x"'))).toBe(true)

    const classFailures = collect(fail => CentrifugeInvariant.validateHeldEntry(
      { ref: '3', gate: 'x', class: 'SHOULD-NOT-EXIST', coverable: true }, fail,
    ))
    expect(classFailures.some(message => message.includes('class must be null or an exact verdict'))).toBe(true)
  })

  it('rejects a non-boolean coverable and an empty ref', () => {
    const coverableFailures = collect(fail => CentrifugeInvariant.validateHeldEntry(
      { ref: '3', gate: 'x', class: null, coverable: 'yes' as never }, fail,
    ))
    expect(coverableFailures.some(message => message.includes('coverable must be a boolean'))).toBe(true)

    const refFailures = collect(fail => CentrifugeInvariant.validateHeldEntry(
      { ref: '', gate: 'x', class: null, coverable: true }, fail,
    ))
    expect(refFailures.some(message => message.includes('ref must be a non-empty string'))).toBe(true)
  })
})
