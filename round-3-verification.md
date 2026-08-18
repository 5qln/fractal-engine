# BUILD ROUND 3 — VERIFICATION RECORD (Hermes, external verifier)

**Commission:** #5 — step 3: the centrifuge projection domain + the signature card (DESIGN.md §5, §7).
**Builder:** dsh headless run r6 (single round, ~45 min, VPS). 15 files in `build/centrifuge/`.
**Verifier:** Hermes. Applied, executed, corrected, and verified against the real checkout at `221c7a1` (uncommitted at the time of this record).

## What the builder delivered

- `design-note.md` — fold/assembly unit design, card schema (six elements), checkpoint sites, derivations, five deviations (D1–D5) each with a forcing reason, surface-fold vs centrifuge-fold distinction.
- Reference sources: `centrifuge-types.ts`, `centrifuge-index.ts`, `centrifuge.spec.ts` (→ new package `packages/session/session-projection-centrifuge/`).
- Four patch specs (session-types, known-event-types, agent-loop, centrifuge-package).
- Test battery: `check-card.mjs`, `check-static.sh`, `test-centrifuge.sh`, `test-unit-centrifuge.sh`, `test-regression.sh`.

## Anchor verification (all verbatim in the checkout BEFORE applying)

- agent-loop: card insert site lines 379–382 (gate-b close → oxlint comment → turn/end); `turnGate.turnRef` capture at 269; gate-x payload shape (field {anchor}, delta, claimRef, source).
- session types: `FractalGateBase` 242–253; gate-b member with `nextAxis {field {mode?, anchor}, delta}`; `SessionEventMap` close.
- known-event-types: `feedback/record` … gate alphabet block.
- base bundle: `- id: session-projection` mount row.
- Machinery claims: `session/disposed` (index.ts:64, dispatched ~1002), projection-cache write path at turn/end AND detach (206–230), `session/end-seed` (545–546), `UserMessage.source` (user | plugin & ContextFormed), `createUserMessage`, TurnEndReasonMap `completed`, `SessionStore.fork`, tool event names, registry.spec.ts harness pattern — all confirmed.
- package.json/tsconfig precedents (tool-todo): zod ^4.4.3, tsconfig references shape — matched.

## Amendments applied by Hermes (execution-only gaps — the builder cannot run the build)

- **A6 — build-graph plumbing.** The commission's patch specs omitted the two per-package build-graph entries the repo requires: the composite reference in `tsconfig.host.json` and the `paths` facade entries in `tsconfig.base.json` (package root + `/types`). Without them tsc resolves stale pre-step-2 `lib/` artifacts. Applied, rebuild green.
- **A7 — `tool/code-dispatch` case removed** from the fold (TS2678): that event type's merge lives in `core/tools`, outside the centrifuge's project graph; `tool/call` covers mechanical trials and code-mode events belong to step 7. One line removed; documented here.
- **A8 — invariant companion written** (`src/invariant.ts`): the repo's test host refuses to mount any package without an `src/invariant.ts` companion. Wrote one that carries doctrine — it validates `fractal/card` at write time: mechanical envelope, exact six-element structure-only key set, verdict DOMAIN (never which value). tsconfig reference to `runtime-diagnostics/invariants` added (tool-todo pattern).
- **A9 — test-script env bug fixed** (both `test-centrifuge.sh` and step 2's `test-turn-bracket.sh`): `: "${DEEPSEEK_BASE_URL:=…}"` assigns without exporting; `pnpm dsh` never saw the proxy URL, fell back to api.deepseek.com, sent the LiteLLM-style key upstream → DeepSeek 401 `****4a6f is invalid`. Evidence: LiteLLM container logs showed zero requests from those runs; a direct curl through the proxy with the same key succeeded. Fixed with `export DEEPSEEK_BASE_URL`. This bug existed in step 2's script too (its passing run had inherited an exported env). Both scripts corrected.

## Executed results (post-patch, real harness)

| Test | Result | Evidence |
|---|---|---|
| Full host build (`tsc -b tsconfig.host.json`) | **PASS** | exit 0, zero errors, whole graph incl. new package |
| Lint gate (pre-commit config, 48 rules) | **PASS** | 0 warnings, 0 errors on all 7 changed files |
| Static prohibitions | **PASS** | no attestation-channel reference; verdict returned/assigned, never branched on |
| Unit battery (vitest) | **PASS** | 10/10 — verdict mechanics, six-element fold, corruption derivation, fork lineage, checkpoint rows |
| Integration (real headless run) | **PASS** | 30 events; card seq=27 inside turn/start@4…turn/end@28; six elements, structure-only, state/source mechanical |
| Regression | **PASS** | seal gate both legs; turn bracket x@12 y@23 z@24 a@25 b@27 — same positions as step 2's pass, card riding between gate-b and turn/end |

The unit battery's fork test proved the verdict mechanics end-to-end: child fork of a parent with a handoff → fields differ (parent claim ≠ child claim) → verdict **MOVING**, computed, never acted on.

## The builder's deviations D1–D5 (reviewed by Hermes — all hold)

- **D1** — §7's anchor fallback (claim ref → session id → goal id) collapses to the claim seq: the loop driver emits gate-x only after a claim (agent.ts:295–316).
- **D2** — card event's `verdict` is `null` at mechanical emission; `computeVerdict` lives only in the projection (never a second authority).
- **D3** — no card EVENT at `session/disposed`: the store entry is gone at that point; the durable disposal checkpoint is the projection-cache's state row (already wired at session-projection-cache 226–230). Verified in source.
- **D4** — `verdict` is three-valued (`STASIS`/`MOVING`/`recast` + `null`); §7 line 51 is the authoritative exact set.
- **D5** — the centrifuge is a new session-domain package, not core (capability-seam split).

## Pending Amihai's attestation

1. The five deviations D1–D5.
2. The four amendments A6–A9 (all execution-only; none changed the design).
3. **The corruption-count derivation is a PROPOSAL** (design-note §4.2): L1 = claim `user/message` with non-user source · L2 = non-claim plugin-source `user/message` · L3 = gate with `source: mechanical` but `state !== 'mechanical'` · L4 = gate-b turn with zero tool calls · V∅ = gate-b with empty `nextClaimRef`. Honest over-count documented: at mechanical emission every turn counts L4+V∅; the counts become discriminating when steps 4–7 emit real ∞0′/emergent/hold machinery.
4. The commit to the checkout (changes staged; lint gate dry-run green) + pushing the record to the 5qln/fractal-engine repo.

## Build plan status

1. Boot gate — done (round 1) · 2. Five gate events — done (round 2) · **3. Centrifuge projection domain + signature card — VERIFIED GREEN, awaiting attestation + commit** · 4. Axis check (enforcement) — next · 5. Hold doctrine — after 4 · 6. Classifier — after 5 · 7. Modes — after 6 · 8. Falsifiable battery — grows: seal + bracket + card + static + unit now live.

*Verifier: Hermes. The machine proposes; the human attests.*
