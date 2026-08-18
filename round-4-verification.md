# BUILD ROUND 4 — VERIFICATION RECORD (Hermes, external verifier)

**Commission:** #6 — step 4: the axis check enforcement (stop-and-surface) (DESIGN.md §5, §7).
**Builder:** dsh headless run r7 (single round, ~40 min, VPS). 16 files in `build/axis/`.
**Verifier:** Hermes. Applied, executed, corrected, and verified against the real checkout at `7a7c424` (now committed as `50b1879`).

## What the builder delivered

- `design-note.md` — the enforcement seam design: the single listener on `agent/turn-stopping`, the verdict read path through the projection snapshot, the abort mechanics via `agent.cancel({ kind: 'hook' })`, the `fractal/axis-moved` surface event (four structure-only fields), the STASIS no-op sketch, deviations D6–D8, the x-gate/mode note.
- New package sources: `axis-enforcement-index.ts` (→ `src/index.ts`), `axis-enforcement-invariant.ts` (→ `src/invariant.ts`), two vitest specs.
- Six patch specs: session-types, known-event-types, tsconfig-host, tsconfig-base, base-bundle, axis-enforcement-package.
- Shell battery: `check-static.sh` (scope-updated (c)/(d)), `test-unit-axis.sh`, `test-regression.sh`.

## Anchor verification (all verbatim in the checkout BEFORE applying)

- `agent/turn-stopping` real: runtime-types.ts:278; serial dispatch at agent-loop/src/agent.ts:342 with `signal.throwIfAborted()` at 343; listener precedents agent.spec.ts:326, interception.spec.ts:214.
- `agent.cancel(cause, options)` at agent.ts:143–149 → `this.phase.abort.abort(cause)` — the ONLY public abort (the listener gets a signal, not a controller).
- `AgentCancelCause` at session/types.ts:143–148 — `{ kind: 'hook'; reason: string }` arm present.
- The turn's `finally` (agent.ts:362–432): gate-b (370), card (414), turn/end (428) ALL emit even on abort — **builder correction C1: the commission's "never emit" anchor was wrong.** The observable refusal is `turn/end.reason = { kind: 'aborted', reason: { kind: 'hook', reason: 'fractal-axis-drift' } }`, plus the subagent seam's `stopReason: 'aborted'` (subagent-in-process-driver 225–232).
- `SessionStore.fork(source, boundary?, childSessionId?)` at session/index.ts:1081; `session/end-seed` appended at 545–546; `completedTurnPrefix` at subagent-fork-in-process 48–54 (empty when no parent turn has completed).
- Scope filter: untagged listeners admitted globally (core/scope/index.ts:170–185); `agent/turn-stopping` routes on `args[0].agent` (scoped-events.generated.ts:22).
- Snapshot read face (session-projection/index.ts:248), eager `session/event` driver (181–183), `computeVerdict` (centrifuge/index.ts:58), fold view assembly (:261), foldUnit registration via the identical `ctx.inject(['sessionProjections'], …)` pattern the centrifuge's own apply uses.
- `SurfaceEventType` = user/assistant/tool messages only (types.ts:451–454) — `fractal/axis-moved` is correctly log-only. Persistence refusal gate (session-persistence coordinator 1061–1066) requires the event in `KNOWN_SESSION_EVENT_TYPES` — added.
- All six patch-spec anchors (tsconfig.host:142, tsconfig.base:60, base bundle:131–132, known-event-types:33–34, session-types:435–441) verbatim.
- Test-harness patterns: the fork-descent harness mirrors the repo's own multi-subagent.spec.ts exactly (mountAgentLoopTestDependencies, AgentLoop {agents: []}, SubagentRuntime, Fork {providerName}, ctx.llm.registerAdapter, agentLoop.create) + the projection stack; `Inbox` ctor/notifications and `Agent` interface fields verified for the stub.

## Amendments applied by Hermes (all execution-only; none changed the design)

