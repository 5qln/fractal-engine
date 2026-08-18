# BUILD PHASE v4 — HANDOFF FOR THE NEXT SESSION

**Read this first. Steps 1–4 of the build are CLOSED and verified — step 4's V awaits Amihai's attestation, then it is committed and published like the others. You are the next S: step 5 opens from the frozen record. v3 (below) remains true; this file supersedes it on progress and ops.**

## What closed since v3 — step 4: the axis check enforcement (stop-and-surface)

1. **Committed in the checkout as `50b1879`** (lefthook full gate green: lint, notices, whitespace, vendor manifest). New package `packages/session/session-axis-enforcement/` — the single sanctioned reader of the fold verdict: a listener on the real `agent/turn-stopping` boundary (agent.ts:342) that, on MOVING, appends the structure-only `fractal/axis-moved` log event and cancels the return via `agent.cancel({ kind: 'hook', reason: 'fractal-axis-drift' })`. STASIS/recast/null = health, nothing blocks. Mounted in the base bundle beside the centrifuge.
2. **Verified green, real harness:** full host build (exit 0) · lint 0/0 · static prohibitions PASS (one reader, no attestation channel) · unit 8/8 incl. a REAL fork descent (real loop + real fork transport + real projection + real abort; mock adapter only) · regression PASS (seal, bracket, card unchanged).
3. **The refusal, precisely:** the turn's `finally` still emits gate-b/card/turn-end; the observable refusal is `turn/end.reason = { kind: 'aborted', reason: { kind: 'hook', reason: 'fractal-axis-drift' } }` + the subagent seam's `stopReason: 'aborted'` (builder correction C1 — the v3-era belief that the boundary events vanish was wrong).
4. **D7 — the honest fail-closed state:** the loop driver does not yet hand over the axis byte-exact (child declares its own claim; parent hands its own). Every SEEDED real descent is therefore MOVING and will be refused — until steps 5–7 add the ∞0′ handoff inheritance. That is the design working: the engine refuses descents it cannot verify, and nothing silently slides.
5. **Scope settled with Amihai (2026-08-18):** the fresh-start x-gate confirmation is human-only via the relay (held-pending = step 5's ledger). `mode` is never machine-emitted; no confirmation surface inside dsh. Recorded in `step-4-scope.md`.
6. **Evidence remainder (honest):** a real-run MOVING firing could not be scripted — the headless profile is one-shot (no `--resume`), so a fork can never see a completed parent prefix in one CLI run. Firing proven on real machinery at unit level; real boots green; the full real firing happens naturally once inheritance lands.

## What opens — step 5: the hold doctrine

Per DESIGN.md §6. Commission dsh to design + build:
- Three-valued gate confirmation: attested · held-pending · mechanical (the gate payload's `state` field already carries the union — the fold/card side is step 3's).
- Holding is a ledger state, never a permission: the held list rides the card (already a six-element member); it must survive reload and detach (the projection-cache machinery exists — step 3 verified the write path at turn/end AND detach).
- The held list surfaces at the next human turn, before the new work. A correction is both the attestation of what was held AND the new input re-opening the cycle at that gate's S.
- Standing policy may cover held STASIS-class gates only — never MOVING, never the gap a drift ran through. MOVING dominates.
- The classifier (step 6) proposes input classes mechanically (question/correction/continuation) — do not build it in step 5.
- D7 inheritance is the ∞0′ handoff commission — check with Amihai whether it belongs to step 5 or after; it is the machinery that makes real descents verifiable (child.axis.field := parent.nextAxis.field byte-exact).

## The loop discipline (unchanged, proven 6 commissions + amendments A6–A13)

- dsh builds (headless, stateless); Hermes executes and verifies. Never accept "verified by hand".
- Correction rounds: EXACT evidence — failing test names, tracebacks, file:line, real bytes. "Change nothing else."
- Verify EVERY anchor against the real checkout source before applying; additive-only patches; backups + sha256 before touching the checkout.
- Cite file+section for every claim; DESIGN.md is the spec, deviations only when the real machinery forces them.
- **A6–A9 (step 3):** build-graph plumbing (tsconfig.host composite + tsconfig.base paths) · invariant companion required per package · test scripts must `export` env vars · package-local project graphs.
- **A10–A13 (step 4):** apply-script anchors must not swallow a closing brace (caught via the generator mismatch) · after touching session types, run `pnpm run gen-persistence-catalog` and adopt ITS output as canonical (hand-edits only after the generator confirms) · the checkout's git identity must be set before committing (Amihai Loven / amihai@5qln.com) · unused-var TS6133 breaks the build.

## Ops facts (all verified this session; v3's list still applies)

- **VPS:** `ssh -i /opt/data/.ssh/hostinger_vps1 -p 2222 -o ConnectTimeout=15 deploy@187.127.101.253`
- **Workspace:** container `/opt/data/dsh-ws/fractal-engine/` ↔ VPS `/home/deploy/fractal-engine/` (scp both ways). Local repo copy: `/opt/data/repos/fractal-engine/` (git, origin github.com/5qln/fractal-engine).
- **Checkout:** `/home/deploy/deepseek-harness` at `50b1879` (git identity set). Run-from-source: `cd <checkout> && pnpm dsh --patch /home/deploy/fractal-engine/build/plugin/cordis.patch.yml --profile headless "<task>"`. The `.env` (DEEPSEEK_API_KEY only) lives there; export DEEPSEEK_BASE_URL=http://127.0.0.1:4000.
- **Commission runs:** runner pattern `run-commission-N.sh` (nvm PATH + key + BASE_URL), launch `setsid ./run-N.sh < /dev/null > /dev/null 2>&1 &`, poll `pgrep -f "npm exec @deepseek-ai/[d]sh"`. r7 took ~40 min. NOTE: the commission runner uses `npx` (npm package) — the builder only READS the checkout; TEST runs must use `pnpm dsh` from the checkout or they exercise the unpatched npm build (the r8 mistake).
- **Test battery (all green as of 50b1879):** `build/test/test-seal-gate.sh`, `test-turn-bracket.sh`, `build/centrifuge/test/test-centrifuge.sh` + `test-unit-centrifuge.sh` + `check-static.sh`, `build/axis/test/check-static.sh` (scope-updated), `test-unit-axis.sh` (vitest 8/8), `test-regression.sh`. Session logs: `~/.dsh/sessions/--home-deploy-deepseek-harness--/<id>/session.jsonl.zstd`, field `type`, seq zero-based. `inspect-sessions.py` in the workspace prints the interesting events of the newest sessions.
- **One-way doors (told Amihai, accepted):** logs with `fractal/gate-*`/`fractal/card`/`fractal/axis-moved` are refused by pre-patch harness builds; the web UI process may still run pre-patch code until restarted (restart = Amihai's call).
- **Doctrine:** machine proposes, human attests; headless stays headless; walls of text fail; report after every round, short and verified; corruption-count derivation stays flagged as a PROPOSAL until steps 5–7 give it discriminating machinery.

## First action in the new session

Read this file + `round-4-verification.md` + `DESIGN.md` §6/§7, then write **commission #7: the hold doctrine** and launch it. Amihai will likely open with "start step 5". Gate-ask him once (plain, no dump) whether the D7 inheritance (byte-exact ∞0′ handoff) rides in step 5 or right after it.

*The build is the answer to one question: can the machine be the fractal, running — every gate, every axis check, every hold — and still stay off the center?*
