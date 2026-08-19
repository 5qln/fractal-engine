# BUILD PHASE v12 — HANDOFF FOR THE NEXT SESSION

**Read this first. Steps 1–7, D7, THE RELAY WIRING, SURFACE v0 (the formation view), AND SURFACE v1 (the attestation door) are CLOSED and verified. The door is committed as `db2efd2` (on `62cf52e`) and LIVE — the full loop ran inside the web UI (hold → door → human's word → closure, session-ebd8322d). You are the next S: the next commission opens from the frozen record. v11 carried the pre-door state; this file is the current truth.**

## What closed since v11 — surface v1: the attestation door (round 12)

1. **The wire threads the client now:** `SessionFace.prompt(content, mode, correctingRef?)` (trailing optional; conditional spread into the api call; the subagent branch deliberately untouched). The server side was already wired (relay patch).
2. **The fold knows what's open:** `FormationSnapshot.openHolds` — a pure mirror of `deriveOpenHeldRefs` (agent.ts:279–311): held-pending opens `String(claimRef)`, attested-in-human-claim turns close the target (or all when unqualified).
3. **The door:** `AttestationDoor` — renders inside the power panel on a cell whose hold is OPEN (predicate: `gateX.state === 'held-pending' && claimRef !== null && openHolds.includes(String(claimRef))`); the human types their word, presses send; the word rides verbatim with the ref through the session's own prompt; the server's machinery does the closure. **The machine never attests:** send exists ONLY on the human's click — no auto-fill, no auto-submit, no keyboard send — and the never-attest static (N1–N4) is a grep law over the client source.
4. **Verified:** static PASS · full build exit 0 · **389/389** tests · lefthook green · live in-UI loop proven (door appeared at ref 7, a test word closed it: correction/attested·emergent/anchored, ratios 1·9).
5. **A standing gift:** session-14ee3b6b is deliberately left OPEN-HELD — a real hold with a live door, waiting in dsh for its first human attestation.
6. **Record:** `round-12-verification.md` (Hermes fixes 1–3, no FLIPs, D-v1 1–6 holding).

## The modularity constraint (Amihai, 08-19 — binding, unchanged)

- Fold pure · mark standalone · corners independent panels · the door is its own component · assembly thin. **The interface evolves more integrated + adaptive** — evolution = adding modules/seams, never rewriting the fold or the mark.

## What opens — the next commissions

- **Step 8 (the last engine step):** (1) the boot reader's discovery + persistence-read + MOUNT integration; (2) the auto-cover grant wiring (user-approval consulting `coverableRefs`); (3) folding all batteries into the single `REGRESSION-RC=0` gate.
- **Surface iteration (Amihai's taste):** the `conversation.chat.turnTail` in-log entry (the cell state at each turn's tail, IN the chat); Minimal-mode collapsed presentation; the Creator boot trail; adaptive/theme integration. Each a module/seam.
- **The pilot pull:** the go/no-go test — "they reach for my instrument above others." The instrument now runs its whole loop without Hermes: declare → hold → attest → close, all inside dsh.

## Strategy context (settled 2026-08-19 — binding direction, unchanged)

- **No fork.** The 5qln layer ships as a plugin suite on stock dsh; harness patches carried minimally.
- **The instrument is the product.** Chamber + soundboard + door — now all three.
- **Depth thesis:** the loop runs without Hermes now — Hermes builds and verifies; dsh reifies.
- **The trace is the person:** lossless logs = the user's cognitive signature; governance of that signature is the covenant, not a feature.

## The loop discipline (unchanged, proven 12 commissions + amendments A6–A20 + rounds 8–12 + the relay act)

- dsh builds (headless, stateless); Hermes executes and verifies. Never accept "verified by hand".
- Correction rounds: EXACT evidence. "Change nothing else." Verify EVERY anchor; additive-only; backups + sha256.
- Cite file+section for every claim; DESIGN.md + THE-ONE-RULE.md are the specs.
- **A6–A13 · A17 · A18–A20 + round 8 · two-phase apply** — all binding.
- **Relay act lessons:** restart dsh web after harness patches; kill by EXACT pid (pgrep -f patterns kill your own remote shell); env: `DEEPSEEK_BASE_URL=http://127.0.0.1:4000`, key in `~/deepseek-harness/.env`.
- **Round-11 lessons:** never pipe builds through tail; tsc before tsdown (full build is the gate); i18n pairing record via `verify-translation-pairing --write` after staging; `className?: string | undefined` idiom; new view-map keys break fake-views typings (cast through `ConversationSnapshot['views']`); scp -r nests (flatten); tsconfigs are JSONC (patch renamed copies).
- **Round-12 lessons:** staged lint enforces `no-invalid-void-type` (`deferred<unknown>()`, not `<void>`); commit-message parens break inline `-m` quoting → use `git commit -F msgfile`; the SSH tunnel dies silently (keepalives: `-o ServerAliveInterval=30`; re-check with a local curl before playwright); relay sessions appear under **Ungrouped**; each session's sidebar preview = its declaration's first words (target the RIGHT session text — two similar declarations match twice).
- **Live UI test loop (proven):** `surface/doortest.py` / `dooropen.py` + `uidump.py` (playwright, DOM-dump is ground truth; vision misreads small text).

## Ops facts (all verified; v6–v11 still apply)

- **VPS:** `ssh -i /opt/data/.ssh/hostinger_vps1 -p 2222 -o ConnectTimeout=15 deploy@187.127.101.253`
- **Checkout:** `/home/deploy/deepseek-harness` at **`db2efd2`**. Web host: `pnpm dsh web` → `127.0.0.1:3080`; litellm `127.0.0.1:4000`.
- **Workspace:** container `/opt/data/dsh-ws/fractal-engine/` ↔ VPS `/home/deploy/fractal-engine/`. Publish repo: `/opt/data/repos/fractal-engine/` (origin 5qln/fractal-engine).
- **Relay:** `python3 relay/relay.py <cmd>` from `/home/deploy/fractal-engine/` (create/prompt --ref/held/status/history). correctingRef = held claim's event seq (string).
- **Visual verify:** playwright chromium `/opt/data/venv-shot` + `PLAYWRIGHT_BROWSERS_PATH=/opt/data/ms-playwright` + SSH tunnel (`-L 3080:127.0.0.1:3080` with keepalives).
- **Standing live artifacts:** session-ba723821 (relay closure) · session-ebd8322d (door test, closed) · **session-14ee3b6b (OPEN hold, waiting for the human's first in-UI attestation)**.
- **Test battery (all green):** engine batteries (rounds 1–8) · formation v0+v1 + runtime 389/389.
- **Doctrine:** machine proposes, human attests; headless stays headless; walls of text fail; report after every round, short and verified; the corruption-count derivation stays flagged as a PROPOSAL.

## First action in the new session

**The loop is fully operable inside dsh. The next commission is Amihai's call — step 8 (the last engine step) or surface iteration.** Read this file + `round-12-verification.md`, verify the checkout is at `db2efd2`, then ask the gate question.

*The build is the answer to one question: can the machine be the fractal, running — every gate, every axis check, every hold, every mode — and still stay off the center?*

---

## Addendum 2026-08-19 (same day) — the carry is PUSHED

- **`5qln/deepseek-harness`** (fork of the upstream) now carries the whole 5qln harness carry at **`df3feb2a`** (the merge of upstream's latest `99f6f02` into the carry; zero conflicts; post-merge build exit 0, 0 TS errors, formation+runtime 389/389). Checkout HEAD = `df3feb2a`.
- Commits on top of the previous handoff state: `182b164` (round-11 flip fix + lockfile — previously working-tree-only), `5b6ccee` (door spec `gate.resolve(undefined)` for the fork's pre-push typecheck), `df3feb2a` (the upstream merge).
- Pre-push gate lessons: the fork's pre-push typecheck is stricter than the build (`pnpm` must be on PATH in the push session; `deferred<unknown>().resolve` takes an arg); a fork of a moving upstream needs `fetch + merge` before the first push.
