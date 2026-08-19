# DESIGN NOTE — the hold doctrine (three-valued gate confirmation, first real use)

> Build step 5 (commission #7), DESIGN.md §6 (+ §5/§7 for the card/verdict
> context). Status: **proposal for Hermes to verify and apply.** The builder
> cannot execute; every anchor below was read verbatim from the checkout at
> `50b1879`. Additive where possible; the commission-required modifications are
> flagged as such, each with its verbatim BEFORE. Machine proposes; the human
> attests.

This note builds ON the step-3 centrifuge design note
(`build/centrifuge/design-note.md`) and the step-4 axis design note
(`build/axis/design-note.md`) and never re-derives them. Step 3 proved the fold
**computes** the card and declares `held: string[]` but writes nothing to it
(design-note §2 element 6, `centrifuge-index.ts`). Step 4 proved the verdict is
read by exactly one ACTION path (the enforcement listener). Step 5 is the
machine's first non-mechanical `state` emission: the fresh-start **hold**.

---

## 0. Sourcing note — `step-4-scope.md` is absent from this workspace

The commission lists `/home/deploy/fractal-engine/step-4-scope.md` as an
authoritative input. It is **not present** in the workspace (`find /` returns
nothing; it is referenced but never synced). Its settled content is reconstructed
from the two records that cite it, plus the commission's own summary:

