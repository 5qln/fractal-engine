/**
 * Package-owned invariant companion for
 * `@deepseek-ai/dsh-session-creator-boot`.
 *
 * Validates the boot-refusal EVENT (`fractal/boot-refusal`) at write time: the
 * mechanical envelope, the exact structure-only key set, and the reason domain.
 * Structure-only, never a verdict read: this companion never evaluates WHETHER
 * the boot predicate should refuse — it validates the refusal's SHAPE only.
 *
 * @module @deepseek-ai/dsh-session-creator-boot/invariant
 */

/* jscpd:ignore-start -- package companions share replay and dispatch plumbing */
import type { Context } from '@deepseek-ai/cordis'
import type { Session, SessionEvent } from '@deepseek-ai/dsh-session'
import type { InvariantFailure, InvariantInstaller } from '@deepseek-ai/dsh-invariants'

const PACKAGE_NAME = '@deepseek-ai/dsh-session-creator-boot'

/** Cordis companion plugin name. */
export const name = 'session-creator-boot-invariant'
/** Service required before the companion can reserve package ownership. */
export const inject = ['invariants']

const BOOT_REFUSAL_KEYS = ['artifactRef', 'heldPendingCount', 'reason', 'source', 'state']
const BOOT_REFUSAL_REASONS: readonly unknown[] = ['unattested', 'attested-but-held']

function isNonNegativeInt(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0
}

/** Validate one boot-refusal payload: envelope, exact key set, structure-only. */
function validateBootRefusal(value: unknown, fail: InvariantFailure): void {
  if (typeof value !== 'object' || value === null) {
    fail('fractal/boot-refusal payload must be an object')
    return
  }
  const refusal = value as Record<string, unknown>
  const keys = Object.keys(refusal).sort()
  for (const key of keys) {
    if (!BOOT_REFUSAL_KEYS.includes(key)) fail(`fractal/boot-refusal carries unexpected key ${JSON.stringify(key)}`)
  }
  for (const key of BOOT_REFUSAL_KEYS) {
    if (!Object.hasOwn(refusal, key)) fail(`fractal/boot-refusal is missing key ${JSON.stringify(key)}`)
  }
  if (refusal.state !== 'mechanical' || refusal.source !== 'mechanical') {
    fail('fractal/boot-refusal envelope must be state/source mechanical')
  }
  if (typeof refusal.artifactRef !== 'string' || refusal.artifactRef === '') {
    fail('fractal/boot-refusal artifactRef must be a non-empty string (a durable ref)')
  }
  if (!BOOT_REFUSAL_REASONS.includes(refusal.reason)) {
    fail(`fractal/boot-refusal reason must be unattested|attested-but-held, got ${JSON.stringify(refusal.reason)}`)
  }
  if (!isNonNegativeInt(refusal.heldPendingCount)) {
    fail('fractal/boot-refusal heldPendingCount must be a non-negative int')
  }
}

/** Validate the package-owned event and ignore unrelated events. */
function validateEvent(event: SessionEvent, fail: InvariantFailure): void {
  if (event.type === 'fractal/boot-refusal') validateBootRefusal(event.data, fail)
}

/** Install validation for loaded and newly appended boot-refusal events. */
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
 * Register the boot-reader invariant companion.
 * @param ctx - Cordis context carrying the invariant service.
 * @returns the installed registration's disposer after setup succeeds.
 */
export const apply = (ctx: Context): Promise<() => void> =>
  Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install))
