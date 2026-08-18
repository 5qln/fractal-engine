# HARNESS PATCH PLAN — the five gates as first-class durable session events

> Status: **proposal for Hermes to verify and apply.** The builder cannot
> execute; every anchor below was read verbatim from the real checkout at
> `/home/deploy/deepseek-harness`. Additive only: no existing line is modified
> or deleted. Machine proposes; the human attests.

This is the negotiation deliverable named by
`build/plugin/gate-events-spec.md` §4 and `BUILD-PHASE-HANDOFF.md` build step 2:
make `fractal/gate-x..b` durable `SessionEventMap` members emitted **by the
host's loop driver** (`ReactLoopAgent`) inside the `turn/start`–`turn/end`
bracket. No bundle can do this (gate-events-spec §3, OPEN POINT 1–2); the host
must cooperate.

---

## 1. What the patch touches (three files, all additive)

| File (checkout path) | What is added |
| --- | --- |
| `packages/core/session/src/types.ts` | the five `fractal/gate-*` members of `SessionEventMap` + the `FractalGateBase<G>` common shape |
| `packages/core/session/src/known-event-types.ts` | the five type strings in `KNOWN_SESSION_EVENT_TYPES` (or regenerate via `pnpm run gen-persistence-catalog`) |
| `packages/core/agent-loop/src/agent.ts` | one per-turn gate-state field, a reset at turn open, an `appendGate` helper, and five emit sites |

Why these three: the durable vocabulary lives in `SessionEventMap`
(`packages/core/session/src/types.ts:236`) and the read path refuses any log
whose event type is neither in `KNOWN_SESSION_EVENT_TYPES` nor marked
`ignorable` (`packages/session/session-persistence/src/coordinator.ts:1061-1066`).
The five emits live in the loop driver because that is where `turn/start` is
appended today (`packages/core/agent-loop/src/agent.ts:255`) — the same file
that owns the turn bracket.

---

## 2. The mechanical mapping (the negotiation proposal)

The host's real one-turn durable sequence (Hermes, round 1) is:

```
turn/start → step/start → user/message* → request/header → request/context
→ assistant/chunk* → assistant/message → step/end → turn/end
```

The design's chain is `S →[x]→ G →[y]→ Q →[z]→ P →[a]→ V →[b]→ next S`
(DESIGN.md §2; kernel lines 2–8). The honest mechanical mapping to the host's
flow is:

| Gate | Transition | Insertion point (real anchor) | What the host has there |
| --- | --- | --- | --- |
| **x** | S→G | after the claim's `user/message` batch is appended (`agent.ts:284`), before `step()` generation | `turn`, `step`, `decision.messages`, and the seq of the just-appended claim |
| **y** | G→Q | after `assistant/message` is appended (`agent.ts:390`) | the assistant message, its seq, and `chunkSeqs` (the raw `assistant/chunk` seqs) |
| **z** | Q→P | after the tool-call guard decision (`agent.ts:394`), before `executeToolCalls` | `turn`, `step`, `toolCalls` (execution about to begin) |
| **a** | P→V | after the step's execution/response completed (`agent.ts:290`), before `step/end` | `turn`, `step`, the completed `stepEnd` |
| **b** | V→next S | before `turn/end` (`agent.ts:319`) | `turn`, `turnEnds`, the full log so far |

