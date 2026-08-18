# Gate-Event Extension Spec — the five gates as durable session events

> Status: **specification, not implementation.** Commission #1 only scaffolds the
> bundle and specifies the extension. The gate events below are NOT emitted by
> `build/plugin/index.js` — emitting them as first-class durable session events
> requires the harness's own cooperation (see "Open points" and "Negotiation
> points"). This document is the falsifiable contract Hermes executes against.

This spec names, per DESIGN.md §2–§7, the exact events that make the five gates
`x, y, z, a, b` **durable session events inside the turn bracket**, and cites the
real machinery each claim rests on. Where a mechanism the design assumes does not
exist in the staged docs, it is named an **OPEN POINT**, never invented.

---

## 1. The three real mechanisms the design rests on (each cited)

1. **The turn unit.** *"A **turn** is zero or more steps: it opens before its first
   input is claimed and closes once nothing is owed."* — `docs/architecture.md`,
   § "Turn flow". The glossary fixes the term: *"**turn** — one drain of admitted
   input in a session, ending after the model and its tools stop or a terminal
   policy intervenes."* — `docs/glossary.md`, § "loop hierarchy".

2. **The turn bracket events.** The turn flow is bracketed by durable events:
   `turn/start` … `turn/end`, with `step/start` / `step/end`, `user/message`,
   `assistant/*`, and `tool/*` between them. — `docs/architecture.md`, § "Turn
   flow" (the flow diagram) and its closing sentence: *"`turn/*`, `step/*`,
   `user/message`, `assistant/*`, and `tool/*` are durable session events; the
   rest are live extension points across three domains."*

3. **The durable session event channel.** *"**Session events** are durable facts
   appended to the log and broadcast through `session/event`. Use one when the
   fact must survive a reload."* — `docs/architecture.md`, § "Events". The
   service that owns the log: *"`ctx.sessions` … Owns append-only Session
   instances and emits the durable session event feed."* —
   `docs/capability-seams.md`, `ctx.sessions` row. The channel's contract:
   `session/event` is an `emit` event declared in `packages/core/session`,
   dispatched by the `session` package. — `docs/event-producer-consumer.md`,
   `session/event` row.

**The mechanism to ADD a new durable kind** (the design's §3 requires exactly
this): *"a new model-visible input requires a new session event: extend
`SessionEventMap` and render from the log."* — `docs/architecture.md`, §
"Session log"; the cookbook row confirms it: *"Add durable session state |
extend `SessionEventMap`; render and replay from the log."* — § "Where new
behavior goes".

---

## 2. The five gate events — exact names and payloads

Naming follows the host's durable `domain/kind` convention (`turn/start`,
`step/start`, `user/message`, `tool/call`). The five names:

| Gate | Durable session event name | DESIGN.md anchor |
| --- | --- | --- |
| x | `fractal/gate-x` | §2 (S → G); §7 (axis declared at the x-gate) |
| y | `fractal/gate-y` | §2 (G → Q); kernel line 4 `G = α ≡ {α'}` |
| z | `fractal/gate-z` | §2 (Q → P); kernel line 5 `Q = φ ⋂ Ω` |
| a | `fractal/gate-a` | §2 (P → V); kernel line 6 `P = δE/δV → ∇` |
| b | `fractal/gate-b` | §2 (V → next S); kernel line 8 `No V without ∞0'` |

Each event is a `SessionEventMap` entry appended to the log **between**
`turn/start` and `turn/end` (the bracket of §2). The chain is total and ordered:
`x → y → z → a → b`, none skippable, none re-openable — once a gate's event is
appended it cannot be re-appended in the same turn (a projection can never
re-open or skip a gate — DESIGN.md §3).

### 2.1 Common payload (every gate event)

```ts
interface FractalGateBase {
  /** Which gate. Redundant with the event kind, kept for log-order greps. */
  gate: 'x' | 'y' | 'z' | 'a' | 'b'
  /** DESIGN.md §6: "Gate confirmation is three-valued." */
  state: 'attested' | 'held-pending' | 'mechanical'
  /** Learning-aligner mark (xyzab-one-flow.md; BRIEFING.md "Every gate is
   *  marked: emergent or mechanical"). Doctrine, not a dsh mechanism. */
  source: 'emergent' | 'mechanical'
  /** Durable reference to the enclosing turn/start event — this is what pins
   *  the gate INSIDE the turn bracket. */
  turnRef: string
  /** Durable reference to the cell's claim (the S the gate sits on). */
  claimRef: string
}
```

### 2.2 Per-gate payload

