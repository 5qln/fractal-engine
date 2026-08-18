# DESIGN NOTE — the centrifuge projection domain + the signature card

> Build step 3 (commission #5), DESIGN.md §5 + §7. Status: **proposal for Hermes
> to verify and apply.** The builder cannot execute; every anchor below was read
> verbatim from the checkout at `221c7a1`. Additive only. Machine proposes; the
> human attests.

---

## 0. The surface-fold vs the centrifuge-fold (the one distinction that matters)

`packages/core/session/src/surface.ts` (`SurfaceFoldReplacement`,
`SurfaceFoldResult`, `foldSurface`, `SurfaceManager`) is the **model-visible**
fold: it replays `surfaceOp` markers over message-producing events
(`user/message`, `assistant/message`, `tool/result`) to produce the ordered LLM
history (`surface.ts:387` `foldSurface`, `surface.ts:117`
`SurfaceFoldReplacement`). Its nodes are **surface seqs**, and a `replace` op
shadows a range of the model transcript (`surface.ts:401-418`).

The centrifuge fold is a **projection-domain** state machine, not a surface
replacement. It registers on `ctx.sessionProjections`
(`packages/session/session-projection/src/index.ts:171` `SessionProjectionRegistry`),
is driven eagerly over **every** committed `session/event`
(`session-projection/src/index.ts:181-183`), and its `apply` returns the SAME
reference for uninteresting events (`session-projection/src/index.ts:60-60`,
`414-423`). It never touches `surfaceOp`, never produces model history, and is
"a reading of the log, never a second authority" (DESIGN.md §5). Conflating the
two is the exact defect this note exists to prevent: the centrifuge fold has
**no** `SurfaceOp`, no `nodes`, and no replacement machinery — it holds
references, counts, and a verdict.

---

## 1. The projection domain (DESIGN.md §5)

Two keys, both merged into `SessionProjectionMap` by declaration merging
through `@deepseek-ai/dsh-session-projection/types` (`session-projection/src/types.ts:17`),
exactly like `todos` (`tool-todo/src/types.ts:15-23`) and `goal`
(`goal/src/types.ts:102-111`). Both live in a new package
`packages/session/session-projection-centrifuge/` (see the package patch spec).

### 1.1 `fractal/fold` — one fold unit per session (the signature card)

**Key:** `'fractal/fold'` · **wire value:** `FractalCard` (the six-element card,
§2 below) · **stateVersion:** `1`.

**State** (`FoldState`, plain JSON — see `centrifuge-index.ts`):

| Field | Type | Meaning |
| --- | --- | --- |
| `gateXs` | `{ seq, field, delta, claimRef }[]` | every `fractal/gate-x` seen (seed + own) |
| `gateBs` | `{ seq, nextAxis, nextClaimRef }[]` | every `fractal/gate-b` seen |
| `seedEndSeq` | `number \| null` | seq of the **last** `session/end-seed` (own boundary); `null` = fresh log |
| `alphaThread` | `number[]` | `fractal/gate-y.patternRef` seqs, in order |
| `inf0Trajectory` | `string[]` | non-empty `fractal/gate-b.nextClaimRef` values |
| `sourceEmergent` / `sourceMechanical` | `number` | tally of gate `source` marks |
| `corruption` | `{ L1, L2, L3, L4, V0 }` | the five-code count (§4) |
| `held` | `string[]` | held-gate refs (empty at mechanical emission; hold doctrine = step 6) |
| `claimSeen` / `claimIsHuman` / `turnHasToolCall` | `boolean` | per-turn corruption windows |

**`init()`** returns the empty state (all zero/empty, `seedEndSeq: null`).

**`apply(state, event)`** (pure, synchronous, same-reference when uninterested):
folds the gate chain and the turn/claim windows. Full body in
`centrifuge-index.ts`; the summary:

- `session/end-seed` → `seedEndSeq = event.seq` (last-wins — the session's own boundary).
- `turn/start` → reset the three per-turn windows.
- `user/message` → the turn's first is the claim; its `source.kind === 'user'`
  decides `claimIsHuman` (L1). A later `plugin`-source message increments L2.
- `tool/call` / `tool/code-dispatch` → `turnHasToolCall = true` (L4).
- `fractal/gate-x` → record `{ seq, field, delta, claimRef }`; tally `source`;
  L1 if the claim was machine-authored; L3 if `source: mechanical` with a
  non-mechanical `state`.
- `fractal/gate-y` → push `patternRef`; tally `source`; L3.
- `fractal/gate-z` / `fractal/gate-a` → tally `source`; L3.
- `fractal/gate-b` → record `{ seq, nextAxis, nextClaimRef }`; push `nextClaimRef`
  when non-empty; tally `source`; L3; L4 if the turn had no tool call; V∅ if
  `nextClaimRef === ''`.

**`view(state)`** computes the card. The verdict is the **only** place drift is
decided, and it is decided as a reading, never an action:

- `handoff` = the **last** `fractal/gate-b` whose `seq < seedEndSeq` (the
  parent's handoff), else `null` (fresh start).
- `declared` = the **first** `fractal/gate-x` whose `seq > seedEndSeq` (the
  session's own axis), else the first `fractal/gate-x` for a fresh log, else `null`.
- `verdict = computeVerdict(handoff, declared)` (§3).

### 1.2 `fractal/assembly` — one assembly unit under the root (the descent lineage)

**Key:** `'fractal/assembly'` · **wire value:** `FractalLineage`
(`{ lineage: number[], depth: number }`) · **stateVersion:** `1`.

**State** (`AssemblyState`): `{ levels: number[][] }` — one list per seed level.

**`init()`** → `{ levels: [[]] }`.

**`apply(state, event)`**:
- `session/end-seed` → push a fresh level (`levels` gains an empty list).
- `fractal/gate-x` → record `claimRef` as that level's **first** claim (skip if
  already claimed). The first claim per seed level is that cell's S.
- everything else → same reference.

**`view(state)`** → `lineage = levels.filter(nonempty).map(level => level[0])`,
`depth = lineage.length`.

Why this reconstructs the descent: a fork child's log is the parent's full log
(seed) plus a new `session/end-seed` (`session/src/index.ts:545-547`), so each
seed level is one ancestor cell. The child's `lineage` is `[rootClaim, …,
parentClaim, selfClaim]`; the root's is `[rootClaim]`. This is the
"lineage-linked" assembly: under the root, the whole descent chain is one
ordered list of claim refs.

---

## 2. The signature card — six elements, exact field names and types

The card value is `FractalCard`, declared in `packages/core/session/src/types.ts`
(so the `fractal/card` event can carry it). The six elements are **exactly**:

| # | Element | Field name | Type |
| --- | --- | --- | --- |
| 1 | α thread | `alphaThread` | `number[]` (ordered `fractal/gate-y.patternRef` seqs) |
| 2 | ∞0′ trajectory | `inf0Trajectory` | `string[]` (ordered non-empty `fractal/gate-b.nextClaimRef`) |
| 3 | source ratios | `sourceRatios` | `{ emergent: number; mechanical: number }` |
| 4 | corruption count | `corruption` | `{ L1: number; L2: number; L3: number; L4: number; V0: number }` |
| 5 | STASIS/MOVING verdict | `verdict` | `'STASIS' \| 'MOVING' \| 'recast' \| null` |
| 6 | held list | `held` | `string[]` |

Plus one **fixed constant** (not an element, and never content):
`honestLimit: 'Exact-pattern verdict — resonance is human.'` — the §7 honest
limit "stated on the card itself" (DESIGN.md §7 line 53).

The **event envelope** (not card elements) is `state: 'mechanical'`,
`source: 'mechanical'`, `turnRef: number` — the same envelope the five
`fractal/gate-*` events carry (`session/src/types.ts:242-253` `FractalGateBase`).
The verdict type is the full three-valued exact set from §7 (`STASIS` / `MOVING`
/ `recast`); `null` is the mechanical-emission value (no drift computed by the
loop driver — see deviation D2).

---

## 3. The verdict mechanics (DESIGN.md §7 — compute, do not enforce)

`computeVerdict(handoff, declared)` in `centrifuge-index.ts`, exported for the
test. Exact rule:

- `null` when `handoff === null || declared === null` (fresh start / pre-x-gate).
- `MOVING` iff the fields differ (`handoff.field.anchor !== declared.field.anchor`
  or a differing `mode`). **`delta` never enters the MOVING test** (DESIGN.md §7
  line 49).
- `recast` iff fields equal AND the delta **sets** are equal (order-insensitive,
  de-duplicated).
- `STASIS` iff fields equal AND the delta sets differ.

The field token is `{ mode: 'inherited' | 'anchored', anchor: number }`; `mode`
is the human's x-gate confirmation and is absent at mechanical emission, so the
mechanical comparison reduces to the `anchor` (the field's birth reference). The
honest limit rides the card: exact-pattern verdict, resonance is human.

**Enforcement is deferred.** Prohibition (b) is met by construction for THIS
commission: `computeVerdict` is called in `viewFold` only; the assembly unit
does not read it; nothing else in the package reads or branches on it. Step 4
wires the `agent/turn-stopping` enforcement.

---

## 4. Derivations (PROPOSALS, clearly marked)

### 4.1 Source ratios — `sourceRatios` (mechanical, not a proposal)

Tally the `source` field of every `fractal/gate-*` event
(`FractalGateBase.source`, `session/src/types.ts:247-248`): `emergent` +
`mechanical`. The loop driver emits `source: 'mechanical'` for all five
(`agent-loop/src/agent.ts:308-315`, `459-467`, `477-484`, `328-335`, `370-379`),
so the mechanical ratio is `5` per turn and `emergent` is `0` until the human
(or the hold doctrine, step 6) marks a transition emergent. This is a faithful
reading of "machine proposes, human confirms" (DESIGN.md §5 line 30).

### 4.2 Corruption count — `corruption` (**PROPOSAL**)

The five codes are 5qln doctrine (`kernel.txt` line 9: `L1 L2 L3 L4 V∅`). The
harness **cannot** read doctrine semantics — it can only count structural
fixtures. The mapping below is a **PROPOSAL** (flagged to Amihai/Hermes for
review); each code maps to one structural fixture, non-overlapping:

| Code | Doctrine | Mechanical detection (PROPOSAL) | Log fixture |
| --- | --- | --- | --- |
| **L1** steering | the spark's S is not human-verbatim | a turn's **claim** `user/message` has `source.kind !== 'user'` | `user/message` at the turn's first position |
| **L2** ghost-origination | the cycle writes its own evidence/calibration | a **non-claim** `user/message` with `source.kind === 'plugin'` | `user/message` with `source.kind === 'plugin'` (machine-injected) |
| **L3** false authority | a structural pass narrated as certification | a `fractal/gate-*` with `source: 'mechanical'` but `state !== 'mechanical'` | a gate event the machine emits with `state: 'attested'`/`'held-pending'` |
| **L4** decoration | fixtures pass, no emergence | a `fractal/gate-b` return whose turn had **zero** `tool/call` | a full gate chain with no behavioral trial |
| **V∅** dead-ending | promotion/return without a recorded ∞0′ | a `fractal/gate-b` with `nextClaimRef === ''` | the loop driver's empty `nextClaimRef` |

**Honest over-count, stated:** the loop driver emits `source: mechanical`,
`state: mechanical`, and `nextClaimRef: ''` everywhere (step 2's minimal form —
`build/harness-patch/README.md` §3), so **at mechanical emission every turn
counts `L4` + `V∅` and no turn is clean.** That is not a defect of the fold; it
is the honest reading of a loop driver that has not yet been given the ∞0′ and
hold machinery (steps 4–7). The counts become discriminating exactly when those
machineries emit non-empty `nextClaimRef` / non-mechanical `state` / emergent
`source`.

### 4.3 The ∞0′ trajectory — `inf0Trajectory` (mechanical, not a proposal)

Ordered non-empty `fractal/gate-b.nextClaimRef` values. The loop driver emits
`nextClaimRef: ''` (`agent-loop/src/agent.ts:378`), so this is empty at
mechanical emission; the field exists and fills once a later commission emits a
real ∞0′.

---

## 5. Checkpoint emission sites (turn/end; session disposal)

The design says "checkpointed at `turn/end` and session disposal" (DESIGN.md §5
line 29). There are **two** checkpoint surfaces, and they are deliberately kept
separate:

### 5.1 turn/end — the card checkpoint EVENT (`fractal/card`, log-only)

Emitted by the loop driver in `packages/core/agent-loop/src/agent.ts`, inside
the `finally` that already emits `fractal/gate-b` then `turn/end`
(`agent.ts:362-386`; `turn/end` appended at line 382). The card event is
inserted **after** `fractal/gate-b` and **before** `turn/end`, so it rides the
same bracket as the gates (log-only, no `SurfaceOp`, never model history —
exactly like `fractal/gate-*`). It carries the mechanical whole-value card
(`verdict: null`) + `state: 'mechanical'`, `source: 'mechanical'`, `turnRef`
(the enclosing `turn/start` seq, captured in `this.turnGate.turnRef` at
`agent.ts:269`). This is the card's own durable log record: a reading that lives
in the same log the run lives in (DESIGN.md §3).

The loop driver computes the mechanical card **inline** from facts it already
has (`this.session.events`): α thread = the `fractal/gate-y` seqs, ∞0′ = the
non-empty `fractal/gate-b` refs, ratios = mechanical tallies, `corruption` = the
mechanical **zeros** (`{ L1:0, L2:0, L3:0, L4:0, V0:0 }`), `verdict: null`,
`held: []`. It does **not** derive the corruption count or the verdict (those
are the projection's derived reading — §4.2, §3), so the card event is a
**mechanical** whole-value checkpoint, never a second authority. The derived
card (with the corruption count and the verdict) is the projection's
`fractal/fold` snapshot.

### 5.2 session disposal — the projection-cache durable checkpoint (no new event)

The real disposal hook is **`session/disposed`**, declared at
`packages/core/session/src/index.ts:64` (`'session/disposed'(this: Scoped<Session>, session: Session): void`),
emitted by `emitDisposed` at `index.ts:999-1007` when an announced session leaves
the store (`detachEntered` at `index.ts:950-959`). The **persisted
projection-cache machinery already wires this hook**:
`packages/session/session-projection-cache/src/index.ts:226-230` listens to
`session/disposed` and calls `flushSoft(session, 'detach')` → `write(session)` →
`ctx.sessionProjections.checkpoint(session)` → durable
`(sessionId, key, ver, seq, val)` rows. The same cache also writes at `turn/end`
(`session-projection-cache/src/index.ts:205-209`). Because the fold and assembly
units register on the registry, their state is checkpointed at **both** points
automatically — **no new disposal code is required**.

**Composition note (honesty):** `session-projection-cache` is mounted in the
**web-app** bundle (`packages/bundle/web-app/cordis.patch.yml:76-77`), not in
base/headless. So in a **headless** test run the durable write-back to the
`session_projcache` domain is absent; the registry-level `checkpoint(session)`
rows (the exact write side the cache calls at `session/disposed`) are exercised
by the unit test (`centrifuge.spec.ts` "checkpoint rows"). The durable disposal
checkpoint is therefore a web-app capability that already covers these units the
moment they are composed there — the design needs no new hook.

**Forcing reason the card EVENT is not emitted at `session/disposed`**
(deviation D3): at disposal the store entry is already deleted
(`session/src/index.ts:955-956`), so a `session.append(...)` there would not
broadcast `session/event` (the publication hook is gone — `session/src/index.ts:623-647`)
and would race the persistence retirement drain
(`session-persistence/src/coordinator.ts:1132`, `retireCore` at `1154-1161`). A
disposal-time card event would be in-memory only and never durable. The durable
disposal checkpoint is therefore the projection-cache's state row, not a log
event — exactly the split DESIGN.md §5 names ("checkpointed … at session
disposal" is the cache's "live-to-cold moment", `session-projection-cache/src/index.ts:66-69`).

---

## 6. Deviations from DESIGN.md (each with its forcing reason)

- **D1 — the anchor fallback chain collapses to its first rung.** DESIGN.md §7
  says the field's anchor is "the cell's claim event reference, else the session
  id, else the goal id." The loop driver emits `fractal/gate-x` **only after** a
  claim is admitted (`agent.ts:295-316`, after the `user/message` batch), and its
  `field.anchor` is always that claim's seq (`agent.ts:313`). The session-id and
  goal-id fallbacks are therefore **unreachable** from the gate-x event the fold
  reads. Forcing reason: the mechanical event always carries a claim seq; the
  string fallbacks exist for a fold with no claim, which the harness never
  produces.

- **D2 — the card event's `verdict` is `null` at mechanical emission; the verdict
  is computed only by the projection.** DESIGN.md §7 gives the three exact
  verdicts. The loop driver cannot compute drift: it has no knowledge of the
  inherited field (§7 "copied byte-exact from the parent's handoff" is the
  projection's derived reading — §5 "a reading of the log, never a second
  authority"). The loop driver emits the mechanical whole-value card with
  `verdict: null`; `computeVerdict` lives only in the fold unit. Forcing reason:
  the loop driver is the gate emitter, not the axis reader; giving it the
  inheritance logic would duplicate the card module and make the loop driver a
  second authority.

- **D3 — no card EVENT at `session/disposed`.** A literal reading of
  "checkpointed at … session disposal" could require a disposal-time card event.
  Forcing reason: see §5.2 — the store entry is gone at `session/disposed`, so an
  append there neither broadcasts nor persists. The durable disposal checkpoint
  is the projection-cache's state row, already wired at
  `session-projection-cache/src/index.ts:226-230`.

- **D4 — `verdict` is a three-valued union, not a two-valued "STASIS/MOVING".**
  The commission names "the STASIS/MOVING verdict"; §7's exact set is three
  values (`STASIS` / `MOVING` / `recast`). The card's `verdict` field carries all
  three (plus `null`). Forcing reason: §7 line 51 is the authoritative exact
  verdict set; "STASIS/MOVING" names the two health poles, `recast` is the
  third exact arm the field must be able to carry.

- **D5 — the card is a new session-domain package, not core.** DESIGN.md §5 says
  "a projection domain on `ctx.sessionProjections`"; the registry lives in
  `packages/session/` and every domain unit lives in its own package (`tool-todo`,
  `goal`, `subagent`, `session-title`). Forcing reason: the capability-seam
  three-way split ("a fourth domain is just its own registrations" —
  `tool-todo/tests/projection.spec.ts:1-8`) puts domain units in domain packages,
  never in core; the centrifuge is a domain.

---

## 7. The three prohibitions, by construction (DESIGN.md §5 line 32)

- **(a) Never attests.** The centrifuge module (`centrifuge-index.ts`) contains
  no reference to `approval`, `userQuestions`, `commands`, or standing policy. It
  registers only on `ctx.sessionProjections`. The card event carries no
  `attested`/`status` field beyond `state: 'mechanical', source: 'mechanical'`
  (the `FractalCard` has no attestation field; the envelope is mechanical).
  Enforced by test (c).
- **(b) Never acts on MOVING.** `computeVerdict` is called only in `viewFold`;
  nothing in the package branches on its result, and the assembly unit does not
  read it. Enforcement (`agent/turn-stopping`) is step 4, out of scope. Enforced
  by test (d).
- **(c) Never stores content.** `FoldState`, `AssemblyState`, and `FractalCard`
  hold refs (seqs), counts, the verdict, and the fixed `honestLimit` constant
  only — no message text, no model output, no prompt content. Enforced by test
  (b) (schema asserts the exact key set).

---

## 8. Files in this directory

- `centrifuge-types.ts` — the new package's `src/types.ts` (reference source).
- `centrifuge-index.ts` — the new package's `src/index.ts` (reference source).
- `centrifuge.spec.ts` — the new package's `tests/centrifuge.spec.ts` (reference source).
- `patch-specs/*.patch-spec.md` — the additive patch specs (one per target file).
- `test/` — the test battery (see `test/README.md`).
