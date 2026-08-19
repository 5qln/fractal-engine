# BUILD PHASE v6 — HANDOFF FOR THE NEXT SESSION

**Read this first. Steps 1–5 AND the D7 ∞0′ inheritance are CLOSED and verified — D7 is committed as `e86602a` and awaits Amihai's attestation, then it is committed/published like the others. You are the next S: the next commission opens from the frozen record. v5 (below, superseded) remains true on the steps 1–5 machinery; this file supersedes it on progress and ops.**

## What closed since v5 — D7: the ∞0′ inheritance (the byte-exact axis handoff)

1. **Committed in the checkout as `e86602a`** (lefthook full gate green: staged lint 0/0, whitespace, vendor manifest). One code target, `packages/core/agent-loop/src/agent.ts` (hunks D1–D5), the flipped axis spec, and one new spec file:
   - **Gate-x inheritance selection:** before emitting gate-x, `findLast(e => e.type === 'fractal/gate-b')` — at gate-x the current turn's gate-b does not exist yet, so the last one IS the parent's handoff (the fork seed's parent handoff for a seeded first turn; the previous turn's handoff for later turns). Continuation → `declaredField := { ...parentHandoff.data.nextAxis.field }` BYTE-EXACT (mode + anchor). No prior gate-b → true fresh start → `{ anchor: claimRef }` as before. The §7 "else session id, else goal id" fallback collapses to rung 1 by construction (claimRef ≥ 0 proven, design note §3).
   - **Gate-b re-hand:** `turnGate` gains `declaredField`/`declaredDelta` (written at gate-x, reset per turn with claimRef/emitted). gate-b emits `nextAxis: { field: this.turnGate.declaredField, delta: this.turnGate.declaredDelta }` — never the old claimRef fabrication.
   - **Delta declared fresh at each x-gate:** `declaredDelta = [claimRef]` — the new surface's birth event ref (§7 line 49). Equal-field descents now compute STASIS (fields equal, surfaces differ); `recast` becomes the same-surface arm, mechanically rare (stated honestly).
   - **Mode unchanged:** machine emits anchor only; mode stays the human's x-gate mark (step 6). The fold's `(mode ?? null)` comparison keeps reducing to the anchor.
   - **Two stale comments corrected** (C1/C2, A17c-style) in the same apply.
2. **Verified green, real harness:** full host build exit 0 · lint 0/0 (89 rules, 2471 files) · D7 statics PASS · **inheritance battery 13/13** — including (c) the-unblock: a REAL fork descent computes STASIS, lands zero `fractal/axis-moved`, and the child's turn completes (the D7 unblock) — and (d) tamper-still-refuses: a hand-built drifted child still → MOVING → axis-moved + cancel (the fail-closed arm) · axis battery 8/8 with the FLIP applied · hold 20/20 unchanged · seal/bracket/card regression green.
3. **The FLIP (applied by Hermes, A17e precedent):** the axis battery's real-fork-descent test (a) now expects STASIS/completion — `stopReason 'completed'`, zero axis-moved, turn/end completed, fold verdict 'STASIS' via the snapshot API. Exactly 1 of 8 flipped; the direct-listener MOVING-refusal test (the tamper arm) and the other 7 stay green unchanged.
4. **A18 (Hermes, execution-only):** the step-4 axis `check-static.sh` still carried the pre-step-5 scope — it flagged the fold's hold-ledger marking (index.ts:233 `coverable:` + :247 dominated rule) as verdict branches. PRE-EXISTING staleness (the fold is sha256-identical to its 44f6660 backup; D7 never touched it), not a D7 regression. Scope-updated: the fold moved out of the never-branch set into a dedicated (c2) check allowing EXACTLY those two ledger lines; the enforcement listener remains the single ACTION reader.
5. **Honest remainders:** a real-run MOVING firing can no longer be produced by the honest driver (inheritance is by construction) — the fail-closed arm is proven at the listener unit level with hand-built drifted logs · `recast` mechanically rare · fresh-session turn 2+ inherits AND holds (step-5 settled behavior; step 6 refines) · step 5 AND D7 await attestation, publication follows.

## What opens — the next commission

**Step 6: the classifier** (DESIGN.md §6 line 42) — the only remaining candidate; the D7 order question is closed. Mechanical input classes (question/correction/continuation), per-ref targeting of a human correction to a held gate, the `state: 'attested'` closure emission, the re-opening mechanics at the held gate's S, and (per the D7 design note §11) the mode marking at the human's x-gate + the hold-vs-inherited refinement. Ask Amihai once (plain, no dump): start step 6?

## The loop discipline (unchanged, proven 8 commissions + amendments A6–A18)