This ordering guarantees `x < y < z < a < b` inside the bracket for a
single-step turn (the headless test's shape), with each gate exactly once.

### Why z and a sit where they do

- `y` marks generation complete (the assistant message is the articulated α).
- `z` marks the guard that decides execution: the tool-call extraction at
  `agent.ts:393-394` is the only durable "guard" boundary in the loop. It fires
  for **both** tool and tool-less turns — a tool-less turn's "execution" is the
  no-op commit of the answer (the guard's "no execution needed" arm).
- `a` marks "execution/response recorded": it fires after `step()` returns
  normally (response and any tool results are on the log) and immediately
  before `step/end` commits the step to V.

### The per-turn "exactly once" guard

`gate-events-spec.md` §2 requires each gate exactly once per turn and "none
re-openable". The anchors above are inside the per-step loop, so a multi-step
turn (tool call → next step) would re-enter them. The patch adds a per-turn
`emitted` set (cleared at turn open) that `appendGate` consults before
appending — each gate fires on its **first** traversal only. This is the
minimal state the invariant needs; it is declared and cleared, never mutated
out of band.

---

## 3. Payload policy — structure only, never content

Every gate event is **log-only** (non-surface: no `surfaceOp`, never derived
history — exactly like `turn/start`, `step/start`, `request/header`). The
common payload is:

```ts
{ gate, state: 'mechanical', source: 'mechanical', turnRef, claimRef }
```

- `state`/`source` are emitted `'mechanical'` and never anything else by the
  loop driver — the machine never attests (DESIGN.md §5), and a gate leaves
  `held-pending` only by a human (DESIGN.md §6). The full three-valued union is
  declared on the type; the emitter writes only `'mechanical'`.
- `turnRef`/`claimRef` are **event seq numbers** (the host's only durable event
  reference — `SessionEvent.seq`, `packages/core/session/src/types.ts:408`),
  *not* strings. The spec's `string` typing was a pre-checkout proposal; the
  real reference is the numeric seq. See OPEN POINT 1.

Per-gate fields are filled only where the host actually has a value; everything
else is the empty/minimal form and is named an OPEN POINT — the loop driver
does not invent data it does not have:

| Gate | Field | Emitted value | Honest status |
| --- | --- | --- | --- |
| x | `field` | `{ anchor: claimSeq }` | `anchor` = the claim's seq (host has it); `mode` is **not** emitted — inherited-vs-anchored is the human's x-gate confirmation (DESIGN.md §7) |
| x | `delta` | `[]` | host declares nothing |
| y | `patternRef` | assistant-message seq | host has it |
| y | `echoes` | `chunkSeqs` | the `assistant/chunk` seqs that built α — host has it |
| z | `resonanceRef` | `''` | φ⋂Ω lock has no mechanical source in the loop driver |
| a | `gradientRef` | `''` | ∇ has no mechanical source in the loop driver |
| b | `artifactRef` | last assistant-message seq | host has it (the turn's product) |
| b | `nextAxis` | `{ field: { anchor: claimSeq }, delta: [] }` | minimal handoff; the loop driver does not compute a next surface |
| b | `nextClaimRef` | `''` | the ∞0′ is the fractal layer's next-S, not the host's |

---

## 4. The two files that make it durable (not just typed)

Adding the types alone is not enough. The persistence read path
(`session-persistence/src/coordinator.ts:1061-1066`) throws
`"... event type ... unknown to this harness and not marked ignorable"` for any
type outside `KNOWN_SESSION_EVENT_TYPES` unless `ignorable: true`. Because the
gate chain must not be silently skippable (DESIGN.md §3: the trace of a run IS
the gate chain), the events are **required** (no `ignorable` marker) and are
added to `KNOWN_SESSION_EVENT_TYPES`. That file is generated
(`packages/core/session/src/known-event-types.ts:1-6`); the canonical path is
`pnpm run gen-persistence-catalog`, and the patch spec records the identical
additive result so Hermes can apply it either way.

---

## 5. Open points for Hermes / Amihai (also in the per-file specs)

1. **Reference type `string` → `number`.** The gate-events-spec payloads type
   `turnRef`/`claimRef`/`patternRef`/etc. as `string`; the host's durable event
   reference is the numeric `seq`. The patch uses `number`. Confirm the schema
   adjustment.
2. **`x.field.mode` is not mechanically determinable.** Inherited vs anchored
   is decided by the human at the x-gate (DESIGN.md §7). The emitter emits
   `anchor` only; confirm that `mode` is omitted at emission (declared optional
   on the type).
3. **z/a/gradient/resonance/nextAxis/nextClaimRef have no mechanical source.**
   The loop driver emits the empty/minimal form; the semantic content is the
   fractal layer's job (later commissions), not the host's.
4. **Multi-step turns.** "Exactly once per turn" is enforced by the `emitted`
   set (first-traversal wins). Whether a tool-looping turn should instead emit
   a fresh sub-chain per step is a doctrine question (DESIGN.md §2 says the
   step is the corner traversal *inside* the cell, the turn is the atom) —
   the patch implements the once-per-turn reading; confirm.
5. **`known-event-types.ts` is generated.** The patch edits it additively as the
   exact equivalent of `pnpm run gen-persistence-catalog`; Hermes may run the
   generator instead and diff.

---

## 6. Deliverables in this directory

- `session-types.patch-spec.md` — `packages/core/session/src/types.ts`
- `known-event-types.patch-spec.md` — `packages/core/session/src/known-event-types.ts`
- `agent-loop.patch-spec.md` — `packages/core/agent-loop/src/agent.ts`
- `turn-bracket-after-patch.md` — the post-patch expectation and pass criteria
