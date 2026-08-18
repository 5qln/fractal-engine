# PATCH SPEC — `packages/core/agent-loop/src/agent.ts`

Additive only. No existing line is modified or deleted. One hunk: emit the
log-only `fractal/card` checkpoint immediately after `fractal/gate-b`, before
`turn/end` closes the bracket. Anchors copied verbatim from the checkout at
`221c7a1`.

---

## HUNK A8 — the card checkpoint at turn/end

FILE: /home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts

ANCHOR (verbatim, lines 379-382):
```
          })
        }
        // oxlint-disable-next-line typescript/no-non-null-assertion -- every exit assigns a turn ending
        this.session.append('turn/end', { turn, reason: turnEnds! })
```

INSERT AFTER the `        }` that closes the `if (!this.turnGate.emitted.has('b'))`
block (line 380), BEFORE the `// oxlint-disable-next-line …` comment (line 381):
```ts
        // fractal card (before turn/end closes the bracket): the loop driver's
        // MECHANICAL whole-value card — the six elements as mechanical facts.
        // `corruption` and `verdict` are derived readings (a proposal) computed
        // ONLY by the centrifuge projection (DESIGN.md §5 "a reading of the log,
        // never a second authority"); the loop driver emits their mechanical
        // zero/null here. Refs/counts only, never reconstructable content.
        {
          let emergent = 0
          let mechanical = 0
          const alphaThread: number[] = []
          const inf0Trajectory: string[] = []
          for (const event of this.session.events) {
            switch (event.type) {
              case 'fractal/gate-x':
              case 'fractal/gate-z':
              case 'fractal/gate-a':
                if (event.data.source === 'emergent') emergent += 1
                else mechanical += 1
                break
              case 'fractal/gate-y':
                alphaThread.push(event.data.patternRef)
                if (event.data.source === 'emergent') emergent += 1
                else mechanical += 1
                break
              case 'fractal/gate-b':
                if (event.data.nextClaimRef !== '') inf0Trajectory.push(event.data.nextClaimRef)
                if (event.data.source === 'emergent') emergent += 1
                else mechanical += 1
                break
              default:
                break
            }
          }
          this.session.append('fractal/card', {
            alphaThread,
            inf0Trajectory,
            sourceRatios: { emergent, mechanical },
            corruption: { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 },
            verdict: null,
            held: [],
            honestLimit: 'Exact-pattern verdict — resonance is human.',
            state: 'mechanical',
            source: 'mechanical',
            turnRef: this.turnGate.turnRef,
          })
        }
```

WHY: the card checkpoint must be a durable log event inside the turn bracket so
the card is readable from the log itself (DESIGN.md §3). It rides the same
`finally` that emits `fractal/gate-b` then `turn/end` (`agent.ts:362-386`;
`turn/end` at line 382), so it lands **after** gate-b and **before** turn/end —
inside the bracket, once per turn. The loop driver emits only the mechanical
facts it already owns (α thread seqs, ∞0′ refs, source tallies); the derived
fields (`corruption`, `verdict`) are the projection's job, so they are emitted
as mechanical zero/null. This keeps the loop driver from becoming a second
authority (DESIGN.md §5).

NOTE (types not imported here): `fractal/card` is declared in
`session-types.patch-spec.md` HUNK S2 (as `FractalCard & { state, source,
turnRef }`); the `append` call is literal-keyed and type-checks against that
member with no new imports in `agent.ts`. `this.turnGate.turnRef` is the
enclosing `turn/start` seq, captured at `agent.ts:269`.
