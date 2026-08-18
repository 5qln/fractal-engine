# PATCH SPEC — `packages/core/agent-loop/src/agent.ts`

Additive only. No existing line is modified or deleted. Seven hunks:

- A1: add the per-turn gate-state field (no new imports).
- A2: reset gate state at turn open (capture the `turn/start` seq).
- A3–A7: the five emit sites (`x` at S→G, `y` at G→Q, `z` at Q→P, `a` at P→V,
  `b` at V→next S).

All five emit blocks are inline, literal-keyed `session.append(...)` calls — no
casts, no import changes — so they type-check against the `fractal/gate-*`
members added in `session-types.patch-spec.md`. Every gate is log-only (no
surface metadata). Anchors copied verbatim from the checkout.

---

## HUNK A1 — per-turn gate state field

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 76-79):
```
  /** Whether this loop instance has appended its initial/resume request anchor. */
  private requestHeaderLogged = false
  private readonly runtimeContext: RuntimeContextProjection
```

INSERT AFTER `  private readonly runtimeContext: RuntimeContextProjection`:
```ts
  /**
   * Fractal gate chain state for the turn in flight: the durable turn/start and
   * claim seqs captured once, plus the gates already emitted (none re-openable).
   */
  private readonly turnGate: {
    turnRef: number
    claimRef: number
    emitted: Set<'x' | 'y' | 'z' | 'a' | 'b'>
  } = { turnRef: -1, claimRef: -1, emitted: new Set() }
```

WHY: gate-events-spec.md §2 requires each gate exactly once per turn and none
re-openable; the `emitted` set is the minimal per-turn de-dup state (the five
sites below live inside the per-step loop).

---

## HUNK A2 — reset gate state at turn open

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 254-259):
```
    try {
      this.session.append('turn/start', { turn })
    } catch (error: unknown) {
      this.throwError(error)
    }
    phase.turn = turn
```

INSERT AFTER the `    }` that closes the catch (line 258), BEFORE
`    phase.turn = turn` (line 259):
```ts
    // turn/start just entered the log; its seq pins every gate of this turn.
    this.turnGate.turnRef = this.session.events.at(-1)?.seq ?? -1
    this.turnGate.claimRef = -1
    this.turnGate.emitted.clear()
```

WHY: `turnRef` must be the seq of this turn's `turn/start` event, which is the
last event in the log at this point (appended at `agent.ts:255`, nothing since).
Resetting here keeps the chain per-turn.

---

## HUNK A3 — gate x (S→G)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 282-287):
```
          for (const message of decision.messages) {
            this.session.append('user/message', message, { surfaceOp: 'append' })
          }
          // max-tokens is sticky: once any step hits the ceiling, later steps
          // that complete normally must not downgrade the turn outcome.
          const stepEnd = await this.step(decision.assembly)
```

INSERT AFTER the `          }` that closes the for-loop (line 284), BEFORE the
`// max-tokens is sticky` comment (line 285):
```ts
          // fractal gate x (S→G): the claim is admitted. Capture the claim seq
          // once (the FIRST user/message of the turn). `mode` (inherited vs
          // anchored) is the human's x-gate confirmation (DESIGN.md §7), so only
          // `anchor` is emitted; `delta` starts empty (the host declares nothing).
          if (!this.turnGate.emitted.has('x')) {
            if (this.turnGate.claimRef < 0 && decision.messages.length > 0) {
              this.turnGate.claimRef = this.session.seq - decision.messages.length
            }
            this.turnGate.emitted.add('x')
            this.session.append('fractal/gate-x', {
              gate: 'x',
              state: 'mechanical',
              source: 'mechanical',
              turnRef: this.turnGate.turnRef,
              claimRef: this.turnGate.claimRef,
              field: { anchor: this.turnGate.claimRef },
              delta: [],
            })
          }
```

