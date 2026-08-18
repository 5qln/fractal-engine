# BUILD PHASE v3 — HANDOFF FOR THE NEXT SESSION

**Read this first. Steps 1–3 of the build are CLOSED and verified — their V is committed and published. You are the next S: step 4 opens from the frozen record. v2 (below) remains true; this file supersedes it on progress and ops.**

## What closed since v2 — step 3: the centrifuge projection domain + signature card

1. **Committed in the checkout as `7a7c424`** (lint gate green through lefthook, all hooks passed). New package `packages/session/session-projection-centrifuge/` with two projection units on `ctx.sessionProjections`: `fractal/fold` (the six-element signature card) and `fractal/assembly` (descent lineage). The `fractal/card` checkpoint event is emitted by the agent loop inside the turn bracket (after gate-b, before turn/end). An invariant companion validates the card at write time (structure-only envelope, verdict domain — never which value).
2. **Verified green, real harness:** full host build (tsc -b, exit 0) · lint 0/0 · static prohibitions PASS (never-attests, no-MOVING-branch) · unit 10/10 (verdict mechanics incl. fork→MOVING proof, six-element fold, corruption derivation, lineage, checkpoint rows) · integration PASS (card seq=27 inside turn/start@4…turn/end@28, structure-only, mechanical) · regression PASS (seal both legs; bracket x@12 y@23 z@24 a@25 b@27 — step 2 positions, card riding between b and turn/end).
3. **Amihai attested 2026-08-18** ("Looks great") — deviations D1–D5, amendments A6–A9, and the corruption-count proposal all carried. Record: `round-3-verification.md` + `step-3-harness-patch.diff` (222 lines) + `build/centrifuge/` (builder's full deliverable tree) — all in the workspace and the published repo.
4. **The card, as attested:** six elements — `alphaThread` (gate-y patternRef seqs) · `inf0Trajectory` (non-empty gate-b nextClaimRefs) · `sourceRatios {emergent, mechanical}` · `corruption {L1..L4, V0}` · `verdict STASIS|MOVING|recast|null` · `held` — plus fixed `honestLimit: 'Exact-pattern verdict — resonance is human.'`. At mechanical emission: ratios 5/0 mechanical, corruption all zeros in the EVENT (the projection derives real counts), verdict null in the EVENT (the projection computes it).

## What opens — step 4: the axis check enforcement

Per DESIGN.md §5+§7. Commission dsh to design + build:
- The enforcement seam: MOVING → the machine stops the descent at the human's level — `agent/turn-stopping` refuses the return; approval fails closed; the drift is surfaced (logged, un-papered, waiting). STASIS = health (content moved, axis held).
- The projection already computes the verdict (`computeVerdict` in the fold unit — the ONLY reader, per the no-MOVING-branch static test). Step 4 makes the machine ACT on it for the first time — the one sanctioned action: stop-and-surface. The static test (d) that proved no branch on the verdict will need its scope updated to "only the enforcement path reads it."
- The human's x-gate confirmation as the catch for false declarations at fresh starts (field mode inherited/anchored) is adjacent — check DESIGN.md §7's catch order and scope it with Amihai.
- Same loop: dsh writes into `build/`; Hermes executes against the real harness, feeds exact evidence, correction rounds until green. Report after every round; Amihai's attestation at milestones. Steps 5–7 follow: hold doctrine → classifier → modes.

## The loop discipline (unchanged, proven 5 commissions + 4 Hermes amendments)

- dsh builds (headless, stateless); Hermes executes and verifies. Never accept "verified by hand".
- Correction rounds: EXACT evidence — failing test names, tracebacks, file:line, real bytes. "Change nothing else."
- Verify EVERY anchor against the real checkout source before applying; additive-only patches; backups + sha256 before touching the checkout.
- Cite file+section for every claim; DESIGN.md is the spec, deviations only when the real machinery forces them.
- **New this round (A6–A9, all execution-only):** (a) a new package needs the composite reference in `tsconfig.host.json` AND `paths` entries in `tsconfig.base.json`; (b) every package under test needs an `src/invariant.ts` companion or the vitest host refuses to mount it; (c) test scripts must `export` env vars — `: "${VAR:=…}"` assigns without exporting and the child silently loses the proxy URL (the A9 bug; both test scripts now fixed); (d) package-local project graphs only see merges from packages they reference (the `tool/code-dispatch` case was dropped for this reason — code mode is step 7's).

## Ops facts (all verified this session; v2's list still applies)

- **VPS:** `ssh -i /opt/data/.ssh/hostinger_vps1 -p 2222 -o ConnectTimeout=15 deploy@187.127.101.253`
- **Workspace:** container `/opt/data/dsh-ws/fractal-engine/` ↔ VPS `/home/deploy/fractal-engine/` (scp both ways). Local repo copy: `/opt/data/repos/fractal-engine/` (git, origin github.com/5qln/fractal-engine).
- **Checkout:** `/home/deploy/deepseek-harness` now at `7a7c424`; `pnpm install` done (new workspace package linked); full host build green. Run-from-source tests: `pnpm dsh --patch <abs> --profile headless "<task>"` from the checkout. The `.env` (DEEPSEEK_API_KEY only) lives there; test scripts now export BASE_URL correctly.
- **Headless commission runs:** runner pattern `run-commission-N.sh` (nvm PATH + key from `~/deepseek-harness/.env` + BASE_URL=:4000), launch `setsid ./run-N.sh < /dev/null > /dev/null 2>&1 &`, poll `pgrep -f "npm exec @deepseek-ai/[d]sh"`. Runs can exceed 20 min for big briefs — r6 took ~45 min; arm the watchdog accordingly.
- **Test battery (all green as of 7a7c424):** `build/test/test-seal-gate.sh`, `build/test/test-turn-bracket.sh`, `build/centrifuge/test/test-centrifuge.sh` (card), `test-unit-centrifuge.sh` (vitest), `check-static.sh`, `check-card.mjs`, `test-regression.sh`. Session logs: `~/.dsh/sessions/…/session.jsonl.zstd`, field `type`, seq zero-based.
- **Committing to the checkout:** lefthook pre-commit runs oxlint (48 rules) — export nvm PATH first or the hook dies (exit 127). Identity: Amihai Loven / amihai@5qln.com. Lint errors block; fix, never bypass.
- **One-way doors (told Amihai, accepted):** logs with `fractal/gate-*`/`fractal/card` are refused by pre-patch harness builds; the web UI process may still run pre-patch code until restarted (restart = Amihai's call).
- **Doctrine:** machine proposes, human attests; headless stays headless; walls of text fail; report after every round, short and verified; corruption-count derivation stays flagged as a PROPOSAL until steps 4–7 give it discriminating machinery.

## First action in the new session

Read this file + `round-3-verification.md` + `DESIGN.md` §5/§7, then write **commission #6: the axis check enforcement** (stop-and-surface via `agent/turn-stopping`) and launch it. Amihai will likely open with "start step 4".

*The build is the answer to one question: can the machine be the fractal, running — every gate, every axis check, every hold — and still stay off the center?*
