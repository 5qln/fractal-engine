# PATCH SPEC — `packages/core/agent-loop/src/agent.ts`

The loop driver's mode machinery. Five hunks. A1/A2/A3 are additive; A4 (Code
hold-suppression) and A5 (Minimal collapse) are **commission-required
predicate/emission changes**, each flagged with its verbatim BEFORE. Standard
(no declaration) is byte-equivalent to `d8debc8` because every A4/A5 guard is
FALSE when `runMode === 'standard'`.

---

## HUNK A1 — import `RunMode` and `SessionEvent`

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

BEFORE (verbatim, line 30):
```ts
import type { EpochHeader, RequestContext, Session, SessionId, TurnEndReason, UserMessage } from '@deepseek-ai/dsh-session'
```

AFTER (two names added, nothing removed):
```ts
import type { EpochHeader, RequestContext, RunMode, Session, SessionEvent, SessionId, TurnEndReason, UserMessage } from '@deepseek-ai/dsh-session'
```

WHY: `resolveRunMode` needs `RunMode` (return type) and `SessionEvent` (the fold
input).

---

## HUNK A2 — `resolveRunMode` (after `requestProposal`)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 55-61):
```ts
function requestProposal(header: EpochHeader): LlmCallConfig {
  if (header.adapterDefaults === undefined) return header.config
  const proposal = { ...header.config }
  if (header.adapterDefaults.reasoningEffort === true) delete proposal.reasoningEffort
  if (header.adapterDefaults.maxTokens === true) delete proposal.maxTokens
  return proposal
}
```

INSERT AFTER line 61:
```ts

/**
 * The run mode (DESIGN.md §8): the LAST `fractal/run-mode` wins; absent or an
 * invalid value → 'standard' (fail-open, never an error path). A pure fold over
 * the log — the loop driver READS the declaration, never writes it.
 */
export function resolveRunMode(events: readonly SessionEvent[]): RunMode {
  const last = events.findLast(event => event.type === 'fractal/run-mode')
  if (last === undefined) return 'standard'
  const value: unknown = last.data.runMode
  return value === 'standard' || value === 'code' || value === 'minimal' || value === 'creator'
    ? value
    : 'standard'
}
```

WHY: the single reader-side fold, exported for direct unit testing (mode-declaration
test (b)).

---

## HUNK A3 — read the run mode once per turn

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, line 319):
```ts
    this.turnGate.declaredDelta = []
```

INSERT AFTER line 319:
```ts
    // RUN MODE (DESIGN.md §8): the run's declared mode, folded from the log. It
    // is a READ — the loop driver never writes `fractal/run-mode` (the run's
    // authoring surface does). It selects the card shape (Minimal) and
    // suppresses the hold/correction (Code); it never branches the turn/gate
    // control flow beyond those two sanctioned sites.
    const runMode = resolveRunMode(this.session.events)
```

WHY: one read per turn, in scope for both the gate-x block and the turn `finally`
(where the card emits).

---

## HUNK A4 — Code hold-suppression (commission-required predicate change)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

### A4a — no correction targeting in Code mode

BEFORE (verbatim, lines 393-396):
```ts
            const correctionTarget = correctingRef !== undefined && correctingRef !== ''
              && this.deriveOpenHeldRefs().includes(correctingRef)
              ? correctingRef
              : undefined
```

AFTER:
```ts
            const correctionTarget = runMode !== 'code' && correctingRef !== undefined && correctingRef !== ''
              && this.deriveOpenHeldRefs().includes(correctingRef)
              ? correctingRef
              : undefined
```

### A4b — gate-x state/source never hold/attest in Code mode

BEFORE (verbatim, lines 408-411):
```ts
            let gateState: 'attested' | 'held-pending' | 'mechanical' = 'mechanical'
            if (correctionTarget !== undefined) gateState = 'attested'
            else if (anchored) gateState = 'held-pending'
            const gateSource: 'emergent' | 'mechanical' = correctionTarget !== undefined ? 'emergent' : 'mechanical'
```

AFTER:
```ts
            let gateState: 'attested' | 'held-pending' | 'mechanical' = 'mechanical'
            if (runMode !== 'code' && correctionTarget !== undefined) gateState = 'attested'
            else if (runMode !== 'code' && anchored) gateState = 'held-pending'
            const gateSource: 'emergent' | 'mechanical' = runMode !== 'code' && correctionTarget !== undefined ? 'emergent' : 'mechanical'
```

WHY (A4): DESIGN.md §8 line 58 ("read, never attested") — no hold fires in Code
mode, no correction targeting, no attestation closure. The `runMode !== 'code' &&
anchored` guard is the exact question-arm suppression; a Code-mode human claim
still classifies `'question'`/`'continuation'` (the structural anchored reading)
but its gate-x is `state: 'mechanical'` / `source: 'mechanical'`. The explicit
`runMode !== 'code'` on the attested arm is belt-and-braces (the A4a guard
already forces `correctionTarget === undefined` in Code).

---

## HUNK A5 — Minimal collapsed card (commission-required emission change)

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

BEFORE (verbatim, lines 534-545):
```ts
          this.session.append('fractal/card', {
            alphaThread,
            inf0Trajectory,
            sourceRatios: { emergent, mechanical },
            corruption: { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 },
            verdict: null,
            held: this.deriveOpenHeldRefs(),
            honestLimit: 'Exact-pattern verdict — resonance is human.',
            state: 'mechanical',
            source: 'mechanical',
            turnRef: this.turnGate.turnRef,
          })
```

AFTER:
```ts
          if (runMode === 'minimal') {
            this.session.append('fractal/card-minimal', {
              verdict: null,
              corruption: { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 },
              heldCount: this.deriveOpenHeldRefs().length,
              resonance: { emergent, mechanical },
              proposal: true,
              state: 'mechanical',
              source: 'mechanical',
              turnRef: this.turnGate.turnRef,
            })
          } else {
            this.session.append('fractal/card', {
              alphaThread,
              inf0Trajectory,
              sourceRatios: { emergent, mechanical },
              corruption: { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 },
              verdict: null,
              held: this.deriveOpenHeldRefs(),
              honestLimit: 'Exact-pattern verdict — resonance is human.',
              state: 'mechanical',
              source: 'mechanical',
              turnRef: this.turnGate.turnRef,
            })
          }
```

WHY: DESIGN.md §8 line 59 — in Minimal mode the card collapses to
verdict + corruption + held COUNT + resonance (sourceRatios) + the `proposal`
flag; the full elements are absent. The surrounding ratio loop (lines 508-533)
is untouched and feeds `resonance` in the minimal branch; Standard/Code/Creator
take the unchanged `else` branch.
