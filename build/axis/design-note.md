# DESIGN NOTE — the axis-check enforcement seam (stop-and-surface)

> Build step 4 (commission #6), DESIGN.md §5 + §7. Status: **proposal for Hermes
> to verify and apply.** The builder cannot execute; every anchor below was read
> verbatim from the checkout at `7a7c424`. Additive only. Machine proposes; the
> human attests.

This note builds ON the step-3 centrifuge design note
(`build/centrifuge/design-note.md`) and never re-derives it. Step 3 proved the
verdict is **computed** (`computeVerdict`, centrifuge `src/index.ts:58`) and
**read by nothing** (its own "Enforcement is deferred" §3). Step 4 wires the ONE
sanctioned action: on a MOVING verdict, the machine stops the descent and
surfaces the drift. Nothing else — no hold doctrine (step 5), no classifier
(step 6), no modes (step 7).

---

## 0. What "the child's return" is, in the real machinery

A sub-cell's return IS the child session's `agent/turn-stopping` boundary. The
descent machinery that produces a child session with a parent's handed axis:

- `SessionStore.fork(source, boundary?, childSessionId?)`
  (`packages/core/session/src/index.ts:1081`) creates a child whose log is the
  parent's events up to `boundary` **plus one `session/end-seed`** appended by
  the constructor when the seed does not already end in one
  (`session/src/index.ts:545-546`). The assembly unit already reads that
  boundary as "one level per seed".
- The real descent transport `subagent-fork-in-process` seeds the child with the
  parent's completed-turn prefix (`completedTurnPrefix`,
  `packages/subagent/subagent-fork-in-process/src/index.ts:48-54`) and runs it
  through `startInProcessRun`
  (`packages/subagent/subagent-in-process-driver/src/index.ts`). The child's
  turn-stopping is its ordinary loop boundary (`agent.ts:341-344`), which the
  enforcement listener observes.

The fold therefore sees, at the child's turn-stopping time: the parent's
`fractal/gate-b` handoff (seq `< seedEndSeq`) as `handoff`, and the child's own
`fractal/gate-x` (seq `> seedEndSeq`) as `declared` (fold `viewFold`,
centrifuge `src/index.ts:238-266`). `computeVerdict(handoff, declared)` is
MOVING when the two field anchors differ.

---

## 1. The enforcement listener — registration site + scope (cited)

The listener lives in a NEW package
`packages/session/session-axis-enforcement/` (one domain, its own package — the
step-3 D5 capability-seam split). It is registered in `apply(ctx)`:

```ts
export function apply(ctx: Context): void {
  ctx.inject(['sessionProjections'], (projectionCtx) => {
    projectionCtx.on('agent/turn-stopping', ({ agent }) => { … })
  })
}
```

- **Registration site:** `agent/turn-stopping` — the turn's stop boundary,
  declared at `packages/core/agent/src/runtime-types.ts:278`
  (`'agent/turn-stopping'(this: Scoped<Agent>, payload: { agent; turn; signal })`),
  dispatched serially at `packages/core/agent-loop/src/agent.ts:342`
  (`await this.dispatch.serial('agent/turn-stopping', { turn, signal })`) ONLY
  when the turn is about to return (`turnEnds && this.inbox.nextStep.length === 0`,
  `agent.ts:341`), immediately followed by `signal.throwIfAborted()` (`agent.ts:343`).
