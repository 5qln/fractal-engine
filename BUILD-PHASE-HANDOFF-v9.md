# BUILD PHASE v9 — HANDOFF FOR THE NEXT SESSION

**Read this first. Steps 1–7 AND D7 are CLOSED and verified — step 7 (the modes) is committed as `40496a9` and awaits Amihai's attestation, then publication. You are the next S: the next commission opens from the frozen record. v8 (superseded) carried the step-6 state; this file is the current truth.**

## What closed since v8 — step 7: the four modes (committed `40496a9`, lefthook green)

1. **The mode declaration:** durable `fractal/run-mode` `{ runMode }` — last-wins fold (`resolveRunMode`), absent/invalid → `'standard'` (fail-open). `runMode` named distinctly from the field's `mode`. Declared by the run's authoring surface, never the loop driver, never content-derived. A12: catalog regenerated, generator output canonical (lines 35/37/45).
2. **Standard = byte-equivalence:** every new guard is FALSE in standard; the full battery green with NO FLIPs (the primary regression contract, proven).
3. **Code — read, never attested:** `runMode !== 'code' &&` guards on the correction target + gate-x state/source — no hold fires, no targeting, gate-x always mechanical; a Code human claim classifies question/continuation, never correction. Card byte-identical (D16 — the envelope was already structured data).
4. **Minimal:** `fractal/card-minimal` — verdict + corruption + heldCount + resonance (sourceRatios) + `proposal: true`; full six elements ABSENT (invariant refuses them); the fold projection stays full (mode-independent).
5. **Creator — the factory floor:** run side = Standard + `fractal.manifest.yml` (`authoringSessionId`) beside `agent.cordis.yml`; boot side = NEW package `session-creator-boot` — predicate **`isCell(attested, heldPendingCount) = attested === true && heldPendingCount === 0`**; `attested` = emergent-only (machine-attested never counts — L3 stays load-bearing); **never reads the verdict** (single-MOVING-reader intact); refusal logged `fractal/boot-refusal` (ref + reason + count).
6. **Standing-policy coverage (§6 line 41):** pure `coverableRefs(held)` in the centrifuge — STASIS/null only, MOVING/recast/dominated refused, MOVING dominates; coverage ≠ attestation (read-only, never closes, never emits attested); null IS coverable (fresh start, no handoff to drift from).
7. **Verified green, real harness:** build exit 0 · lint 0/0 on changed files · modes **29/29** · classifier 22/22 · inheritance 13/13 · axis 8/8 · hold 20/20 · all six statics · seal/bracket/card — REGRESSION: PASS, no FLIPs.
8. **Amendments:** D15–D20 (builder, hold) · Hermes execution fixes (recorded in round-8-verification.md): test-expectation corrections ×2 (resonance counts all five gates; the missing-key test's serializability preempt) · type fixes ×3 · static re-scopes ×3 (A20 pattern: the coverableRefs comment reword + the classifier/centrifuge guard greps updated to the runMode-guarded forms) · a max-len line fix.

## What opens — the next commissions

- **The relay wiring (integration act, not a dsh commission):** wire Hermes to forward Amihai's confirmations with `correctingRef` — the first LIVE end-to-end closure. The closure machinery is unit-proven since step 6; this is the act that makes it real. Also the fresh-start confirmation becomes mechanical end-to-end here.
- **The instrument/surface (the product, per Amihai's direction):** the card/holds/verdicts rendered for a human to attest — unbuilt, and the real work. Go/no-go = the pilot pull ("they reach for my instrument above others").
- **Step 8 (falsifiable battery consolidation + the deferred integrations):** (1) the boot reader's discovery + persistence-read + MOUNT integration (scanning `fractal.manifest.yml`, gating the preset mount on the reader's report); (2) the auto-cover grant wiring (user-approval consulting `coverableRefs`); (3) folding all batteries into the single `REGRESSION-RC=0` gate.

## Strategy context (settled with Amihai 2026-08-19 — binding direction)

- **No fork.** The 5qln layer ships as a plugin suite on stock dsh; harness patches get upstreamed as PRs or carried minimally.
- **The instrument is the product.** The engine is the chamber; the surface is the soundboard.
- **Depth thesis:** on Hermes 5qln is PERFORMED; on dsh it is REIFIED — typed events in a lossless log, enforced by machinery that runs without Hermes. The aim: the engine running without me.
- **The trace is the person:** lossless logs = the user's cognitive signature; governance of that signature is the covenant, not a feature.

## The loop discipline (unchanged, proven 10 commissions + amendments A6–A20 + the round-8 fixes)

- dsh builds (headless, stateless); Hermes executes and verifies. Never accept "verified by hand".
- Correction rounds: EXACT evidence — failing test names, tracebacks, file:line, real bytes. "Change nothing else."
- Verify EVERY anchor against the real checkout source before applying; additive-only patches; backups + sha256 before touching the checkout.
- Cite file+section for every claim; DESIGN.md is the spec, deviations only when the real machinery forces them.
- **A6–A9** (step 3): build-graph plumbing · invariant companion required per package · test scripts must `export` env vars · package-local project graphs.
- **A10–A13** (step 4): apply-script anchors must not swallow a closing brace · after touching session types, run `pnpm run gen-persistence-catalog` and adopt ITS output as canonical · git identity before committing · unused-var TS6133 breaks the build.
- **A17** (step 5): lint is changed-file type-aware · nvm PATH for pnpm/lefthook · TS union `.find()` needs type guards · repo style rules (max-len 140 — lefthook catches).
- **A18–A20 + round 8** (D7/step 6/step 7): static checkers go stale when new honest emissions land — re-scope them with positive guards and record each. Round-8 specifics: (i) statics grep CODE AND COMMENTS alike — avoid `verdict === 'MOVING'` and "standing policy" literals in comments; (ii) a guard-form change (step 7's `runMode !== 'code' &&` prefix) makes the round-7 positive-guard greps stale — update them in the SAME round, don't wait; (iii) test data with `prop: undefined` never reaches the invariant (session JSON-serializability preempts) — use destructure-rest for missing-key tests; (iv) the card's sourceRatios counts ALL five gates of the chain (x,y,z,a,b), not just gate-x.
- **Two-phase apply:** verify ALL anchors with exact counts first; apply only if every count matches.

## Ops facts (all verified; v6–v8 still apply)

- **VPS:** `ssh -i /opt/data/.ssh/hostinger_vps1 -p 2222 -o ConnectTimeout=15 deploy@187.127.101.253`
- **Workspace:** container `/opt/data/dsh-ws/fractal-engine/` ↔ VPS `/home/deploy/fractal-engine/`. Local publish repo copy: `/opt/data/repos/fractal-engine/` (origin 5qln/fractal-engine, at **`ee8196b`** — steps 1–6 + D7 published; step 7 publishes after attestation).
- **Checkout:** `/home/deploy/deepseek-harness` at **`40496a9`**. Builder run: `run-commission-N.sh` pattern (npx @deepseek-ai/dsh --profile headless, log buffered to run-rN.log, setsid, poll kill -0). Verification runs: `pnpm dsh` from the checkout for patched-harness runs; test batteries via the build/*/test scripts with `DSH_HARNESS` exported.
- **Round-8 artifacts:** `build/modes/` (21 builder files), `round-8-verification.md`, `apply-modes-patches.py`, `verify-modes-anchors.sh`, `fix-modes-statics.py`, `run-r12.log`, `backup-d8debc8/` (sha256 manifest).
- **Test battery (all green as of 40496a9):** modes 29/29 · classifier 22/22 · inheritance 13/13 · axis 8/8 · hold 20/20 · statics ×6 · seal/bracket/card.
- **Doctrine:** machine proposes, human attests; headless stays headless; walls of text fail; report after every round, short and verified; the corruption-count derivation stays flagged as a PROPOSAL.

## First action in the new session

**DECIDED (Amihai, 2026-08-19): the RELAY WIRING is next.** Read this file + `round-8-verification.md`, verify the checkout is at `40496a9` and the publish repo at `2320c14`, then start the relay wiring — no gate-ask needed.

### Relay wiring — starting facts (the integration act, NOT a dsh commission)

- **The wire exists since step 6:** `packages/llm/llm/src/message.ts:101` — `MessageSourceMap.user` carries `correctingRef?: string`. The relay contract (builder's classifier note §3): Hermes forwards the human's confirmation as `createUserMessage({ content: [...], source: { kind: 'user', correctingRef: String(<held claimRef>) } })` via the normal followup/send path. Malformed/absent/stale ref → classified question/continuation, never an error.
- **The framing (step-4-scope.md):** the confirmation surface is where the human is — the chain him → Hermes → dsh; nothing in dsh asks a human directly. The confirmation rides back down the same chain.
- **The closure machinery (proven since round 7):** a human claim with `correctingRef` targeting an open held ref → classifier `correction` → gate-x `state:'attested'`/`source:'emergent'` → the fold's per-ref close removes EXACTLY that HeldEntry. The held list surfaces via `fractal/held-surface` before the next human turn.
- **Live surfaces:** dsh web on the VPS (`127.0.0.1:3080`, local-only — interact via browser) or the headless profile; the harness checkout at `/home/deploy/deepseek-harness` (40496a9) is the patched build; `DEEPSEEK_BASE_URL=http://127.0.0.1:4000`, key in `~/deepseek-harness/.env`.
- **What "wired" means (verify honestly):** one REAL end-to-end flow — a session holds at a fresh declaration → the held list surfaces → Hermes forwards Amihai's word with `correctingRef` → the log records the attested/emergent closure → the fold closes exactly that ref → the card/held list updates. Evidence = the session log bytes, not claims.

*The build is the answer to one question: can the machine be the fractal, running — every gate, every axis check, every hold, every mode — and still stay off the center?*
