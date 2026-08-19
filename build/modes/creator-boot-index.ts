/**
 * The Creator-mode boot reader (DESIGN.md §8 line 60, build step 7): reads an
 * authoring run's card and reports whether its artifact is a cell at the next
 * boot. A pure MECHANICAL READER — it never decides cell-ness (the predicate
 * transcribes the human's attestation, which was decided at authoring time),
 * and it NEVER reads the verdict (step 4's enforcement listener stays the
 * single MOVING action reader).
 *
 * @module @deepseek-ai/dsh-session-creator-boot
 */

import type { Context } from '@deepseek-ai/cordis'
import type { FractalCard, SessionEvent } from '@deepseek-ai/dsh-session'

/**
 * THE BOOT PREDICATE, VERBATIM (DESIGN.md §8 line 60): an artifact is a cell at
 * next boot iff its card was attested AND no held-pending gate remains on the
 * authoring run. The predicate is EXACTLY `attested === true &&
 * held-pending count === 0` — the boot never decides cell-ness; it mechanically
 * transcribes the attestation the human already recorded.
 */
export function isCell(attested: boolean, heldPendingCount: number): boolean {
  return attested === true && heldPendingCount === 0
}

/**
 * Whether the authoring run's log records the HUMAN's attestation: the step-6
 * closure (a `fractal/gate-x` with `state: 'attested'` and `source: 'emergent'`
 * — the human-carried mark). A machine-attested gate (`source: 'mechanical'`)
 * does NOT count — L3's false-authority arm stays load-bearing.
 */
export function runAttested(events: readonly SessionEvent[]): boolean {
  return events.some(event =>
    event.type === 'fractal/gate-x'
    && event.data.state === 'attested'
    && event.data.source === 'emergent',
  )
}

/** One authoring run's boot report — structure only (booleans + a count). */
export interface AuthoringRunRead {
  /** The boot predicate's result: cell iff attested and no held-pending gate remains. */
  cell: boolean
  /** Whether the run records the human's attestation. */
  attested: boolean
  /** The open held-pending count (the fold card's `held.length`). */
  heldPendingCount: number
}

/**
 * Read one authoring run and report the boot predicate. Reads EXACTLY two facts:
 * (1) `attested` from the log's `fractal/gate-x` state/source literals, and
 * (2) `heldPendingCount` from the fold card's `held.length`. It reads NEITHER
 * `card.verdict` nor any other card element — the no-verdict-read constraint
 * (step 4's single MOVING reader) holds by construction.
 */
export function readAuthoringRun(
  events: readonly SessionEvent[],
  card: FractalCard,
): AuthoringRunRead {
  const attested = runAttested(events)
  const heldPendingCount = card.held.length
  return { cell: isCell(attested, heldPendingCount), attested, heldPendingCount }
}

/** The reason an artifact is refused — structure-only (a fixed literal). */
export type BootRefusalReason = 'unattested' | 'attested-but-held'

/**
 * The refusal reason for a run the boot predicate read as not-a-cell. Never a
 * verdict, never content: `'unattested'` when `attested === false`;
 * `'attested-but-held'` when attested but a held-pending gate remains.
 */
export function refusalReason(read: AuthoringRunRead): BootRefusalReason | undefined {
  if (read.cell) return undefined
  return read.attested ? 'attested-but-held' : 'unattested'
}

/** The `fractal/boot-refusal` payload for a not-a-cell artifact (structure-only:
 * a ref, a fixed literal, a count). The boot integration appends it when the
 * predicate reads not-a-cell; this builder owns the shape, never the append. */
export function bootRefusalPayload(
  read: AuthoringRunRead,
  artifactRef: string,
): { artifactRef: string; reason: BootRefusalReason; heldPendingCount: number; state: 'mechanical'; source: 'mechanical' } | undefined {
  const reason = refusalReason(read)
  if (reason === undefined) return undefined
  return { artifactRef, reason, heldPendingCount: read.heldPendingCount, state: 'mechanical', source: 'mechanical' }
}

/** The boot reader mounts only when the projection registry is composed. */
export const inject: string[] = []

/**
 * Register the boot reader. The full discovery (scanning the user preset root
 * for `fractal.manifest.yml` directories) and persistence read (the authoring
 * session's fold checkpoint) are the step-8 integration; step 7 ships the pure
 * predicate above and the refusal LOG when a consumer invokes it. The apply is
 * therefore a no-op registration: it owns no subscription and touches no
 * session, exactly like the centrifuge's optional-mount `inject` pattern.
 * @param ctx - registrant context.
 */
export function apply(_ctx: Context): void {
}

export default apply
