# BUILD PHASE v8 — HANDOFF FOR THE NEXT SESSION

**Read this first. Steps 1–6 AND D7 are CLOSED and verified — step 6 is committed as `d8debc8` and awaits Amihai's attestation, then publication. You are the next S: the next commission opens from the frozen record. v7 (superseded) covered the mid-flight state; v6 remains the machinery base; this file is the current truth.**

## What closed since v7 — step 6: the classifier (committed `d8debc8`, lefthook green)

1. **The classifier (DESIGN.md §6 line 42, deterministic, never gating):** evaluated once per turn at the gate-x block — correction = human claim + `source.correctingRef` targeting an OPEN held ref (→ gate-x `state: 'attested'`, `source: 'emergent'`, `targetRef`); question = human claim + anchored declaration (→ `held-pending`); continuation = human claim + inherited (→ `mechanical`). Machine claims: no classify event. The class is logged as `fractal/classify` (structure-only, validated by the centrifuge invariant companion) — a proposal that never branches control flow.
2. **The correction wire + relay contract:** `MessageSourceMap.user` gains `correctingRef?: string` (llm message.ts:101). The relay (Hermes) forwards the human's word as `createUserMessage({ content, source: { kind: 'user', correctingRef: String(<held claimRef>) } })`. Malformed/absent/stale ref → classified question/continuation, never an error (D13: structured ref, not content parsing).
3. **The attested closure:** the correction turn's single gate-x records the human's word — `state: 'attested'`, `source: 'emergent'` (the L3 resolution: the fold's L3 predicate still fires on machine-attested only), `field` with `mode: 'anchored'`, `targetRef`. The fold's close rule became PER-REF: `targetRef` present → filter exactly that HeldEntry; absent → the step-5 gate-wide close (backward-compatible).
4. **Hold-vs-inherited refinement:** the hold keys on the anchored declaration (`parentHandoff === undefined` — the D7 predicate); the session-level `freshStart` field is REMOVED. Fresh turn 1 holds; turn 2+ and seeded first turns are mechanical. The round-5 D12 reviewer remark is closed.
5. **Mode marking:** the correction records `mode: 'anchored'` on the declared field; it rides the re-hand and the byte-exact inheritance; verdicts stay STASIS across the next descent (proven through the fold). The `'inherited'` arm is fold-symmetric, not loop-reachable in step 6 (D14).
6. **Verified green, real harness:** build exit 0 · lint 0/0 (2474 files) · classifier battery **22/22** · inheritance 13/13 (FLIP2: one assertion flipped) · axis 8/8 · hold 20/20 · statics all green (classifier, hold A19, axis A18, centrifuge A20) · seal/bracket/card regression RC=0.
7. **Amendments:** D13, D14 (builder, hold) · A19 (builder-proposed: hold static re-scope, applied) · A20 (Hermes: centrifuge static (c2) re-scope — the step-6 closure made "never EMITS attested" stale; now: no hardcoded `state: 'attested',` + positive guard) · check-static backtick escape fix (Hermes, execution-only).

## What opens — the next commissions

- **Step 7: the modes** (DESIGN.md §8): Standard (full card at every return gate; held list first at the next human turn) · Code (card as machine-readable data; read, never attested) · Minimal (collapsed: verdict + corruption + held count + resonance; contents flagged as proposal) · **Creator — the factory floor** (a plugin-authoring run whose artifact is a new cell at the next boot iff its card was attested AND no held-pending gate remains — DESIGN.md §10's genesis; the engine's purpose). Plus §6 line 41: standing-policy coverage of held STASIS-class gates only.
- **The relay wiring (integration act, not a dsh commission):** wire Hermes to forward Amihai's confirmations with `correctingRef` — the first LIVE end-to-end exercise of the closure. This is where step-4-scope.md's fresh-start confirmation becomes mechanical.
- **The instrument/surface (the product, per Amihai's direction this session):** the card/holds/verdicts rendered for a human to attest — unbuilt, and the real work. Go/no-go = the pilot pull ("they reach for my instrument above others").

## Strategy context (settled with Amihai 2026-08-19 — binding direction)

- **No fork.** The 5qln layer ships as a plugin suite on stock dsh; harness patches get upstreamed as PRs or carried minimally.
- **The instrument is the product.** The engine is the chamber; the surface is the soundboard.
- **Depth thesis:** on Hermes 5qln is PERFORMED; on dsh it is REIFIED — typed events in a lossless log, enforced by machinery that runs without Hermes. The aim: the engine running without me.
- **The trace is the person:** lossless logs = the user's cognitive signature; governance of that signature is the covenant, not a feature.

## The loop discipline (unchanged, proven 9 commissions + amendments A6–A20)

- dsh builds (headless, stateless); Hermes executes and verifies. Never accept "verified by hand".
- Correction rounds: EXACT evidence — failing test names, tracebacks, file:line, real bytes. "Change nothing else."
- Verify EVERY anchor against the real checkout source before applying; additive-only patches; backups + sha256 before touching the checkout.
- Cite file+section for every claim; DESIGN.md is the spec, deviations only when the real machinery forces them.
- **A6–A9** (step 3): build-graph plumbing · invariant companion required per package · test scripts must `export` env vars · package-local project graphs.
- **A10–A13** (step 4): apply-script anchors must not swallow a closing brace · after touching session types, run `pnpm run gen-persistence-catalog` and adopt ITS output as canonical · git identity before committing · unused-var TS6133 breaks the build.
- **A17** (step 5): lint is changed-file type-aware · nvm PATH for pnpm/lefthook · TS union `.find()` needs type guards · repo style rules.
- **A18–A20** (D7/step 6): static checkers go stale when new honest emissions land — re-scope them with positive guards and record each (axis A18 (c2) ledger allowlist · hold A19 · centrifuge A20 hardcoded-attested + guard). Also: `check-static.sh` echo lines with backticks need escaping.
- **Two-phase apply:** verify ALL anchors with exact counts first; apply only if every count matches.

## Ops facts (all verified; v6/v7 still apply)

- **VPS:** `ssh -i /opt/data/.ssh/hostinger_vps1 -p 2222 -o ConnectTimeout=15 deploy@187.127.101.253`
- **Workspace:** container `/opt/data/dsh-ws/fractal-engine/` ↔ VPS `/home/deploy/fractal-engine/`. Local publish repo copy: `/opt/data/repos/fractal-engine/` (origin 5qln/fractal-engine, at **`25e2dea`** — steps 5+D7 published; step 6 publishes after attestation).
- **Checkout:** `/home/deploy/deepseek-harness` at **`d8debc8`**. Run-from-source: `pnpm dsh --patch /home/deploy/fractal-engine/build/plugin/cordis.patch.yml --profile headless "<task>"`. `.env` there; export DEEPSEEK_BASE_URL=http://127.0.0.1:4000.
- **Commission runs:** `run-commission-N.sh` pattern; setsid launch; the log lands only at the end (buffered); poll `kill -0 <pid>`.
- **Round-7 artifacts:** `build/classifier/` (16 builder files + `backup-e86602a/` sha256 manifest), `round-7-verification.md`, `apply-classifier-patches.py`, `verify-classifier-anchors.sh`, `run-r11.log`.
- **Test battery (all green as of d8debc8):** classifier 22/22 · inheritance 13/13 (FLIP2) · axis 8/8 · hold 20/20 · statics (classifier, hold A19, axis A18, centrifuge A20, D7) · seal/bracket/card.
- **Doctrine:** machine proposes, human attests; headless stays headless; walls of text fail; report after every round, short and verified; the corruption-count derivation stays flagged as a PROPOSAL.

## First action in the new session

Read this file + `round-7-verification.md`, verify the checkout is at `d8debc8`, then gate-ask Amihai: **step 7 (modes), the relay wiring, or the instrument/surface first?** (Recommendation context: step 7 finishes the engine; the relay wiring makes the closure live; the surface is the product. His call.)

*The build is the answer to one question: can the machine be the fractal, running — every gate, every axis check, every hold — and still stay off the center?*
