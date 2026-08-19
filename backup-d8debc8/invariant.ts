/**
 * Package-owned invariant companion for
 * `@deepseek-ai/dsh-session-projection-centrifuge`.
 *
 * Validates the card checkpoint EVENT (`fractal/card`) at write time:
 * the mechanical envelope (state/source exactly 'mechanical'), the exact
 * structure-only key set (six elements + the fixed honest-limit constant +
 * turnRef — no extra keys, no reconstructable content), and the verdict
 * value DOMAIN (null | STASIS | MOVING | recast). Well-formedness only:
 * this companion never evaluates WHICH verdict the card carries — acting on
 * a verdict is step 4's job (agent/turn-stopping), and the machine never
 * confirms the card (envelope validated, never signed).
 *
 * @module @deepseek-ai/dsh-session-projection-centrifuge/invariant
 */

/* jscpd:ignore-start -- package companions share replay and dispatch plumbing */
import type { Context } from '@deepseek-ai/cordis'
import type { Session, SessionEvent } from '@deepseek-ai/dsh-session'
import type { InvariantFailure, InvariantInstaller } from '@deepseek-ai/dsh-invariants'

const PACKAGE_NAME = '@deepseek-ai/dsh-session-projection-centrifuge'

/** Cordis companion plugin name. */
export const name = 'session-projection-centrifuge-invariant'
/** Service required before the companion can reserve package ownership. */
export const inject = ['invariants']

const SIX_ELEMENTS = ['alphaThread', 'inf0Trajectory', 'sourceRatios', 'corruption', 'verdict', 'held']
const ALLOWED_KEYS = new Set([...SIX_ELEMENTS, 'honestLimit', 'state', 'source', 'turnRef'])
const VERDICT_DOMAIN: readonly unknown[] = ['STASIS', 'MOVING', 'recast', null]
const CORRUPTION_CODES = ['L1', 'L2', 'L3', 'L4', 'V0'] as const
const HONEST_LIMIT = 'Exact-pattern verdict — resonance is human.'

function isNonNegativeInt(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0
}

/** Validate one card checkpoint payload: envelope, exact key set, value domains. */
function validateCard(value: unknown, fail: InvariantFailure): void {
  if (typeof value !== 'object' || value === null) {
    fail('fractal/card payload must be an object')
    return
  }
  const card = value as Record<string, unknown>
  const keys = Object.keys(card).sort()
  for (const key of keys) {
    if (!ALLOWED_KEYS.has(key)) fail(`fractal/card carries unexpected key ${JSON.stringify(key)}`)
  }
  for (const element of SIX_ELEMENTS) {
    if (!Object.hasOwn(card, element)) fail(`fractal/card is missing element ${JSON.stringify(element)}`)
  }
  if (card.state !== 'mechanical' || card.source !== 'mechanical') {
    fail('fractal/card envelope must be state/source mechanical')
  }
  if (card.honestLimit !== HONEST_LIMIT) fail('fractal/card honestLimit must be the fixed constant')
  if (!isNonNegativeInt(card.turnRef)) fail('fractal/card turnRef must be a non-negative int')
  if (!VERDICT_DOMAIN.includes(card.verdict)) {
    fail(`fractal/card verdict must be null or an exact verdict, got ${JSON.stringify(card.verdict)}`)
  }
  if (!Array.isArray(card.alphaThread) || !card.alphaThread.every(isNonNegativeInt)) {
    fail('fractal/card alphaThread must be an array of non-negative ints')
  }
  const strArr = (v: unknown): boolean =>
    Array.isArray(v) && v.every(item => typeof item === 'string')
  if (!strArr(card.inf0Trajectory)) fail('fractal/card inf0Trajectory must be an array of strings')
  if (!strArr(card.held)) fail('fractal/card held must be an array of strings')
  const ratios = card.sourceRatios as Record<string, unknown> | undefined | null
  if (typeof ratios !== 'object' || ratios === null
    || !isNonNegativeInt(ratios.emergent) || !isNonNegativeInt(ratios.mechanical)) {
    fail('fractal/card sourceRatios must be { emergent, mechanical } of non-negative ints')
  }
  const corruption = card.corruption as Record<string, unknown> | undefined | null
  if (typeof corruption !== 'object' || corruption === null) {
    fail('fractal/card corruption must be an object')
  } else {
    for (const code of CORRUPTION_CODES) {
      if (!isNonNegativeInt(corruption[code])) {
        fail(`fractal/card corruption ${code} must be a non-negative int`)
      }
    }
  }
}

const HELD_SURFACE_KEYS = ['count', 'held', 'source', 'state', 'turnRef']

