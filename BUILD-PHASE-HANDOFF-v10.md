# BUILD PHASE v10 — HANDOFF FOR THE NEXT SESSION

**Read this first. Steps 1–7, D7, AND THE RELAY WIRING are CLOSED and verified. The relay is committed as `97a1566` in the checkout (on `40496a9`) and proven by one live end-to-end closure (session-ba723821, 2026-08-19). You are the next S: the next commission opens from the frozen record. v9 carried the relay-wiring decision; this file is the current truth.**

## What closed since v9 — the relay wiring (the integration act, done by Hermes)

1. **The wire exists end-to-end now.** The `correctingRef` channel threaded the browser's own followup path (`packages/host/apiproxy`): the `'user-rpc'` source merge + the `session.prompt` payload type + its zod schema + the handler's source spread. The agent-loop consumption (classifier → correction target → gate-x attested/emergent → fold close) was already live since step 6 — untouched. Build/typecheck/changed-file lint green; full-repo lint keeps the 2 pre-existing session-creator-boot errors (spec-pinned verbatim predicate), recorded.
2. **Relay client:** `relay/relay.py` in the fractal-engine repo (stdlib-only python3) — speaks the web UI's own HTTP RPC (`POST /api/<method>`) against the dsh web host (`127.0.0.1:3080`, long-lived on the VPS). Commands: `create`, `prompt` (with `--ref`), `held`, `status`, `history`.
3. **The live closure (the evidence, in the log bytes):** declaration held at ref 7 → held-surface `[7]` before the next human turn → classify `correction` targetRef 7 → gate-x **attested/emergent** targetRef 7, field mode anchored → fold closed exactly 7 → card `held: []`, `sourceRatios {emergent: 1}`, verdict null, zero corruption. Amihai's word — "Go" — rode the wire verbatim. Full record: `RELAY-WIRING.md`.
4. The first turn's model response was honest to the doctrine: "I will not claim it… optimization toward it — approximations, never arrival." The model's follow-on question after the attestation was cancelled (turn 2 end: aborted/user) — the closure was already complete.

## What opens — the next commissions

- **The instrument/surface (the product, per Amihai's direction):** the card/holds/verdicts rendered for a human to attest — unbuilt, and the real work. The relay is now the door it will use (relay.py reads the same log the surface will render). Go/no-go = the pilot pull ("they reach for my instrument above others").
- **Step 8 (falsifiable battery consolidation + the deferred integrations):** (1) the boot reader's discovery + persistence-read + MOUNT integration (scanning `fractal.manifest.yml`, gating the preset mount on the reader's report); (2) the auto-cover grant wiring (user-approval consulting `coverableRefs`); (3) folding all batteries into the single `REGRESSION-RC=0` gate.
- **Relay polish (when the surface lands):** the held-surface's answer channel (the model's `ask_user_question` tool during a confirmation turn) — currently the relay cancels the turn after the closure; the surface should own that beat.

## Strategy context (settled with Amihai 2026-08-19 — binding direction, unchanged)

- **No fork.** The 5qln layer ships as a plugin suite on stock dsh; harness patches get upstreamed as PRs or carried minimally (the relay patch is a minimal carry: 5 lines in the harness).
- **The instrument is the product.** The engine is the chamber; the surface is the soundboard.
- **Depth thesis:** on Hermes 5qln is PERFORMED; on dsh it is REIFIED — typed events in a lossless log, enforced by machinery that runs without Hermes. The aim: the engine running without me.
- **The trace is the person:** lossless logs = the user's cognitive signature; governance of that signature is the covenant, not a feature.

## The loop discipline (unchanged, proven 10 commissions + amendments A6–A20 + round 8 + the relay act)

- dsh builds (headless, stateless); Hermes executes and verifies. Never accept "verified by hand".
- Correction rounds: EXACT evidence — failing test names, tracebacks, file:line, real bytes. "Change nothing else."
- Verify EVERY anchor against the real checkout source before applying; additive-only patches; backups + sha256 before touching the checkout.
- Cite file+section for every claim; DESIGN.md is the spec, deviations only when the real machinery forces them.
- **A6–A13** (steps 3–4) · **A17** (step 5: lint is changed-file type-aware · nvm PATH for pnpm/lefthook · TS union `.find()` needs type guards · max-len 140) · **A18–A20 + round 8** (statics go stale on honest emissions — re-scope with positive guards, same round; statics grep code AND comments; the card's sourceRatios counts all five gates) · two-phase apply.
- **Relay act lessons:** the web process on the VPS must be RESTARTED to pick up a harness patch (tsx + per-process load) — `kill` the `pnpm dsh web` tree and relaunch with `DEEPSEEK_BASE_URL=http://127.0.0.1:4000` exported; the dsh env loader reads the API key from `~/deepseek-harness/.env`; `pnpm run lint` (full-repo) ≠ the staged lefthook gate (2 pre-existing session-creator-boot errors live only in the full run — don't "fix" the spec-pinned predicate).

## Ops facts (all verified; v6–v9 still apply)

- **VPS:** `ssh -i /opt/data/.ssh/hostinger_vps1 -p 2222 -o ConnectTimeout=15 deploy@187.127.101.253`
- **Checkout:** `/home/deploy/deepseek-harness` at **`97a1566`** (relay wiring on `40496a9`). Web host: `pnpm dsh web` → `127.0.0.1:3080`, model via litellm `127.0.0.1:4000`, key in `~/deepseek-harness/.env`.
- **Workspace:** container `/opt/data/dsh-ws/fractal-engine/` ↔ VPS `/home/deploy/fractal-engine/`. Local publish repo copy: `/opt/data/repos/fractal-engine/` (origin 5qln/fractal-engine).
- **Relay:** `python3 relay/relay.py <cmd>` from `/home/deploy/fractal-engine/` — `create`, `prompt SID TEXT [--ref R]`, `held SID`, `status SID`, `history SID`. The correctingRef value = the held claim's event seq (string).
- **Test battery (all green as of 40496a9):** modes 29/29 · classifier 22/22 · inheritance 13/13 · axis 8/8 · hold 20/20 · statics ×6 · seal/bracket/card. The relay act ran build + typecheck + changed-file lint only — no battery changes.
- **Doctrine:** machine proposes, human attests; headless stays headless; walls of text fail; report after every round, short and verified; the corruption-count derivation stays flagged as a PROPOSAL.

## First action in the new session

**The relay is live; the next commission is Amihai's call — the instrument/surface (the product) or step 8 (the deferred integrations).** Read this file + `RELAY-WIRING.md`, verify the checkout is at `97a1566`, then ask the gate question (the relay decision consumed the standing no-gate-ask).

*The build is the answer to one question: can the machine be the fractal, running — every gate, every axis check, every hold, every mode — and still stay off the center?*