- `BUILD-PHASE-HANDOFF-v4.md:11` — "the fresh-start x-gate confirmation is
  human-only via the relay (held-pending = step 5's ledger). `mode` is never
  machine-emitted; no confirmation surface inside dsh."
- `round-4-verification.md:54` — "human-only via the relay (`step-4-scope.md`);
  mode is never machine-emitted."
- `commission-7.txt:8,15` — "the settled x-gate confirmation scope: human-only
  via the relay; the LEDGER STATE for it is step 5's … step 5's first concrete
  hold is defined there."

The design below therefore treats the settled scope as: **the fresh-start x-gate
hold is the LEDGER side of the human's x-gate confirmation; the confirmation
itself (mode emission, the relay surface) stays human-only and OUT of dsh; step 5
owns only the ledger + surfacing, not the confirmation channel.** Flagged here so
Hermes/Amihai can confirm against the real `step-4-scope.md` if it exists on the
attester's side.

---

## 1. The ledger entry schema (structure-only)

The full ledger lives in the **FOLD STATE only** (checkpointed, plain JSON). The
card's wire `held` stays `string[]` (refs only). The entry is exactly four fields
(the commission's `ref, gate, class, coverable`); **closed-ness is represented by
removal from the ledger**, so no fifth `closed` field is needed — the close event
itself is durable in the log (the attested gate event), and a closed hold is no
longer a hold.

```ts
/** One open hold in the fold ledger (build step 5 holds only gate-x). */
interface HeldEntry {
  /** Durable ref to the held gate — the held claim's event seq, stringified. */
  ref: string
  /** The held gate (only 'x' is held in step 5; the union widens when other gates hold). */
  gate: 'x'
  /** The verdict class AT HOLD TIME (`computeVerdict(handoff, declared)` at entry). */
  class: FractalVerdict | null
  /** Whether standing policy may cover it: STASIS or null → true; MOVING/recast/dominated → false. */
  coverable: boolean
}
```

- **`ref`** = `String(claimRef)` of the held `fractal/gate-x`. It is the S that
  was held — the durable reference a correction cites. Claim seqs are unique per
  turn, so the ref is unique. Structure-only (a number's string), never content.
- **`gate`** = `'x'`. The union `'x' | 'y' | 'z' | 'a' | 'b'` is available
  (FractalGateBase gate, `types.ts:244`); only `'x'` is produced by step 5
  because the fresh-start hold is at gate-x. Widening is a later commission's
  concern.
- **`class`** = the verdict computed at the moment the held-pending gate-x is
  folded (via the same `computeVerdict` the card uses, `centrifuge-index.ts:58`).
  At a fresh start it is `null` (no handoff → `computeVerdict(null, ·)` → null);
  a hand-crafted seeded hold can carry `STASIS`/`MOVING`/`recast`.
- **`coverable`** = `class === 'STASIS' || class === null` at entry (STASIS held,
  or a fresh start with no drift); `MOVING`/`recast` enter as `false`; the
  dominated rule (below) later forces `false`. "Dominated" is **encoded as
  `coverable: false`** — no separate field.

The zod schema (exported for the structure-only test) is
`heldEntrySchema = zod.object({ ref: string, gate: literal('x'),
class: union(STASIS|MOVING|recast|null), coverable: boolean })`.

---

## 2. The fold `apply()` transitions (the ledger writer)

`applyFold` (`centrifuge-index.ts:152`) gains three transitions, all inside the
existing `fractal/gate-x` handler (the only gate that holds in step 5):

1. **Enter — on `state: 'held-pending'`.** Push
   `{ ref: String(claimRef), gate: 'x', class, coverable }` where
   `class = computeVerdict(handoff, declared)` computed from the state AFTER this
   gate-x is recorded (so the held gate is itself the "declared" axis when it is
   the session's own first gate-x).

2. **Close — the ONLY close path.** On a `fractal/gate-x` whose
   `state === 'attested'` in a turn whose claim is human-authored
   (`state.claimIsHuman === true`), remove every open entry with `gate === 'x'`.
   This is the single transition that removes a hold. It can never be produced by
   the machine: the loop driver emits only `'mechanical'` and `'held-pending'`
   (never `'attested'`), and a hand-crafted `'attested'` in a machine-claim turn
   is refused by the `claimIsHuman` guard. **No live run closes a hold until step
   6's classifier wires the targeting** — stated honestly, and unit-tested at the
   fold level.

3. **Dominated — the movement rule as an invariant.** After recording this
   gate-x, recompute the fold verdict from the updated state; if it is `MOVING`,
   map every open entry to `coverable: false` (already-dominated entries are
   unchanged). This fires when the session's own declared axis drifts from the
   parent's handoff — i.e. at the child's own (mechanical) gate-x in a seeded
   re-fold. MOVING drift surfacing stays step 4's `fractal/axis-moved` channel
   (one reader, one action); the ledger only **marks**, it never retries,
   corrects, or re-declares.

To make enter/dominated read the SAME handoff/declared selection the card's
verdict uses, a new helper `handoffAndDeclared(state)` is extracted and `viewFold`
is refactored to call it (behavior-preserving; the step-3 regression re-runs the
card battery to prove the verdict is unchanged). The extraction is the single
source of truth for "handoff = last gate-b before the seed boundary; declared =
first own gate-x (or first gate-x for a fresh log)".

The fold-state field `held` changes **type** from `string[]` to `HeldEntry[]`;
`initFold` seeds `held: []` (unchanged value, changed type); `viewFold` projects
`held: state.held.map(entry => entry.ref)` (refs only). The stale comment at
`centrifuge-index.ts:115` ("the hold doctrine is step 6") is corrected to
"step 5".

---

## 3. The fresh-start gate-x emission change (loop driver, cited)

The loop driver (`packages/core/agent-loop/src/agent.ts`) emits `fractal/gate-x`
at `:302-316` with `state: 'mechanical'` at `:309`. Step 5 changes `:309` to

```ts
state: this.freshStart ? 'held-pending' : 'mechanical',
```

**The exact mechanical fresh-start check** (cited): a fresh session has NO
`session/end-seed`; the seed boundary is appended only when a seed is supplied —
`packages/core/session/src/index.ts:545-546`
(`if (seed !== undefined && this.log.at(-1)?.type !== 'session/end-seed')
this.append('session/end-seed', {})`), inside the constructor whose seed replay
ends at `:539` (`this.firstLiveSeq = this.log.length`). So the check against the
session log is

```ts
private readonly freshStart: boolean =
  !this.session.events.some(event => event.type === 'session/end-seed')
```

computed once in the constructor (alongside the existing `lastTurn` read of
`session.events`, `agent.ts:101`). A fork child's log is the parent's events plus
one `session/end-seed` (`session/src/index.ts:545-546`; `SessionStore.fork` at
`:1081`), so the child is a **seeded continuation** → `freshStart === false` →
gate-x stays `'mechanical'` — no fresh-start hold there. Inheritance verification
is step 4's enforcement, not the hold's.

**Honest consequence (the D7 hold analog).** Because the loop driver emits
`field.anchor = claimRef` every turn (no byte-exact inheritance yet — step-4
deviation D7), a fresh session re-declares a fresh anchor on EVERY turn, so
EVERY turn of a fresh session emits `held-pending` and the ledger accumulates one
hold per turn. This is the hold doctrine's mirror of D7's fail-closed state: it
is honest ("the machine does not know whether a later turn is a continuation of
the same cell or a fresh declaration"), and it resolves when the D7 ∞0′
inheritance (its own commission) distinguishes the first declaration from
continuations, and step 6's classifier + relay emit the `'attested'` closure.
Flagged for Hermes/Amihai: the commission's literal check is "no `session/end-seed`"
(session-level); if the attester instead intends ONLY the first gate-x of a fresh
session to hold, the check becomes `!events.some(end-seed) &&
!events.some(gate-x)` — a one-line narrowing, noted here and NOT built.

---

## 4. The mechanical card's `held` derivation (loop driver, cited)

The card event's `held: []` hardcode is at `agent.ts:420`, inside the inline
switch over `this.session.events` (`agent.ts:392-413`). Step 5 replaces the
hardcoded `[]` with `this.deriveOpenHeldRefs()` — the same inline "derive from
`this.session.events`" pattern the α thread and ∞0′ trajectory already use.

A new private method (additive) computes the mechanically OPEN holds:

```ts
private deriveOpenHeldRefs(): string[] {
  const refs: string[] = []
  const closed = new Set<string>()
  let claimIsHuman = false
  let claimSeen = false
  for (const event of this.session.events) {
    switch (event.type) {
      case 'turn/start':
        claimIsHuman = false
        claimSeen = false
        break
      case 'user/message':
        if (!claimSeen) { claimIsHuman = event.data.source.kind === 'user'; claimSeen = true }
        break
      case 'fractal/gate-x':
        if (event.data.state === 'held-pending') refs.push(String(event.data.claimRef))
        else if (event.data.state === 'attested' && claimIsHuman) for (const ref of refs) closed.add(ref)
        break
      default:
        break
    }
  }
  return refs.filter(ref => !closed.has(ref))
}
```

Refs only, structure-only. The same method feeds the held-surface event (§5), so
the card and the surface agree. In live step 5 nothing emits `'attested'`, so
"minus closed" is vacuous and the refs equal the held-pending refs — exactly the
fold's open ledger refs.

---

## 5. The held-surface event (`fractal/held-surface`)

**Schema** (SessionEventMap, log-only — NO `SurfaceOp`, never model history):

```ts
'fractal/held-surface': {
  state: 'mechanical'
  source: 'mechanical'
  /** Seq of the enclosing `turn/start` — pins the surface inside the new turn's bracket. */
  turnRef: number
  /** The open held refs (String(claimRef) of held-pending gates), refs only. */
  held: string[]
  /** Number of open holds — always `held.length`. */
  count: number
}
```

**Emission site (cited):** inside the loop driver's claim-admission site,
`agent.ts:302-316` — inserted AFTER the claimRef capture (`:303-305`) and BEFORE
`this.turnGate.emitted.add('x')` (`:306`), i.e. **before the new gate-x append**
(`:307`). It is inside the turn bracket (after `turn/start` at `:264`) and before
the new work (gate-x). There is **no `agent/turn-starting` seam** (the seam list
is `agent/created`, `agent/disposed`, `agent/status`, `agent/inbox/inserted :186`,
`agent/inbox/claimed :197`, `agent/inbox/discarded`, `agent/session-start`,
`agent/pre-step :231`, `agent/request`, `agent/request-error`,
`agent/turn-stopping :278`, `agent/error` — `packages/core/agent/src/runtime-types.ts`),
so the surface rides the claim-admission site exactly like the gates — log-only,
never gating.

**Emission condition:** only when the turn's claim is human-authored
(`decision.messages[0]?.source.kind === 'user'`) AND open holds exist
(`deriveOpenHeldRefs().length > 0`). It emits at most once per turn (guarded by
the `emitted.has('x')` block). It **gates nothing** — a ledger state, never a
permission; the turn completes normally regardless.

**Why refs + count, no per-entry verdicts:** the loop driver is the gate emitter,
not the axis reader (step-3 D2, "never a second authority"). The per-entry
`class`/`coverable` is the fold's derived reading, already durable in the
projection checkpoint (§7). The surface event is a marker ("these holds are open")
that points at the log + the fold snapshot for detail. (Deviation D11.)

---

## 6. The L3 scope-update (commission-required)

**Old predicate** (five occurrences — the gate-x/y/z/a/b handlers,
`centrifuge-index.ts:182,196,207,216`, all `const l3 = event.data.source === 'mechanical'
&& event.data.state !== 'mechanical'`; doc comment at `:147`):

> L3 false authority — a `fractal/gate-*` with `source: mechanical` but a
> non-mechanical `state` (machine-narrated certification)

**New predicate** (all five handlers, and the doc comment at `:147`):

```ts
const l3 = event.data.source === 'mechanical' && event.data.state === 'attested'
```

> L3 false authority — a `fractal/gate-*` with `source: mechanical` but
> `state: 'attested'` (the machine narrating certification it does not have)

**Why:** when gate-x starts emitting `'held-pending'`, the OLD predicate
(`state !== 'mechanical'`) would count every fresh start as L3 — misfiring on the
hold doctrine's HONEST mark. The machine-emitted `'held-pending'` is the hold
doctrine's honest proposal, NOT false authority; only a machine-emitted
`'attested'` is the machine narrating certification it does not have. The
corruption mapping stays a **PROPOSAL overall** (step-3 design-note §4.2); this is
a scope-update to that proposal's L3 arm. Unit-tested: a fresh-start hold does NOT
increment L3; a machine-emitted `attested` gate still does.

---

## 7. Persistence proof (turn/end + detach — the real call path)

The ledger is a field of the fold state, and the fold state is what the registry
already checkpoints. The chain, cited:

1. **The fold unit registers** on the projection seam: centrifuge `apply()` →
   `projectionCtx.sessionProjections.register(foldUnit())`
   (`centrifuge-index.ts:329-334`). The registry drives it eagerly over every
   `session/event` (`session-projection/src/index.ts:181-183`) and keeps its
   `cell.state` (the plain-JSON `FoldState`, now with `held: HeldEntry[]`).
2. **The registry serializes the fold state** at
   `session-projection/src/index.ts:271-282`:
   `checkpoint(session)` → `rows[key] = { ver, seq, val: structuredClone(cell.state) }`.
   The `val` IS the fold state — so the ledger rides it with no new code.
3. **turn/end mandatory write:** `session-projection-cache/src/index.ts:205-209`
   listens to `session/event`, and on `event.type === 'turn/end'` calls
   `flushSoft(session, 'turn/end')` (`:207`) → `write(session)` (`:246-248`) →
   `checkpoint(session)` (`:141`) → `put(...)` (`:151`) → durable
   `(sessionId, key, ver, seq, val)` row (`:266-272`, `:271`).
4. **detach mandatory write:** `session-projection-cache/src/index.ts:226-230`
   listens to `session/disposed` and calls `flushSoft(session, 'detach')` (`:227`)
   → the same `write` chain. This is the "live-to-cold moment" (the cache's own
   comment, `:66-69`).

**Conclusion (proved, not asserted):** the ledger survives reload (turn/end row →
`restore` re-folds from the checkpoint state, `session-projection/src/index.ts:355-385`)
and detach (the disposed durable row). Both are the SAME registry `checkpoint`
the cache already calls at both points; step 5 adds no disposal hook.

**Headless honesty (stated):** the durable write-back is mounted in the
**web-app** bundle (`packages/bundle/web-app/cordis.patch.yml:76-77`), not in
base/headless. So in a headless test the durable `session_projcache` write-back is
absent; the unit tests exercise the **registry-level checkpoint rows** the cache
writes at both points (step 3's "checkpoint rows" pattern, `centrifuge.spec.ts`
"checkpoint rows"). Test (c) proves reload via `checkpoint` + `restore`; test (d)
proves the detach row's shape and plain-JSON serializability (the exact
`structuredClone`-safe value `put` requires, `session-projection-cache/src/index.ts:266-272`).

---

## 8. Scope-update to step 4's "only-reader" static test (not a DESIGN.md deviation)

Step 4's `check-static.sh` (c) forbade `centrifuge/src/index.ts` from branching on
the verdict. Step 5's ledger **must** read the verdict inside the fold: the
movement rule (DESIGN.md §6 line 41) REQUIRES each entry to carry its verdict
class and marks MOVING entries dominated. This is the fold's own derived reading
(the verdict's home is `computeVerdict`, same file) — a **passive ledger
invariant** (marking `coverable: false`), never a drift ACTION. It does not
append, cancel, or surface; it does not duplicate step 4's `fractal/axis-moved`.

**Scope-update:** the static test (c) is amended so that `centrifuge/src/index.ts`
may branch on the verdict ONLY for the ledger's class/dominated marking, while:
- `packages/core/agent-loop/src/agent.ts` and `packages/core/session/src/types.ts`
  still never branch on the verdict;
- the enforcement listener (`session-axis-enforcement/src/index.ts`) remains the
  single ACTION reader (the only path that branches AND takes an effect).

The step-4 **vitest** battery (8/8) is unaffected (the card's `verdict` field,
which the enforcement listener reads, is unchanged by the ledger marking), and is
re-run in test (i).

---

## 9. Deviations from DESIGN.md, plus two amendments (each with its forcing reason)

**Deviations from DESIGN.md:**

- **D11 — the held-surface event carries refs + count, not per-entry
  verdicts/classes.** DESIGN.md §6 says the held list "surfaces"; a literal
  reading could put each entry's class into the event. Forcing reason: the loop
  driver is the gate emitter, not the axis reader (step-3 D2). The classes live
  in the fold snapshot (checkpointed); the event is a marker. Structure-only is
  met (refs/counts), and the machine never re-derives the verdict in the loop
  driver.

- **D12 — the close rule matches by GATE, not per-ref.** DESIGN.md §6 says "a
  correction … re-opens the cycle at that gate's S" — per-ref targeting is the
  classifier's job (step 6). Forcing reason: step 5 owns the ledger RULE, not the
  targeting; in live step 5 there is at most one open hold (the fresh-start
  gate-x), so gate-matching is exact. Step 6 refines the match to a per-ref
  target.

**Amendments (not DESIGN.md deviations — execution/scope necessities):**

- **A14 — the fold unit's `stateVersion` bumps 1 → 2.** DESIGN.md says nothing
  about versioning, but the fold state's `held` changes shape (`string[]` →
  `HeldEntry[]`). The checkpoint row's `val` is the raw state
  (`session-projection/src/index.ts:278`), and `restore`/`viewCheckpoint` discard
  a ver-mismatched row and re-fold (`:304,327,364`). Forcing reason: without the
  bump, a stale step-3 row (`ver: 1`, `held: string[]`) would restore as the new
  `HeldEntry[]` shape and break. The bump is REQUIRED for a shape change.

- **A15 — the fold now reads the verdict for the ledger (see §8).** DESIGN.md §6
  requires the class + dominated marking; step 4's "one reader" was scoped to
  ACTION. Forcing reason: the movement rule cannot be an invariant without the
  fold carrying the class; it is a passive mark, not a drift surface. Step 4's
  enforcement listener remains the single action. (This is the §8 scope-update,
  recorded here as an amendment.)

- **A16 — export the centrifuge `./invariant` subpath.** The companion
  (`src/invariant.ts`) has existed since step 3 (amendment A8) but its
  `./invariant` export was never added to `package.json` (no step-3 test imported
  it — it only satisfied the test host's "mount a companion" requirement). Step
  5's `hold-invariant.spec.ts` imports
  `@deepseek-ai/dsh-session-projection-centrifuge/invariant`, so the package must
  export the subpath, publish `lib/invariant.js`, and declare
  `@deepseek-ai/dsh-invariants` as a peer/dev dep (the companion already imports
  it — a latent step-3 gap now made load-bearing). Forcing reason: the
  structure-only test (h) is required to assert "via the invariant companion",
  and the companion must be reachable through the package's public export.

- **Sourcing note (not a deviation):** `step-4-scope.md` is absent from this
  workspace (§0); its settled content is reconstructed from the two citing
  records and the commission.

---

## 10. The classifier boundary (what step 6 will own)

Step 5 owns: the **ledger** (enter on `held-pending`, the single close rule
guarded by a human-claim turn, the dominated marking), the **surfacing** (the
`fractal/held-surface` event before the new gate-x), and the mechanical card
`held` refs.

Step 6 will own (out of scope here, stated honestly):
1. **Input classification** — question (opens a cell) / correction (targets a
   held gate) / continuation (feeds the open turn). None is built.
2. **Mechanical targeting** — matching a human correction to a SPECIFIC held
   `ref` (step 5's close rule matches by gate; step 6 adds the per-ref target and
   the `state: 'attested'` emission that records the closure).
3. **The re-opening mechanics** — how the correction re-opens the cycle at the
   held gate's S (the "new input that re-opens the cycle").

Consequence, stated on the record: **no LIVE run closes a hold until step 6.**
The close transition is built, exposed, and unit-tested at the fold level; it is
unreachable from the machine's own emissions (which never produce `'attested'`).

---

## 11. The three prohibitions, by construction

- **(a) Never attests.** The hold machinery references no `approval`,
  `userQuestions`, `commands`, or standing policy. The machine emits
  `'held-pending'` (a proposal) and `'mechanical'`; it never emits `'attested'`.
  The close rule requires a human-claim turn AND a `'attested'` gate (which only
  a human/relay produces); the machine records, it never certifies. Static test
  (f).
- **(b) Never acts on MOVING beyond stop-and-surface.** The dominated rule only
  **marks** (`coverable: false`); it never retries, corrects, or re-declares, and
  it emits no drift event (step 4's `fractal/axis-moved` is the single drift
  surface). Movement test (g).
- **(c) Never stores content.** `HeldEntry` and `fractal/held-surface` carry
  refs (seqs), a count, a literal gate, and a verdict class — no message text,
  model output, or prompt content. Structure-only test (h) via the invariant
  companion.

---

## 12. Files in this directory

- `hold.spec.ts` → the fold-unit vitest battery (enter/close/dominated, class at
  hold time, L3 scope-update, survives-reload, survives-detach) →
  `packages/session/session-projection-centrifuge/tests/hold.spec.ts`.
- `hold-invariant.spec.ts` → the structure-only battery (held-surface event +
  ledger entry, via the invariant companion) →
  `packages/session/session-projection-centrifuge/tests/hold-invariant.spec.ts`.
- `hold-loop.spec.ts` → the loop-driver battery (fresh-start hold, seeded
  no-hold, surfaces-first) →
  `packages/session/session-projection-centrifuge/tests/hold-loop.spec.ts`.
- `patch-specs/*.patch-spec.md` → seven additive/commission-required specs
  (session-types, known-event-types, agent-loop, centrifuge-index,
  centrifuge-invariant, centrifuge-package, hold-tests).
- `test/` → the shell battery (`check-static.sh`, `test-unit-hold.sh`,
  `test-regression.sh`, `README.md`).
