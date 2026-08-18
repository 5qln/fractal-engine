/**
 * Package-owned invariant companion for
 * `@deepseek-ai/dsh-session-axis-enforcement`.
 *
 * Validates the surface EVENT (`fractal/axis-moved`) at write time: the
 * mechanical envelope (state/source exactly 'mechanical'), the exact
 * structure-only key set ({ state, source, turnRef, verdict } — no extra keys,
 * no reconstructable content), and the verdict DOMAIN (exactly 'MOVING' — this
 * event exists only on drift). Well-formedness only: this companion never
 * evaluates whether the verdict SHOULD be MOVING — acting on a verdict is the
 * enforcement listener's job, and the machine never confirms its own drift.
 *
 * @module @deepseek-ai/dsh-session-axis-enforcement/invariant
 */

/* jscpd:ignore-start -- package companions share replay and dispatch plumbing */
import type { Context } from '@deepseek-ai/cordis'
import type { Session, SessionEvent } from '@deepseek-ai/dsh-session'
import type { InvariantFailure, InvariantInstaller } from '@deepseek-ai/dsh-invariants'

const PACKAGE_NAME = '@deepseek-ai/dsh-session-axis-enforcement'

/** Cordis companion plugin name. */
export const name = 'session-axis-enforcement-invariant'
/** Service required before the companion can reserve package ownership. */
export const inject = ['invariants']

const ALLOWED_KEYS = ['state', 'source', 'turnRef', 'verdict'] as const

function isNonNegativeInt(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0
}

/** Validate one surface-event payload: envelope, exact key set, value domains. */
function validateAxisMoved(value: unknown, fail: InvariantFailure): void {
  if (typeof value !== 'object' || value === null) {
    fail('fractal/axis-moved payload must be an object')
    return
  }
  const event = value as Record<string, unknown>
  const keys = Object.keys(event).sort()
  for (const key of keys) {
    if (!(ALLOWED_KEYS as readonly string[]).includes(key)) {
      fail(`fractal/axis-moved carries unexpected key ${JSON.stringify(key)}`)
    }
  }
  for (const key of ALLOWED_KEYS) {
    if (!Object.hasOwn(event, key)) fail(`fractal/axis-moved is missing ${JSON.stringify(key)}`)
  }
  if (event.state !== 'mechanical' || event.source !== 'mechanical') {
    fail('fractal/axis-moved envelope must be state/source mechanical')
  }
  if (event.verdict !== 'MOVING') {
    fail(`fractal/axis-moved verdict must be 'MOVING', got ${JSON.stringify(event.verdict)}`)
  }
  if (!isNonNegativeInt(event.turnRef)) {
    fail('fractal/axis-moved turnRef must be a non-negative int')
  }
}

/** Validate the package-owned event fields and ignore unrelated events. */
function validateEvent(event: SessionEvent, fail: InvariantFailure): void {
  if (event.type === 'fractal/axis-moved') validateAxisMoved(event.data, fail)
}

/** Install validation for loaded and newly appended surface events. */
const install: InvariantInstaller = Object.assign((ctx: Context, fail: InvariantFailure) => {
  for (const session of ctx.sessions.list()) {
    for (const event of session.events) validateEvent(event, fail)
  }
  ctx.on('internal/dispatch', (_mode, eventName, args) => {
    if (eventName !== 'session/event') return
    const event = (args as [Session, SessionEvent])[1]
    validateEvent(event, fail)
  }, { global: true })
}, { inject: ['sessions'] })
/* jscpd:ignore-end */

/**
 * Register the axis-enforcement invariant companion.
 * @param ctx - Cordis context carrying the invariant service.
 * @returns the installed registration's disposer after setup succeeds.
 */
export const apply = (ctx: Context): Promise<() => void> =>
  Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install))
