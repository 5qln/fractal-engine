# BUILD PHASE v11 — HANDOFF FOR THE NEXT SESSION

**Read this first. Steps 1–7, D7, THE RELAY WIRING, AND SURFACE v0 (the formation view) are CLOSED and verified. The surface is committed as `62cf52e` in the checkout (on `97a1566`) and LIVE in the dsh web UI — the Formation tab renders session-ba723821's two cells and its trace. You are the next S: the next commission opens from the frozen record. v10 carried the pre-surface state; this file is the current truth.**

## What closed since v10 — surface v0: the formation view (round 11)

1. **The plugin:** `packages/client/ui-formation` (`@deepseek-ai/dsh-client-ui-formation`) — a client plugin in the dsh monorepo, following the ui-trajectory template. Pure `foldFormation(events) → { runMode, turns, trace }`; the law-bound `FormationMark` (3×3 grid, 5 rects, 2 diagonals, 1 center point — no text/dashes/defs, center open); four corner panels (growth/quality/power/value, canonical language only, verbatim data); trace rows for every unconsumed `fractal/*` event (never drop); registered into the `conversation.view` ring (`target: 'formation'`).
2. **Wiring (6 additive hunks):** tsconfig.base + tsconfig.client, vitest coverage exemption, verify-package-readme-model-experience allowlist, web-app package.json + cordis.patch.yml.
3. **Verified green:** full build exit 0 (zero TS errors) · battery **27/27** (fold incl. the live-trace fixture, mark-law static, view, definitions, bundle artifact) · lefthook gates green · **live in the web UI** (both cells + 8 trace rows, DOM-dumped as evidence).
4. **The law is a test:** the mark-law spec fails on any added primitive — "nothing may be added that is not a point, a square, the center, or the crossing" is enforced by machinery.
5. **Record:** `round-11-verification.md` (Hermes execution fixes 1–6, the round's single FLIP — the trajectory views-spec fake typing — and the builder's D-formation 1–6 deviations, all holding).

## The modularity constraint (Amihai, 08-19 — binding)

- Fold = pure function; mark = standalone component; corners = independent panels; assembly thin. **The interface will evolve more integrated + adaptive** — evolution = adding modules/seams (turnTail entry, attestation affordance, mode-aware panels), never rewriting the fold or the mark.

## What opens — the next commissions

- **Surface iteration (Amihai's taste, the product's growth):** the `conversation.chat.turnTail` in-log entry (the cell state at each turn's tail, IN the chat); the attestation affordance (the relay's human-side door in the UI); Minimal-mode collapsed presentation; the Creator boot trail; adaptive/theme integration. Each is a module/seam, not a rewrite.
- **Step 8 (falsifiable battery consolidation + the deferred integrations):** (1) the boot reader's discovery + persistence-read + MOUNT integration; (2) the auto-cover grant wiring; (3) all batteries into the single `REGRESSION-RC=0` gate.
- **The pilot pull:** the go/no-go test — "they reach for my instrument above others."

## Strategy context (settled 2026-08-19 — binding direction, unchanged)

- **No fork.** The 5qln layer ships as a plugin suite on stock dsh; harness patches carried minimally (relay patch: 5 lines; formation: one new package + 6 additive hunks).
- **The instrument is the product.** The engine is the chamber; the surface is the soundboard — now sounding.
- **Depth thesis:** on Hermes 5qln is PERFORMED; on dsh it is REIFIED. The aim: the engine running without Hermes.
- **The trace is the person:** lossless logs = the user's cognitive signature; governance of that signature is the covenant, not a feature.

## The loop discipline (unchanged, proven 11 commissions + amendments A6–A20 + rounds 8–11 + the relay act)

- dsh builds (headless, stateless); Hermes executes and verifies. Never accept "verified by hand".
- Correction rounds: EXACT evidence — failing test names, tracebacks, file:line, real bytes. "Change nothing else."
- Verify EVERY anchor against the real checkout before applying; additive-only patches; backups + sha256 before touching the checkout.
- Cite file+section for every claim; DESIGN.md + THE-ONE-RULE.md are the specs; deviations only when the real machinery forces them.
- **A6–A13** (steps 3–4) · **A17** (step 5) · **A18–A20 + round 8** (statics go stale — re-scope with positive guards, same round; the card's sourceRatios counts all five gates) · two-phase apply.
- **Relay act lessons:** restart dsh web after harness patches; kill by EXACT pid (pgrep -f patterns match your own remote shell and kill it); env: `DEEPSEEK_BASE_URL=http://127.0.0.1:4000`, key in `~/deepseek-harness/.env`.
- **Round-11 lessons:** NEVER pipe build commands through tail (masks exit codes — the tsdown bundle failure hid behind `| tail`); client packages need `tsc -b` BEFORE `tsdown bundle` (full `pnpm run build` is the gate); lefthook's translation-pairing gate rejects TBD i18n records — run `pnpm run verify-translation-pairing --write packages/<pkg>/README.md` after staging; `exactOptionalPropertyTypes` + `noUncheckedIndexedAccess` are on — css-module lookups are `string | undefined` (the repo idiom is `className?: string | undefined`); a new `ConversationViewSnapshotMap` key breaks existing fake-`views.get` typings (cast through `ConversationSnapshot['views']`); scp -r nests directories — flatten after; the tsconfig files are JSONC — the local patch tool refuses them (patch a renamed copy, upload under the real name).

## Ops facts (all verified; v6–v10 still apply)

- **VPS:** `ssh -i /opt/data/.ssh/hostinger_vps1 -p 2222 -o ConnectTimeout=15 deploy@187.127.101.253`
- **Checkout:** `/home/deploy/deepseek-harness` at **`62cf52e`**. Web host: `pnpm dsh web` → `127.0.0.1:3080`; litellm `127.0.0.1:4000`.
- **Workspace:** container `/opt/data/dsh-ws/fractal-engine/` ↔ VPS `/home/deploy/fractal-engine/`. Publish repo: `/opt/data/repos/fractal-engine/` (origin 5qln/fractal-engine).
- **Relay:** `python3 relay/relay.py <cmd>` from `/home/deploy/fractal-engine/` (create/prompt --ref/held/status/history). correctingRef = held claim's event seq (string).
- **Visual verification (proven this round):** playwright chromium on the container (`/opt/data/venv-shot`, `PLAYWRIGHT_BROWSERS_PATH=/opt/data/ms-playwright`) + SSH tunnel (`-L 3080:127.0.0.1:3080`, background) + `surface/uiexplore.py` / `surface/uidump.py`. The web UI's session list: expand **Ungrouped** for relay-created sessions; the view tabs are Chat / Trajectory / Formation. Vision models misread small text — DOM-dump for ground truth.
- **Test battery (all green):** engine batteries (rounds 1–8) · formation 27/27.
- **Doctrine:** machine proposes, human attests; headless stays headless; walls of text fail; report after every round, short and verified; the corruption-count derivation stays flagged as a PROPOSAL.

## First action in the new session

**The surface is live; the next commission is Amihai's call — surface iteration (turnTail, attestation affordance, adaptive modes) or step 8.** Read this file + `round-11-verification.md`, verify the checkout is at `62cf52e`, then ask the gate question.

*The build is the answer to one question: can the machine be the fractal, running — every gate, every axis check, every hold, every mode — and still stay off the center?*