- **A10 — apply-script brace bug (Hermes' own).** The apply script's anchor swallowed the `SessionEventMap` closing brace, landing `fractal/axis-moved` OUTSIDE the map with a stray brace. Caught because `pnpm run gen-persistence-catalog` did not include the event. Fixed; generator re-run confirms the event at its canonical alphabetical position (known-event-types.ts:34).
- **A11 — builder spec TS6133.** Test (a) destructured an unused `parentClaim`. One line removed; build green.
- **A12 — known-event-types via the generator.** The builder's "hand-edit is byte-equivalent" claim held only AFTER the A10 fix; the canonical generator output was adopted (it regenerated the line itself).
- **A13 — git identity** set in the checkout (`Amihai Loven / amihai@5qln.com`) before commit; lefthook gate requires it.

## Executed results (post-patch, real harness)

| Test | Result | Evidence |
|---|---|---|
| Full host build (`tsc -b tsconfig.host.json`) | **PASS** | exit 0, whole graph incl. new package |
| Lint gate (pre-commit config, 48 rules) | **PASS** | 0 warnings, 0 errors on all 6 changed files; lefthook pre-commit green on commit |
| Static prohibitions (scope-updated) | **PASS** | verdict branched only by the single enforcement listener (index.ts:64); no attestation channel referenced |
| Unit battery (vitest) | **PASS 8/8** | (a) MOVING refuses the return: surface event + cancel with hook cause · (a′) real fork descent — stopReason aborted, exactly one structure-only `fractal/axis-moved` in the child's log, child `turn/end.reason` = aborted hook cause, zero approval/command/permission events (fail-closed) · (b) STASIS no-op · (b′) fresh start (null) no-op · (d) parent unaffected · (e) invariant: valid envelope accepted, content-carrying payload refused (INVARIANT, log unchanged), non-MOVING verdict + non-mechanical envelope refused |
| Regression | **PASS** | seal gate both legs; turn bracket x@12 y@23 z@24 a@25 b@27; card seq=27 inside the bracket — all unchanged |
| Real run, real fork attempt | honest no-fire | the model forked during the parent's FIRST turn → no completed parent turn → empty seed (`completedTurnPrefix`) → fresh child → null verdict → enforcement correctly no-op; child's own gate-x anchor coincidentally equalled the parent's (7 vs 7) — a live illustration of the honest limit |

## The honest remainder (explicit)

A real-run MOVING firing could not be scripted: the headless profile is strictly one-shot (no `--resume`), so a fork can never observe a completed parent turn prefix in a single CLI run. The firing is proven on REAL machinery (real loop, real fork transport, real projection, real abort) in the unit fork descent with only the model adapter mocked; real boots prove the composed bundle runs green. **When steps 5–7 add the ∞0′ handoff inheritance, seeded real descents will carry differing anchors and the enforcement will fire in normal operation — which is also the moment D7 resolves.**

## Deviations D6–D8 (reviewed by Hermes — all hold)

- **D6** — the surface event carries verdict + turnRef, not the two drifted anchors (anchors already durable in the log; a copy would be a second read of drift detail — one reader, one action).
- **D7** — at mechanical emission every SEEDED real descent is MOVING; STASIS provable at the unit level. The loop driver declares the child's own claim as the field anchor and hands the parent's own claim as nextAxis — no byte-exact inheritance yet (later commission). Honest consequence: enforcement will abort real descents until the inheritance machinery lands. Fail-closed by design.
- **D8** — the refusal is an aborted `turn/end` (the `finally` still emits gate-b/card/turn-end); builder correction C1 accepted.
- Plus the x-gate/mode scope, settled with Amihai: human-only via the relay (`step-4-scope.md`); mode is never machine-emitted.

## Pending Amihai's attestation

1. Deviations D6–D8 + correction C1.
2. Amendments A10–A13 (all execution-only).
3. The D7 fail-closed consequence: real seeded descents refuse to return until the handoff inheritance lands in steps 5–7.
4. The honest remainder on real-run firing evidence.
5. The commit `50b1879` (checkout) and this record's publication.

## Build plan status

1. Boot gate — done (round 1) · 2. Five gate events — done (round 2) · 3. Centrifuge projection domain + signature card — done (round 3, attested) · **4. Axis check enforcement — VERIFIED GREEN, awaiting attestation + publication** · 5. Hold doctrine — next · 6. Classifier — after 5 · 7. Modes — after 6 · 8. Falsifiable battery — grows: seal + bracket + card + static + unit(axis 8) live.

*Verifier: Hermes. The machine proposes; the human attests.*