```ts
interface FractalGateX extends FractalGateBase {
  gate: 'x'
  /** DESIGN.md §7: the axis token declared at the x-gate. */
  field: { mode: 'inherited' | 'anchored', anchor: string }
  /** DESIGN.md §7: "declared references … ordered, de-duplicated, possibly
   *  empty." Evolves by design; never enters the equality test. */
  delta: string[]
}

interface FractalGateY extends FractalGateBase {
  gate: 'y'
  /** kernel line 4: G = α ≡ {α'}. The confirmed pattern. */
  patternRef: string   // durable reference to the articulated α
  echoes: string[]     // the {α'} self-similar confirmations
}

interface FractalGateZ extends FractalGateBase {
  gate: 'z'
  /** kernel line 5: Q = φ ⋂ Ω. The resonant key. */
  resonanceRef: string // durable reference to the φ ⋂ Ω lock
}

interface FractalGateA extends FractalGateBase {
  gate: 'a'
  /** kernel line 6: P = δE/δV → ∇. The flow direction. */
  gradientRef: string  // durable reference to the chosen ∇
}

interface FractalGateB extends FractalGateBase {
  gate: 'b'
  /** kernel line 7–8: V = (L ∩ G → B'') → ∞0'. */
  artifactRef: string  // durable reference to the artifact (B'')
  /** DESIGN.md §7: the handoff. `field` is COPIED BYTE-EXACT from the
   *  parent's handoff; `delta` is the new surface's declared refs. */
  nextAxis: { field: { mode: 'inherited' | 'anchored', anchor: string }, delta: string[] }
  /** The ∞0' — the question this cycle opens. */
  nextClaimRef: string
}
```

Every payload field above is pinned by DESIGN.md §2–§7 (cited inline) or the
sealed kernel; the **field names and the event-type strings are a proposal** for
the `SessionEventMap` extension and are subject to the harness's own event-schema
review — see "Negotiation points".

---

## 3. Open points — mechanisms the design assumes but the staged docs do not provide

**OPEN POINT 1 — a bundle cannot add a new durable event kind.** The only
documented way to add durable session state is *"extend `SessionEventMap`"*
(`docs/architecture.md` § "Session log" and § "Where new behavior goes").
`SessionEventMap` is a TypeScript declaration owned by `packages/core/session`
(the `ctx.sessions` owner — `docs/capability-seams.md`, `ctx.sessions` row). The
staged docs expose **no public `ctx.sessions.append(...)` API** a `--patch`
bundle could call to append a novel event kind; the only documented `ctx.sessions`
method is `fork(source, boundary?, childSessionId?)`
(`docs/architecture.md` § "Where new behavior goes"). A bundle therefore cannot
make `fractal/gate-*` durable by itself.

**OPEN POINT 2 — a bundle cannot emit inside the turn bracket.** The five emit
sites live inside the turn flow owned by the loop driver `ctx.agentLoop`
(*"the default driver implementing that interface"* — `docs/architecture.md`,
§ "Core packages"; *"the one concrete loop plugin"* — `docs/capability-seams.md`,
`ctx.agentLoop` row). The turn-flow extension points a bundle **can** reach are
the live waterfalls `agent/pre-step`, `agent/request`, `llm/stream`, `tools/*`,
and the serial `agent/turn-stopping` (`docs/architecture.md`, § "Turn flow") —
those are **live** events, not durable session events. If a bundle listened to
them and wrote gate events back into the log, it would be a *projection* — a
second authority — which DESIGN.md §3 refuses in words: *"no reporting layer, no
second phase authority — … a projection can never re-open or skip a gate."*

Both open points are the same fact stated twice: **the five gates must be
first-class durable session events emitted by the host's loop driver, and that is
a harness patch, not a bundle feature.**

---

## 4. Negotiation points (what the harness must provide, with citations)

1. **Extend `SessionEventMap`** in `packages/core/session` with the five
   `fractal/gate-*` kinds of §2 (`docs/architecture.md` § "Session log"; § "Where
   new behavior goes" — *"extend `SessionEventMap`"*).
2. **Emit the five kinds from the loop driver at the five turn-flow points**
   (`x` at the S→G claim point, `y` at G→Q, `z` at Q→P, `a` at P→V, `b` at
   V→next-S) inside the `turn/start`–`turn/end` bracket
   (`docs/architecture.md` § "Turn flow"; `ctx.agentLoop` owner —
   `docs/capability-seams.md`). This is the harness cooperation the design already
   anticipated: *"needs the harness's own cooperation — the negotiation the design
   anticipated"* (BUILD-PHASE-HANDOFF.md, build step 2), and it is where DESIGN.md
   §9 ("What stays open") and the center discipline meet: **the host supplies the
   bracket; the machine never attests inside it.**

Neither of these can be satisfied from a `--patch` overlay alone (the patch
*"contributes configuration but does not change the profile directory"* —
`docs/plugin-index.md`, "Register it in cordis.yml", and cannot reach the loop
driver's internals — `docs/capability-seams.md`, `ctx.agentLoop`).

---

## 5. Honesty markers (THE-ONE-RULE doctrine)

- Machine-side output is marked `source: mechanical, attestation: pending` in the
  common payload's `state`/`source` fields; only a human moves a gate out of
  `held-pending` (DESIGN.md §6).
- The machine never attests the card, never acts on a MOVING verdict beyond
  stop-and-surface, never stores content (structure only) (DESIGN.md §5).
- No fake gates, no second authority: the events above are the host's own
  `session/event` stream, or they do not exist. This bundle deliberately emits
  nothing until the harness cooperation of §4 lands.