- **Scope:** the event's routing subject is `args[0].agent`
  (`packages/core/scope/src/scoped-events.generated.ts:22`). The listener is
  registered on the `projectionCtx` produced by `ctx.inject(['sessionProjections'], …)`
  — an UNTAGGED context, so `scopeTarget`'s filter admits it globally
  (`scopeOf(ctx) === undefined → return true`,
  `packages/core/scope/src/index.ts:170-185`). One standing registration
  observes every agent composed under it (the exact precedent the scope doc
  names: "a listener owned by an enclosing scope receives every descendant
  scope's events"). The listener precedent for `agent/turn-stopping` is
  `packages/core/agent-loop/tests/interception.spec.ts:214-219`, and the fused
  serial dispatch (`{ agent, turn, signal }` injected by `agentEvents`) is
  proven at `packages/core/agent/tests/agent.spec.ts:321-334` +
  `packages/core/agent/src/dispatch.ts:138-142`.
- **Event reachability mechanism (cited):** a plugin context subscribes to a
  scoped agent event with an ordinary `ctx.on('agent/turn-stopping', …)`. The
  invariant companion uses the same reachability for a different purpose with
  `ctx.on('internal/dispatch', …, { global: true })`
  (`packages/session/session-projection-centrifuge/src/invariant.ts:95-99`);
  `internal/dispatch` is emitted by the events service at the head of every
  non-internal dispatch (`vendor/cordis/src/events.ts:168-170`). The
  enforcement listener needs no `{ global: true }` — it is untagged, so it is
  admitted by the scope filter itself.

---

## 2. The verdict read path (cited)

At turn-stopping time the listener reads the fold's verdict through the
projection **snapshot read face** — the same face step 3 already proved:

```
agent.session                          (the child Session, runtime-types.ts:70)
  → ctx.sessionProjections.snapshot(session)
      (packages/session/session-projection/src/index.ts:248)
  → ProjectionSnapshot.values['fractal/fold']   (the FractalCard)
  → card.verdict                                (FractalVerdict | null)
```

The snapshot is fully synchronous and schema-validated
(`session-projection/src/index.ts:248-255`); the fold unit is registered by the
centrifuge package (`foldUnit`, centrifuge `src/index.ts:267-275`) and driven
eagerly over `session/event` (`session-projection/src/index.ts:181-183`), so at
turn-stopping time the cell already folds every child event through `step/end`
(the child's own gate-b is emitted only in the post-boundary `finally`, §3
below).

The branch is exactly one read, exactly one action:

```ts
const card = projectionCtx.sessionProjections.snapshot(agent.session).values['fractal/fold']
if (card?.verdict !== 'MOVING') return   // STASIS / recast / null: health — nothing blocks
```

`card === undefined` (the fold is not composed) is the same as `null`: no
verdict, no action — the enforcement mounts only under
`inject(['sessionProjections'])` and the fold is registered by the centrifuge
package mounted beside it.

---

## 3. The abort mechanics (cited) — with one correction to the commission's anchor

On MOVING, the listener does two things in order:

```ts
agent.session.append('fractal/axis-moved', { state:'mechanical', source:'mechanical', turnRef, verdict:'MOVING' })
agent.cancel({ kind: 'hook', reason: AXIS_DRIFT_REASON })
```

The refusal is the loop's own abort path:

1. `agent.cancel(cause)` (`packages/core/agent-loop/src/agent.ts:143-149`) calls
   `this.phase.abort.abort(cause)`, aborting the turn's `AbortController`. This
   is the ONLY public abort: the listener receives `signal: AbortSignal` (not
   the controller), so it cannot abort the signal directly — `agent.cancel` is
   the seam. `AgentCancelCause` is `{ kind: 'hook'; reason: string }`
   (`packages/core/session/src/types.ts:143-147`); the `hook` arm is the
   plugin-enforced stop, and `reason` is a FIXED constant, never content.
2. The serial dispatch returns, and the loop's `signal.throwIfAborted()`
   (`agent.ts:343`) throws `signal.reason` into the `catch`
   (`agent.ts:348-352`): `turnEnds = { kind: 'aborted', reason: signal.reason }`,
   then rethrows.
3. The turn dies aborted. The rethrown error is contained at the driver
   boundary (`kick()`, `agent.ts:219-232`).

**Correction to the commission's verified anchor.** The commission's summary
states the post-loop `gate-b` (line 364), `card` (381), and `turn/end` (428)
"never emit" on abort. That is **not what the code does**: those three appends
live in the turn's `finally` block (`agent.ts:362-432`; the gate-b append at
`agent.ts:370`, the card append at `agent.ts:414`, the turn/end append at
`agent.ts:428`), and a `finally` runs even when the `catch` rethrows. So on an
enforcement abort the log DOES gain `fractal/gate-b`, `fractal/card`, and
`turn/end` — but `turn/end` carries
`reason: { kind: 'aborted', reason: { kind: 'hook', reason: 'fractal-axis-drift' } }`
instead of `{ kind: 'completed' }`. **The observable refusal is the aborted
turn/end reason, not the absence of turn/end.** The surface event lands BEFORE
those three (the listener appends it at the turn-stopping boundary, which
precedes the finally). A subagent run surfaces this as `stopReason: 'aborted'`
(`packages/subagent/subagent-in-process-driver/src/index.ts:48-65`, `222-232`).

