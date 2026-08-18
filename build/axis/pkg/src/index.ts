/**
 * The axis-check enforcement seam (DESIGN.md §5 + §7 — build step 4): the ONE
 * code path that reads the fold's verdict outside `computeVerdict` and acts on
 * it. The ONLY sanctioned action is stop-and-surface: a MOVING child refuses
 * its return through the real `agent/turn-stopping` cancellation, and the
 * drift is surfaced as a durable log-only session event (`fractal/axis-moved`),
 * structure-only, state/source mechanical. Fail-closed: grants nothing,
 * confirms nothing; the drift is logged, un-papered, waiting for the human.
 *
 * STASIS = health: the listener reads the verdict and returns without effect
 * for STASIS, recast, and null — content moves, the axis is held.
 *
 * The three prohibitions are structural here:
 *   (a) never attests — this module registers no attestation seam and opens no
 *       attestation channel; it only appends a log-only event and cancels the
 *       turn. It is not a denial narration.
 *   (b) never acts on MOVING beyond stop-and-surface — abort + log + wait; no
 *       retries, no self-correction, no re-declaration, no auto-continuation.
 *   (c) never stores content — the surface event carries refs (turnRef seq) and
 *       the verdict literal only; the abort reason is a fixed constant.
 *
 * @module @deepseek-ai/dsh-session-axis-enforcement
 */

import type { Context } from '@deepseek-ai/cordis'
// Type-only: brings the `agent/turn-stopping` event declaration into the cordis
// `Events` merge (dsh-agent `runtime-types.ts`), so `ctx.on` type-checks.
import type {} from '@deepseek-ai/dsh-agent'
// Type-only: applies the `ctx.sessionProjections` Context merge.
import type {} from '@deepseek-ai/dsh-session-projection'
// Type-only: applies the `fractal/fold` SessionProjectionMap key declaration,
// so `values['fractal/fold']` types as the card (FractalCard).
import type {} from '@deepseek-ai/dsh-session-projection-centrifuge/types'

export const name = 'session-axis-enforcement'
/** This package consumes no mandatory service: it mounts only when the registry is composed. */
export const inject: string[] = []

/**
 * The fixed, structure-only cancellation cause (never derived from content).
 * It becomes the durable `turn/end.reason.reason` of the refused return.
 */
export const AXIS_DRIFT_REASON = 'fractal-axis-drift' as const

/**
 * Register the single enforcement listener on `agent/turn-stopping` — the
 * turn's stop boundary — under the session-projection registry, so the fold
 * read is available at the child's return.
 *
 * Returns the inject fiber so composition (`ctx.plugin`) awaits the listener
 * registration before the plugin is ACTIVE — a listener that must not be
 * raced by a turn that stops before it exists.
 *
 * @param ctx - registrant context.
 */
export function apply(ctx: Context): ReturnType<Context['inject']> {
  return ctx.inject(['sessionProjections'], (projectionCtx) => {
    projectionCtx.on('agent/turn-stopping', ({ agent }) => {
      // THE single sanctioned verdict read (outside computeVerdict): the fold's
      // card through the projection snapshot read face.
      const card = projectionCtx.sessionProjections.snapshot(agent.session).values['fractal/fold']
      // STASIS / recast / null (and a fold that is not composed): health —
      // nothing blocks, content moves, the axis is held.
      if (card?.verdict !== 'MOVING') return
      // (b) SURFACE the drift — durable, log-only, structure-only.
      agent.session.append('fractal/axis-moved', {
        state: 'mechanical',
        source: 'mechanical',
        turnRef: agent.session.events.findLast(event => event.type === 'turn/start')?.seq ?? -1,
        verdict: 'MOVING',
      })
      // (a) STOP the descent — refuse the return via the real cancellation seam.
      agent.cancel({ kind: 'hook', reason: AXIS_DRIFT_REASON })
    })
  })
}

export default apply
