# BUILD PHASE v5 — HANDOFF FOR THE NEXT SESSION

**Read this first. Steps 1–5 of the build are CLOSED and verified — step 5 is committed as `44f6660` and awaits Amihai's attestation, then it is committed/published like the others. You are the next S: the next commission opens from the frozen record. v4 (below) remains true; this file supersedes it on progress and ops.**

## What closed since v4 — step 5: the hold doctrine (three gate states, first real use)

1. **Committed in the checkout as `44f6660`** (lefthook full gate green: lint 0/0 staged, notices, whitespace, vendor manifest). No new package — the centrifuge fold + the loop driver extended:
   - At a FRESH start (no `session/end-seed` in the log; check = `!session.events.some(e => e.type === 'session/end-seed')`, assigned once in the constructor) the loop driver emits gate-x with `state: 'held-pending'` — the machine proposes the hold; only the human closes it. Seeded continuations stay `'mechanical'`.
   - The fold's `apply()` is the ledger writer: `HeldEntry { ref: String(claimRef), gate: 'x', class: FractalVerdict | null, coverable: boolean }`. Enter on `held-pending` (class = verdict AT hold time; coverable = STASIS/null). Close = the ONLY close path: an `attested` gate-x in a human-claim turn → `held: []` (step 5 holds only gate-x; the per-gate filter widens later). Dominated = when the fold verdict computes MOVING, every open entry is marked `coverable: false` (marks only — never a drift action).
   - The card's `held` (wire, still `string[]`) carries the mechanically derived open refs (`deriveOpenHeldRefs` in the loop driver); the rich ledger lives in the FOLD STATE only. `stateVersion` 1→2 (A14 — stale step-3 checkpoint rows must re-fold).
   - `fractal/held-surface` (log-only, `{ state: 'mechanical', source: 'mechanical', turnRef, held: string[], count }`) emitted at the claim-admission site BEFORE the new gate-x, only when the claim is human-authored and holds are open. Gates nothing. SessionEventMap + known-event-types (generator output adopted as canonical, A12) + invariant companion validators (write-time structure-only refusal).
   - L3 scope-update: `source === 'mechanical' && state === 'attested'` is the false-authority predicate (was `state !== 'mechanical'`); machine-emitted held-pending is the honest mark and does NOT count L3.
