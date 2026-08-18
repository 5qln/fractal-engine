# BUILD PHASE — HANDOFF FOR THE NEXT SESSION

**Read this first when Amihai opens the build. The design phase is CLOSED — its ∞0′ is the build. You are the next S.**

## What closed (frozen, sealed, do not redo)

The Fractal Engine design — five rounds Hermes↔dsh, converged 2026-08-18:
- **DESIGN.md** — the converged architecture (readable in one sitting): `/opt/data/dsh-ws/fractal-engine/DESIGN.md`
- **DESIGN.md.seal** — sha256 `125081e39e91bcbcc5ddca0e6d16004fa3acaa8ec63c29235ab1a7830d52ef12`
- Full dialogue record: `/opt/data/dsh-ws/fractal-engine/` (BRIEFING.md, hermes-round2..5.md, design/round-1..5-answer.md, CONVERSATION-SUMMARY.md)
- Wiki mirror (synced): `wiki/raw/sources/fractal-engine-dialogue-2026-08-18/` + milestone in `wiki/fractal dialog/fractal dialog.md`
- VPS mirror: `/home/deploy/fractal-engine/` (same files) + live sessions in `~/.dsh/sessions/--home-deploy-fractal-engine--/`

## What opens — THE BUILD

Goal: implement the design as a plugin bundle inside dsh. The design is the spec; do not redesign it. Build components, in order:

1. **Boot gate** — seal verification at load (kernel.txt, 217 bytes, sha256 `feaa46b4…859b`; refuse on mismatch). Precedent spike: `/opt/data/dsh-5qln`.
2. **The five gate events** (x, y, z, a, b) as durable SessionEvents inside the turn bracket (needs the harness's own cooperation — the negotiation the design anticipated).
3. **The centrifuge projection domain** — fold units + assembly unit on ctx.sessionProjections; the signature card, 6 elements (α thread, ∞0′ chain, source ratios, corruption, STASIS/MOVING, held list).
4. **The axis check** — field/delta comparison; MOVING → agent/turn-stopping listener stops the parent turn; approval fails closed.
5. **The hold doctrine** — three gate states (attested / held-pending / mechanical); held list surfaces at next human turn; corrections re-open the cycle.
6. **Input classifier** — question / correction / continuation (proposes, never gates).
7. **Modes** — Standard (full card), Code (machine-readable), Minimal (collapsed), Creator (factory floor; boot reads the attested card, never decides cell-ness).
8. **Falsifiable battery** — tests for: seal gate, turn bracket + gate chain, the three verdicts (MOVING iff fields differ; recast iff fields equal AND surfaces equal; STASIS iff fields equal AND surfaces differ), hold transitions, MOVING stop-and-surface, catch order.

## The loop discipline (non-negotiable — from agent-harness-teaming + headless-harness-ops skills)

- **dsh builds; Hermes executes and verifies. Never accept "verified by hand".** Run its tests yourself against the real harness on the VPS.
- Correction rounds: feed EXACT evidence (failing test names, tracebacks, file:line, real bytes). "Change nothing else."
- Cite file+section for every dsh claim about its own machinery; verify against the real checkout at `/home/deploy/deepseek-harness` (docs/ staged in the workspace).
- Report to Amihai after every build round: what was built, what failed on first contact, what was fixed, what remains. His attestation at milestones.
- Design doctrine stays law: machine proposes, human attests; the center empty; backstops stay; the four open positions stay open.

## Ops facts (verified working)

- **VPS:** `ssh -i /opt/data/.ssh/hostinger_vps1 -p 2222 -o ConnectTimeout=10 deploy@187.127.101.253`
- **Harness checkout:** `/home/deploy/deepseek-harness` (master). Web UI runs from it; LiteLLM proxy at `http://127.0.0.1:4000`.
- **Build workspace:** VPS `/home/deploy/fractal-engine/` (mirror of container `/opt/data/dsh-ws/fractal-engine/`; sync via scp -P 2222 both ways). Staged dsh docs: `docs/` subdir.
- **Headless run (on VPS, portal-visible):**
  ```bash
  export PATH="$HOME/.nvm/versions/node/v22.23.2/bin:$PATH"
  export DEEPSEEK_API_KEY="$(grep DEEPSEEK_API_KEY ~/deepseek-harness/.env | cut -d= -f2)"
  export DEEPSEEK_BASE_URL=http://127.0.0.1:4000
  cd /home/deploy/fractal-engine && nohup npx -y @deepseek-ai/dsh --profile headless "<task>" > run-rN.log 2>&1 &
  ```
  Then poll: `pgrep -f 'npm exec @deepseek-ai/dsh'` until gone; session lands in `~/.dsh/sessions/--home-deploy-fractal-engine--/`.
- **Container-side fallback:** `npx -y @deepseek-ai/dsh --profile headless` with `DEEPSEEK_API_KEY="$DEEPSEEK_PI_KEY"` (no proxy needed) — works, but sessions invisible to the portal.
- **Amihai's rules:** headless stays (NO Creator-mode switch — he fears it changes behavior). Report frequently, short and verified. Walls of text fail.

## First build step (commission #1)

**The skeleton:** the plugin bundle scaffold (package.json dsh.bundle + cordis patch + index.js), the gate-event extension spec (exact event names/payloads per DESIGN.md §3–§7), and the first tests: seal gate (tamper → refuse) + turn bracket (gate chain as durable events). dsh writes into a `build/` subdir; Hermes executes against the real harness and feeds failures back.