This correction does not change the design — it sharpens the test (a)
assertion: the child's turn refuses the return **because** `turn/end.reason.kind
=== 'aborted'`, with `fractal/axis-moved` in the log.

---

## 4. The surface event — `fractal/axis-moved` (log-only, structure-only)

Log-only, no `SurfaceOp` — exactly like `fractal/gate-*` and `fractal/card`
(not in `SurfaceEventType`, `packages/core/session/src/types.ts:451-454`). The
payload is **four fields**:

| Field | Type | Meaning |
| --- | --- | --- |
| `state` | `'mechanical'` | envelope — the machine never attests (DESIGN.md §5) |
| `source` | `'mechanical'` | learning-aligner mark (xyzab-one-flow.md) |
| `turnRef` | `number` | seq of the child's enclosing `turn/start` — pins the drift inside the child's bracket |
| `verdict` | `'MOVING'` | the verdict that fired; this event EXISTS only on drift, so the literal is fixed |

**Structure-only, by construction:** `turnRef` is an event seq (a ref), `verdict`
is a fixed literal, `state`/`source` are fixed literals. There is no message
text, no model output, no prompt content, no claim text. The drift's exact two
field anchors are NOT duplicated here — they are already durable in the log
(the parent's `fractal/gate-b.nextAxis.field.anchor` and the child's
`fractal/gate-x.field.anchor`), and `turnRef` points at the child's bracket that
declared the drifted field. Carrying the anchors would force the enforcement to
re-read the fold's inputs (a second read of drift details), which prohibition
(b)'s "one reader, one action" posture rejects. The event marks the drift
moment; the human reads the log for the drift detail.

The invariant companion (`src/invariant.ts`) validates the write-time shape:
envelope `state/source === 'mechanical'`, `verdict === 'MOVING'`, `turnRef` a
non-negative int, and the EXACT key set `{ state, source, turnRef, verdict }` —
no extra keys, no reconstructable content. It validates the verdict DOMAIN
(`'MOVING'`), never whether the verdict *should* be MOVING (the machine never
confirms its own drift).

---

## 5. STASIS = health — the no-op proof sketch

The listener is a pure branch on the verdict, and its non-MOVING arm is a
`return` before any effect. Therefore:

- **STASIS** (`fieldsEqual && delta sets differ`): `card.verdict !== 'MOVING'`
  → `return` → no `append`, no `cancel`. The child's turn-stopping continues to
  the loop's `signal.throwIfAborted()` (still un-aborted) and the turn closes
  normally (`turn/end.reason.kind === 'completed'`, card emitted, no surface
  event). Proven by test (b).
- **recast** (`fieldsEqual && delta sets equal`) and **null** (fresh start /
  pre-x-gate): identical no-op. A fresh parent session has `seedEndSeq === null`
  → `handoff === null` → `verdict === null` → no-op. Proven by the same test's
  null/recast arms.

The negative case is asserted directly: the STASIS child's log contains no
`fractal/axis-moved`, the cancel spy is not called, and (in the real-loop arm)
the turn returns completed.

---

## 6. Deviations from DESIGN.md (each with its forcing reason)

- **D6 — the surface event carries the verdict + turnRef, not the two drifted
  field tokens.** DESIGN.md §5 says "surfaces the drift" and §7 defines drift as
  "the fields differ". A literal reading could put the two differing field
  anchors INTO the surface event. I carry only `verdict: 'MOVING'` + `turnRef`.
  Forcing reason: the two anchors are already durable in the log (parent gate-b
  handoff, child gate-x field), and the enforcement must not re-read the fold's
  inputs to copy them out — prohibition (b) allows "the one reader, the one
  action", and prohibition (c) is met most narrowly by a marker, not a copy.
  The event marks the moment; `turnRef` locates the child's bracket; the log
  holds the detail.

- **D7 — at mechanical emission every real descent is MOVING; STASIS is only
  provable at the unit level.** DESIGN.md §7 says the child's field is "copied
  byte-exact from the parent's handoff (`child.axis.field := parent.nextAxis.field`)".
  The step-2 loop driver does NOT copy: it emits `field.anchor = claimRef` (the
  child's OWN claim seq) at `agent.ts:307-315`, and its gate-b handoff carries
  `nextAxis.field.anchor = this.turnGate.claimRef` (the parent's own claim) at
  `agent.ts:377`. A fork child therefore declares a field that differs from the
  parent's handoff on every real descent → MOVING every time. Forcing reason:
  the inheritance emission is a LATER commission's concern (it needs the real
  ∞0′ handoff machinery of steps 5–7); step 4's job is to enforce the verdict
  the fold honestly computes — and the honest mechanical reading is "the child
  did not inherit". The STASIS path is proven by constructing a child whose
  gate-x declares the same anchor (test b).

- **D8 — the refusal is an aborted `turn/end`, and the post-boundary
  gate-b/card/turn-end still emit.** DESIGN.md §5 says the machine "refuses the
  return"; the commission's anchor glossed this as "gate-b/card/turn-end never
  emit". The real loop emits them in the `finally` (`agent.ts:362-432`) with
  `turn/end.reason = { kind: 'aborted', … }`. Forcing reason: the abort
  rethrow cannot skip the `finally`; the observable refusal is the aborted
  turn/end reason (and the subagent seam's `stopReason: 'aborted'`), not the
  absence of boundary events. See §3.

---

## 7. The x-gate / mode note (human-only; scoped separately with the attester)

Gate-x is emitted by the loop driver as `field: { anchor: claimRef }` and
`delta: []` ONLY (`agent.ts:307-315`); the surrounding comment (`agent.ts:298-301`)
states that `mode` (inherited vs anchored) is the human's x-gate confirmation
(DESIGN.md §7) and is NOT emitted. Consequence for step 4, documented and NOT
built:

- **At a fresh start there is no mechanical false-declaration to catch.** The
  emitted `anchor` is the claim's own event seq — the field's birth reference —
  so a fresh start's field is always correctly anchored by construction. The
  mechanical check has nothing to compare (no handoff → `verdict: null`), and
  the enforcement no-ops.
- **`mode` stays human-only.** The machine never emits `inherited`/`anchored`;
  the human confirms it at the x-gate. That confirmation (the "field
  false-declaration" catch, DESIGN.md §7 line 51) is **not** this commission:
  it is scoped separately with the attester and the x-gate confirmation surface
  named in the commission (see the build-step-4 scope statement). Step 4 builds
  no x-gate surface, no confirmation, no mode emission, and no correction.

**Exact scope proposed for the x-gate confirmation note:** the x-gate
confirmation surface (mode emission, the human's inherited/anchored
confirmation, and the fresh-start false-declaration catch) is deferred to the
attester-facing commission and is OUT of build step 4. Step 4 only documents
that fresh starts carry no mechanically catchable false-declaration (anchor =
claim's own seq) and that `mode` is human-only.

---

## 8. The three prohibitions, by construction (DESIGN.md §5 line 32)

- **(a) Never attests.** The enforcement module registers one listener and, on
  MOVING, appends one log-only event and calls `agent.cancel`. It references no
  attestation seam (the static test (d) greps for the channel names and finds
  none). `agent.cancel` is cancellation, not a narration; the surface event's
  envelope is `state: 'mechanical', source: 'mechanical'`.
- **(b) Never acts on MOVING beyond stop-and-surface.** abort + log + wait.
  The listener has no retry, no self-correction, no re-declaration, no
  auto-continuation. One reader, one action.
- **(c) Never stores content.** The surface event carries `turnRef` (a seq),
  `verdict` (a literal), and two envelope literals. The abort reason is the
  fixed constant `'fractal-axis-drift'`.

---

## 9. Files in this directory

- `axis-enforcement-index.ts` → new package `src/index.ts` (the listener).
- `axis-enforcement-invariant.ts` → new package `src/invariant.ts` (the
  write-time companion).
- `axis-enforcement.spec.ts` → new package `tests/axis-enforcement.spec.ts`
  (the vitest battery: (a) MOVING abort + real fork descent, (b) STASIS no-op,
  (d) fail-closed runtime).
- `axis-invariant.spec.ts` → new package `tests/axis-invariant.spec.ts`
  (the vitest battery: (e) structure-only, through the invariant companion).
- `patch-specs/*.patch-spec.md` — the additive patch specs (6 targets).
- `test/` — the shell battery: static (c)/(d), unit runner, regression.