- dsh builds (headless, stateless); Hermes executes and verifies. Never accept "verified by hand".
- Correction rounds: EXACT evidence — failing test names, tracebacks, file:line, real bytes. "Change nothing else."
- Verify EVERY anchor against the real checkout source before applying; additive-only patches; backups + sha256 before touching the checkout.
- Cite file+section for every claim; DESIGN.md is the spec, deviations only when the real machinery forces them.
- **A6–A9 (step 3):** build-graph plumbing · invariant companion required per package · test scripts must `export` env vars · package-local project graphs.
- **A10–A13 (step 4):** apply-script anchors must not swallow a closing brace · after touching session types, run `pnpm run gen-persistence-catalog` and adopt ITS output as canonical · the checkout's git identity must be set before committing (Amihai Loven / amihai@5qln.com) · unused-var TS6133 breaks the build.
- **A17 (step 5):** the repo's lint is CHANGED-FILE type-aware · `pnpm run lint` AND lefthook need `node` on PATH — export the nvm PATH before `git commit` · TS union `.find()` results need type-guard narrowing in specs · repo style: arrow block bodies need parenthesized args, no void-returning shorthand arrows.
- **A18 (D7):** the step-4 axis static check now carries a (c2) fold-ledger allowlist — if a future step adds fold verdict branches, extend the allowlist AND flag it in the verification record.
- **Two-phase apply pattern (proven again this round):** verify ALL anchors with exact counts first (15/15 HIT), apply only if every count matches — zero half-applied states. The FLIP is a scope-update of test EXPECTATIONS, applied by Hermes after the code patch, flagged in the record.

## Ops facts (all verified this session; v5's list still applies)

- **VPS:** `ssh -i /opt/data/.ssh/hostinger_vps1 -p 2222 -o ConnectTimeout=15 deploy@187.127.101.253`
- **Workspace:** container `/opt/data/dsh-ws/fractal-engine/` ↔ VPS `/home/deploy/fractal-engine/` (scp both ways). Local repo copy: `/opt/data/repos/fractal-engine/` (git, origin github.com/5qln/fractal-engine — still at the step-4 publish `b2dd519`; step 5 + D7 publish after attestation).
- **Checkout:** `/home/deploy/deepseek-harness` at **`e86602a`** (git identity set). Run-from-source: `cd <checkout> && pnpm dsh --patch /home/deploy/fractal-engine/build/plugin/cordis.patch.yml --profile headless "<task>"`. The `.env` (DEEPSEEK_API_KEY only) lives there; export DEEPSEEK_BASE_URL=http://127.0.0.1:4000.
- **Commission runs:** runner pattern `run-commission-N.sh` (nvm PATH + key + BASE_URL), launch `setsid ./run-N.sh < /dev/null > /dev/null 2>&1 &`, then poll `kill -0 <pid>` (get the pid from `pgrep -af "dsh --profile headless"` — but the pgrep pattern matches the ssh command itself; filter for the `node .../node_modules/.bin/dsh` process). The run log lands ONLY at the end (buffered). r10 took ~17 min.
- **Round-6 artifacts:** `build/inheritance/` (9 builder files), `round-6-verification.md`, `apply-inheritance-patches.py`, `verify-inheritance-anchors.sh`, `run-r10.log` (builder's final answer), `backup-44f6660/` (sha256 manifest of the 6 pre-patch files).
- **Test battery (all green as of e86602a):** seal gate · turn bracket · centrifuge card + centrifuge statics · axis statics (A18) · hold statics · unit: axis 8/8 (flipped), hold 20/20, **inheritance 13/13** (vitest: `packages/session/session-axis-enforcement/tests/inheritance.spec.ts`). Session logs: `~/.dsh/sessions/--home-deploy-fractal-engine--/<id>/session.jsonl.zstd` (commission runs) and `--home-deploy-deepseek-harness--` (test boots). `inspect-sessions.py` in the workspace prints the interesting events.
- **One-way doors (told Amihai, accepted):** logs with `fractal/gate-*`/`fractal/card`/`fractal/axis-moved`/`fractal/held-surface` are refused by pre-patch harness builds. The dsh WEB UI on the VPS is running from the patched checkout (started from the 44f6660 dir — it serves current code; restarting it is Amihai's call).
- **Doctrine:** machine proposes, human attests; headless stays headless; walls of text fail; report after every round, short and verified; the corruption-count derivation stays flagged as a PROPOSAL.

## First action in the new session

Read this file + `round-6-verification.md`, verify the checkout is at `e86602a`, then gate-ask Amihai: **start step 6 (the classifier)?** — then write commission #9 and launch.

*The build is the answer to one question: can the machine be the fractal, running — every gate, every axis check, every hold — and still stay off the center?*