/** Validate one held-surface payload: envelope, exact key set, structure-only. */
function validateHeldSurface(value: unknown, fail: InvariantFailure): void {
  if (typeof value !== 'object' || value === null) {
    fail('fractal/held-surface payload must be an object')
    return
  }
  const surface = value as Record<string, unknown>
  const keys = Object.keys(surface).sort()
  for (const key of keys) {
    if (!HELD_SURFACE_KEYS.includes(key)) fail(`fractal/held-surface carries unexpected key ${JSON.stringify(key)}`)
  }
  for (const key of HELD_SURFACE_KEYS) {
    if (!Object.hasOwn(surface, key)) fail(`fractal/held-surface is missing key ${JSON.stringify(key)}`)
  }
  if (surface.state !== 'mechanical' || surface.source !== 'mechanical') {
    fail('fractal/held-surface envelope must be state/source mechanical')
  }
  if (!isNonNegativeInt(surface.turnRef)) fail('fractal/held-surface turnRef must be a non-negative int')
  if (!Array.isArray(surface.held) || !surface.held.every(item => typeof item === 'string')) {
    fail('fractal/held-surface held must be an array of strings (refs)')
  }
  if (!isNonNegativeInt(surface.count) || surface.count !== (surface.held as unknown[]).length) {
    fail('fractal/held-surface count must be a non-negative int equal to held.length')
  }
}

const HELD_ENTRY_KEYS = ['class', 'coverable', 'gate', 'ref']
const HELD_CLASS_DOMAIN: readonly unknown[] = ['STASIS', 'MOVING', 'recast', null]

/** Validate one ledger entry's shape: refs/classes/verdicts only, no content. */
export function validateHeldEntry(value: unknown, fail: InvariantFailure): void {
  if (typeof value !== 'object' || value === null) {
    fail('held entry must be an object')
    return
  }
  const entry = value as Record<string, unknown>
  const keys = Object.keys(entry).sort()
  for (const key of keys) {
    if (!HELD_ENTRY_KEYS.includes(key)) fail(`held entry carries unexpected key ${JSON.stringify(key)}`)
  }
  for (const key of HELD_ENTRY_KEYS) {
    if (!Object.hasOwn(entry, key)) fail(`held entry is missing key ${JSON.stringify(key)}`)
  }
  if (typeof entry.ref !== 'string' || entry.ref === '') fail('held entry ref must be a non-empty string')
  if (entry.gate !== 'x') fail('held entry gate must be "x" (build step 5)')
  if (!HELD_CLASS_DOMAIN.includes(entry.class)) {
    fail(`held entry class must be null or an exact verdict, got ${JSON.stringify(entry.class)}`)
  }
  if (typeof entry.coverable !== 'boolean') fail('held entry coverable must be a boolean')
}

const CLASSIFY_KEYS = ['claimRef', 'class', 'source', 'state', 'turnRef']
const CLASSIFY_DOMAIN: readonly unknown[] = ['question', 'correction', 'continuation']

/** Validate one classify payload: envelope, exact key set, structure-only. */
function validateClassify(value: unknown, fail: InvariantFailure): void {
  if (typeof value !== 'object' || value === null) {
    fail('fractal/classify payload must be an object')
    return
  }
  const classify = value as Record<string, unknown>
  const keys = Object.keys(classify).sort()
  const expected = classify.class === 'correction' ? [...CLASSIFY_KEYS, 'targetRef'] : CLASSIFY_KEYS
  for (const key of keys) {
    if (!expected.includes(key)) fail(`fractal/classify carries unexpected key ${JSON.stringify(key)}`)
  }
  for (const key of expected) {
    if (!Object.hasOwn(classify, key)) fail(`fractal/classify is missing key ${JSON.stringify(key)}`)
  }
  if (classify.state !== 'mechanical' || classify.source !== 'mechanical') {
    fail('fractal/classify envelope must be state/source mechanical')
  }
  if (!isNonNegativeInt(classify.turnRef)) fail('fractal/classify turnRef must be a non-negative int')
  if (!isNonNegativeInt(classify.claimRef)) fail('fractal/classify claimRef must be a non-negative int')
  if (!CLASSIFY_DOMAIN.includes(classify.class)) {
    fail(`fractal/classify class must be question|correction|continuation, got ${JSON.stringify(classify.class)}`)
  }
  if (classify.class === 'correction') {
    if (typeof classify.targetRef !== 'string' || classify.targetRef === '') {
      fail('fractal/classify targetRef must be a non-empty string when class is correction')
    }
  }
}

/** Validate the package-owned event fields and ignore unrelated events. */
function validateEvent(event: SessionEvent, fail: InvariantFailure): void {
  if (event.type === 'fractal/card') validateCard(event.data, fail)
  if (event.type === 'fractal/held-surface') validateHeldSurface(event.data, fail)
  if (event.type === 'fractal/classify') validateClassify(event.data, fail)
}

/** Install validation for loaded and newly appended card checkpoints. */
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
 * Register the centrifuge invariant companion.
 * @param ctx - Cordis context carrying the invariant service.
 * @returns the installed registration's disposer after setup succeeds.
 */
export const apply = (ctx: Context): Promise<() => void> =>
  Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install))
