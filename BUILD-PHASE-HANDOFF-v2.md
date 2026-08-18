# BUILD PHASE v2 — HANDOFF FOR THE NEXT SESSION

**Read this first. Steps 1–2 of the build are CLOSED and verified — their V is committed and published. You are the next S: step 3 opens from the frozen record. The design phase handoff below (v1) remains true; this file supersedes it on progress and ops.**

## What closed (verified, durable, do not redo)

1. **Boot gate** — plugin bundle scaffold at `build/plugin/` (index.js, kernel.txt, cordis.patch.yml, package.json). Real-boot verified: tamper → BOOT GATE REFUSED + "plugin tree failed to load" (tree-level fail-closed, no model call); restore → "boot gate open", exit 0.
2. **The five gate events** — THE NEGOTIATION LANDED. The harness itself now emits `fractal/gate-x..b` as first-class durable session events inside `turn/start`–`turn/end`. Committed in the checkout as **`221c7a1`** (lint-gate green, 141 insertions, 0 deletions). Turn-bracket test **PASS**: x@12 y@23 z@24 a@25 b@27 inside the bracket, each exactly once, `emitted` set enforces no-reopen. All `state: mechanical, source: mechanical`.
3. **Published** — full record at **https://github.com/5qln/fractal-engine** (public, main): DESIGN.md+seal, all 5 design rounds, commissions 1–4 + answers, patch specs, canonical `harness-patch.diff` (applies to `deepseek-harness@47f9438`), tests, round-1/2-verification.md.

## What opens — step 3: the centrifuge projection domain + signature card

Per DESIGN.md §5. Commission dsh to design + build:
- Fold units + assembly unit on `ctx.sessionProjections` (one fold per session in a descent, one assembly under the root, lineage-linked, checkpointed at turn/end + session disposal).
- The signature card, 6 elements: α thread · ∞0′ trajectory · source ratios (emergent:mechanical) · corruption count · STASIS/MOVING verdict · held list.
- Three prohibitions: never attests the card · never acts on MOVING beyond stop-and-surface · never stores content (structure only).
Same loop: dsh writes into `build/`; Hermes executes against the real harness, feeds exact evidence, correction rounds until green. Report to Amihai after every round; his attestation at milestones. Steps 4–7 follow: axis check → hold doctrine → classifier → modes. Battery grows each step.

## The loop discipline (unchanged, proven 4 commissions)

- dsh builds (headless, stateless); Hermes executes and verifies. Never accept "verified by hand".
- Correction rounds: EXACT evidence — failing test names, tracebacks, file:line, real bytes. "Change nothing else." (Commissions 3 & 4 = the pattern.)
- Verify EVERY anchor against the real checkout source before applying; additive-only patches; backups + sha256 before touching the checkout.
- Cite file+section for every claim; DESIGN.md is the spec, deviations only when the real machinery forces them.

## Ops facts (verified working this session)

- **VPS:** `ssh -i /opt/data/.ssh/hostinger_vps1 -p 2222 -o ConnectTimeout=15 deploy@187.127.101.253`
- **Workspace:** container `/opt/data/dsh-ws/fractal-engine/` ↔ VPS `/home/deploy/fractal-engine/` (scp both ways). Local repo copy: `/opt/data/repos/fractal-engine/` (git, origin github.com/5qln/fractal-engine).
- **Headless run (portal-visible):** runner script pattern in the workspace (`run-commission-N.sh`): export nvm PATH + DEEPSEEK_API_KEY (grep from `~/deepseek-harness/.env`) + DEEPSEEK_BASE_URL=http://127.0.0.1:4000; `cd /home/deploy/fractal-engine; npx -y @deepseek-ai/dsh --profile headless "$(cat commission-N.txt)" > run-rN.log 2>&1`. **Launch with `setsid ./run-N.sh < /dev/null > /dev/null 2>&1 &`** — plain nohup+& leaves the ssh session hanging (times out; harmless but noisy). Poll `pgrep -f "npm exec @deepseek-ai/[d]sh"` (the `[d]` bracket breaks pkill self-match — a bare pattern in your own ssh command line kills your own shell, exit 255).
- **Env-guard dance for checkout runs:** the checkout has `.env`; before running `pnpm dsh` FROM the checkout: `mv .env .env.test-bak`, export the key in the launching env, run, `mv` back. Always restore even on failure (same command chain).
- **Real CLI (dev, run-from-source):** launcher flags BEFORE the task: `pnpm dsh --patch <abs> --profile headless "<task>"`. Post-task `--patch` = "unknown option '--patch'".
- **Tests:** `bash build/test/test-seal-gate.sh` (tamper→refuse incl. tree-level; restore→open) and `bash build/test/test-turn-bracket.sh` (auto-finds newest session under `~/.dsh/sessions/`, zstd-decompresses, parses `type` field). Session logs: `session.jsonl.zstd`, field is `type`, seq zero-based.
- **Committing to the checkout:** lefthook pre-commit runs oxlint — export the nvm PATH first or the hook dies with `node: not found` (exit 127). Lint errors block the commit; fix them, never bypass.
- **Web UI:** detached process `pnpm dsh web` from the checkout (no systemd); server child is `node --import tsx/esm apps/cli/src/bin.ts web` on 127.0.0.1:3080. Restart: kill both wrapper + child, `setsid nohup pnpm dsh web > /home/deploy/dsh-web.log 2>&1 &`, verify `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3080` = 200. Restart only with Amihai's word.
- **One-way door (tell Amihai, done once):** logs with `fractal/gate-*` are refused by pre-patch harness builds. Accepted.
- **Doctrine:** machine proposes, human attests; headless stays headless (NO Creator-mode switch); walls of text fail; report after every round, short and verified.

## First action in the new session

Read this file + `round-2-verification.md` + `DESIGN.md` §5, then write **commission #5: the centrifuge projection domain + signature card** and launch it. Amihai will likely open with "start step 3" or "start the build".

*The build is the answer to one question: can the machine be the fractal, running — every gate, every axis check, every hold — and still stay off the center?*