2. **Verified green, real harness:** full host build exit 0 · lint 0/0 (89 rules, all files) · static prohibitions PASS (scope-updated — see A17e) · unit 20/20 (ledger 10, loop 3 incl. a REAL fork descent, invariant 7) · regression PASS (seal, bracket, card on a real headless boot, axis 8/8).
3. **Honest remainders:** no live run closes a hold until step 6 (the close transition is unit-proven; the machine never emits `attested`) · every turn of a fresh session holds (D12's "at most one hold" forcing reason is inaccurate for multi-turn sessions — reviewer remark, machinery consistent, close clears all) · D7 still fail-closed: real seeded descents remain MOVING and refused until the inheritance lands.
4. **Amendments A17a–A17e (Hermes, execution-only):** type guards for TS2339 in hold-loop.spec · braces/arrow-parens lint fixes in hold-invariant.spec · close rule `held: []` (the gate-literal comparison is statically always-false in step 5) · honest `| undefined | null` casts in the pre-existing validateCard (the `=== null` wire checks are load-bearing — the changed-file type-aware lint surfaced them) · scope-update of `build/centrifuge/test/check-static.sh` to the §8/A15 scope.
5. **Sync gap fixed:** `step-4-scope.md` was missing from the VPS workspace (never synced after round 4); the builder honestly reconstructed it and Hermes synced the real file. All workspace files now present on the VPS.

## What opens — the next commissions (Amihai's call on order)

Per Amihai's modularity word (2026-08-18): the **D7 inheritance** (byte-exact ∞0′ handoff: `child.axis.field := parent.nextAxis.field`) rides **its own commission**, separate from step 6. Two candidates:

- **D7 inheritance commission (recommended next).** The machinery that makes real descents verifiable: the loop driver hands the parent's `nextAxis.field` byte-exact to the child's declared field at fork. Until it lands, every seeded real descent computes MOVING and step 4 refuses it (fail-closed by design — the engine refuses what it cannot verify). Landing it is also the moment step 4's enforcement gets its first real-run firing and the hold/dominated interaction its first live exercise. DESIGN.md §7 lines 46-48, 70; the step-2 loop driver currently declares the child's own claim as the anchor (agent.ts gate-b `nextAxis: { field: { anchor: this.turnGate.claimRef }, delta: [] }`).
- **Step 6: the classifier.** Mechanical input classes (question/correction/continuation), per-ref targeting of a human correction to a held gate, the `state: 'attested'` closure emission, the re-opening mechanics at the held gate's S. DESIGN.md §6 line 42.

Ask Amihai once (plain, no dump): inheritance first, or classifier first?

## The loop discipline (unchanged, proven 7 commissions + amendments A6–A17)

- dsh builds (headless, stateless); Hermes executes and verifies. Never accept "verified by hand".
- Correction rounds: EXACT evidence — failing test names, tracebacks, file:line, real bytes. "Change nothing else."
- Verify EVERY anchor against the real checkout source before applying; additive-only patches; backups + sha256 before touching the checkout.
- Cite file+section for every claim; DESIGN.md is the spec, deviations only when the real machinery forces them.
- **A6–A9 (step 3):** build-graph plumbing · invariant companion required per package · test scripts must `export` env vars · package-local project graphs.
- **A10–A13 (step 4):** apply-script anchors must not swallow a closing brace · after touching session types, run `pnpm run gen-persistence-catalog` and adopt ITS output as canonical · the checkout's git identity must be set before committing (Amihai Loven / amihai@5qln.com) · unused-var TS6133 breaks the build.
- **A17 (step 5):** the repo's lint is CHANGED-FILE type-aware — touching an old file surfaces its pre-existing type findings (fix them honestly, e.g. the `| undefined | null` casts) · `pnpm run lint` AND lefthook need `node` on PATH — export the nvm PATH before `git commit` (the hook fails with `node: not found` otherwise) · TS union `.find()` results need type-guard narrowing in specs · the repo's style rules: arrows with block bodies need parenthesized args, no void-returning shorthand arrows.
- **Two-phase apply pattern (proven this round):** verify ALL anchors with exact counts first, apply only if every count matches — zero half-applied states.

## Ops facts (all verified this session; v4's list still applies)

- **VPS:** `ssh -i /opt/data/.ssh/hostinger_vps1 -p 2222 -o ConnectTimeout=15 deploy@187.127.101.253`
- **Workspace:** container `/opt/data/dsh-ws/fractal-engine/` ↔ VPS `/home/deploy/fractal-engine/` (scp both ways). Local repo copy: `/opt/data/repos/fractal-engine/` (git, origin github.com/5qln/fractal-engine).
- **Checkout:** `/home/deploy/deepseek-harness` at **`44f6660`** (git identity set). Run-from-source: `cd <checkout> && pnpm dsh --patch /home/deploy/fractal-engine/build/plugin/cordis.patch.yml --profile headless "<task>"`. The `.env` (DEEPSEEK_API_KEY only) lives there; export DEEPSEEK_BASE_URL=http://127.0.0.1:4000.
- **Commission runs:** runner pattern `run-commission-N.sh` (nvm PATH + key + BASE_URL), launch `setsid ./run-N.sh < /dev/null > /dev/null 2>&1 &`, poll `pgrep -f "node_modules/.bin/dsh"` (the npm-exec pattern races). The run log lands ONLY at the end (buffered) — poll the session log mtime instead. r9 took ~45 min.
- **Round-5 artifacts:** `build/hold/` (16 builder files + `backup-50b1879/` sha256 backups), `round-5-verification.md`, `apply-hold-patches.py`, `fix-hold-lint.py`, `verify-hold-anchors.sh`, `commit-msg-step5.txt`, `run-r9.log` (builder's final answer).
- **Test battery (all green as of 44f6660):** `build/test/test-seal-gate.sh`, `test-turn-bracket.sh`, `build/centrifuge/test/test-centrifuge.sh` + `test-unit-centrifuge.sh` + `check-static.sh` (A17e scope-updated), `build/axis/test/check-static.sh`, `test-unit-axis.sh` (vitest 8/8), `build/hold/test/check-static.sh` (step-5 scope), `test-unit-hold.sh` (vitest 20/20), `test-regression.sh`. Session logs: `~/.dsh/sessions/--home-deploy-fractal-engine--/<id>/session.jsonl.zstd` (commission runs) and `--home-deploy-deepseek-harness--` (test boots). `inspect-sessions.py` in the workspace prints the interesting events (edit its base dir per purpose).
- **One-way doors (told Amihai, accepted):** logs with `fractal/gate-*`/`fractal/card`/`fractal/axis-moved`/`fractal/held-surface` are refused by pre-patch harness builds; the web UI process may still run pre-patch code until restarted (restart = Amihai's call).
- **Doctrine:** machine proposes, human attests; headless stays headless; walls of text fail; report after every round, short and verified; the corruption-count derivation stays flagged as a PROPOSAL (its L3 arm was scope-updated this round).

## First action in the new session

Read this file + `round-5-verification.md` + DESIGN.md §6/§7, then gate-ask Amihai: **inheritance commission first, or step 6 classifier first?** (My recommendation: inheritance — it makes real descents verifiable and unblocks the whole descent story.) Then write commission #8 and launch.

*The build is the answer to one question: can the machine be the fractal, running — every gate, every axis check, every hold — and still stay off the center?*