WHY: x opens after the claim is admitted (S→G). The claim is the `user/message`
batch appended here (`agent.ts:283`, per the turn-flow diagram
`docs/architecture.md` § "Turn flow" — *"append entered messages as
user/message"*); the first message of the batch is the claim, whose seq is
`this.session.seq - decision.messages.length`.

---

## HUNK A4 — gate y (G→Q)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 381-393):
```
      this.session.append(
        'assistant/message',
        {
          turn,
          step,
          message,
          ...assembler.usage === undefined ? {} : { usage: assembler.usage },
        },
        { surfaceOp: 'append', sourceEventSeqs: chunkSeqs },
      )
      if (finish.kind === 'max-tokens') return { kind: 'max-tokens' }

      const toolCalls = message.content.filter(block => block.type === 'tool-call')
```

INSERT AFTER the `      )` that closes the `assistant/message` append (line
390), BEFORE `      if (finish.kind === 'max-tokens') ...` (line 391):
```ts
      // fractal gate y (G→Q): generation's artifact (the assistant message) is
      // recorded. `patternRef` = this message's seq; `echoes` = the raw chunk
      // seqs that built it (the {α'} self-similar confirmations).
      if (!this.turnGate.emitted.has('y')) {
        this.turnGate.emitted.add('y')
        this.session.append('fractal/gate-y', {
          gate: 'y',
          state: 'mechanical',
          source: 'mechanical',
          turnRef: this.turnGate.turnRef,
          claimRef: this.turnGate.claimRef,
          patternRef: this.session.events.at(-1)?.seq ?? -1,
          echoes: chunkSeqs,
        })
      }
```

WHY: y opens at generation (G→Q). The assistant message is the articulated α;
`patternRef` is its seq (the event just appended at `agent.ts:381`), and
`echoes` are the `assistant/chunk` seqs (`chunkSeqs`, populated at
`agent.ts:349`) — both are data the host actually has.

---

## HUNK A5 — gate z (Q→P)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 391-395):
```
      if (finish.kind === 'max-tokens') return { kind: 'max-tokens' }

      const toolCalls = message.content.filter(block => block.type === 'tool-call')
      if (toolCalls.length === 0) return { kind: 'completed' }
      const { concluded } = await executeToolCalls(
```

INSERT AFTER `      const toolCalls = message.content.filter(block => block.type === 'tool-call')`
(line 393), BEFORE `      if (toolCalls.length === 0) return { kind: 'completed' }`
(line 394):
```ts
      // fractal gate z (Q→P): the guard has evaluated the output; execution
      // begins (tool execution, or the no-op commit of a tool-less answer).
      // `resonanceRef` (the φ⋂Ω lock) has no mechanical source — emitted empty.
      if (!this.turnGate.emitted.has('z')) {
        this.turnGate.emitted.add('z')
        this.session.append('fractal/gate-z', {
          gate: 'z',
          state: 'mechanical',
          source: 'mechanical',
          turnRef: this.turnGate.turnRef,
          claimRef: this.turnGate.claimRef,
          resonanceRef: '',
        })
      }
```

WHY: z opens at guards (Q→P). The tool-call extraction (`agent.ts:393`) is the
loop's only durable guard decision; it runs for tool and tool-less turns alike,
so z always fires before execution begins (OPEN POINT 3 in README.md).

---

## HUNK A6 — gate a (P→V)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 287-292):
```
          const stepEnd = await this.step(decision.assembly)
          // max-tokens stays sticky: a later completed step must not
          // downgrade the turn outcome.
          if (turnEnds === null || turnEnds.kind !== 'max-tokens') turnEnds = stepEnd
        } finally {
          this.session.append('step/end', { turn, step })
        }
```

INSERT AFTER
`          if (turnEnds === null || turnEnds.kind !== 'max-tokens') turnEnds = stepEnd`
(line 290), BEFORE `        } finally {` (line 291):
```ts
          // fractal gate a (P→V): the step's execution/response completed and is
          // about to be committed by step/end. `gradientRef` (the chosen ∇) has
          // no mechanical source — emitted empty.
          if (!this.turnGate.emitted.has('a')) {
            this.turnGate.emitted.add('a')
            this.session.append('fractal/gate-a', {
              gate: 'a',
              state: 'mechanical',
              source: 'mechanical',
              turnRef: this.turnGate.turnRef,
              claimRef: this.turnGate.claimRef,
              gradientRef: '',
            })
          }
```

WHY: a opens at execution/response recorded (P→V). `step()` returns here only
after the response (and any tool results) are on the log; `step/end` (the V
commit) follows immediately in the `finally` (`agent.ts:292`).

---

## HUNK A7 — gate b (V→next S)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 316-320):
```
    } finally {
      try {
        // oxlint-disable-next-line typescript/no-non-null-assertion -- every exit assigns a turn ending
        this.session.append('turn/end', { turn, reason: turnEnds! })
      } catch (error: unknown) {
```

INSERT AFTER `      try {` (line 317), BEFORE the
`// oxlint-disable-next-line typescript/no-non-null-assertion -- every exit assigns a turn ending` comment (line 318):
```ts
        // fractal gate b (V→next S): the handoff, emitted before turn/end closes
        // the bracket. `artifactRef` = the turn's product (last assistant
        // message). `nextAxis`/`nextClaimRef` are the fractal layer's handoff,
        // not the loop driver's — emitted in minimal form.
        if (!this.turnGate.emitted.has('b')) {
          this.turnGate.emitted.add('b')
          this.session.append('fractal/gate-b', {
            gate: 'b',
            state: 'mechanical',
            source: 'mechanical',
            turnRef: this.turnGate.turnRef,
            claimRef: this.turnGate.claimRef,
            artifactRef: this.session.events.findLast((event) => event.type === 'assistant/message')?.seq ?? -1,
            nextAxis: { field: { anchor: this.turnGate.claimRef }, delta: [] },
            nextClaimRef: '',
          })
        }
```

WHY: b opens before `turn/end` (V→next S), carrying the handoff inside the
bracket (`agent.ts:319` is the bracket's close; the turn-flow diagram
`docs/architecture.md` § "Turn flow" places `turn/end` last).

---

## Resulting log order for one headless turn

```
turn/start (255) → [reset A2] → step/start (279) → user/message* (283)
→ fractal/gate-x (A3) → request/header → request/context → assistant/chunk*
→ assistant/message (381) → fractal/gate-y (A4) → fractal/gate-z (A5)
→ step() returns → fractal/gate-a (A6) → step/end (292) → fractal/gate-b (A7)
→ turn/end (319)
```

This satisfies `x < y < z < a < b`, each exactly once, all inside
`turn/start`–`turn/end` (the single-step case). The `emitted` set keeps it
exactly-once for multi-step (tool-looping) turns too.
