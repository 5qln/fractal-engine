# RELAY WIRING — ROUND RECORD (Hermes, the integration act — NOT a dsh commission)

**Date:** 2026-08-19
**Act:** wire Hermes → dsh with the `correctingRef` channel; prove one REAL end-to-end closure. Evidence = session log bytes.

## What was wired

1. **Harness patch (checkout `40496a9` → `97a1566`, lefthook staged gate green):** the `correctingRef` thread through the browser's own followup path — `packages/host/apiproxy/`:
   - `api/sessions.ts` — the `'user-rpc'` `MessageSourceMap` merge gains `correctingRef?: string`; the `SessionsApi.prompt` payload type gains `correctingRef?: string`.
   - `api/sessions.schema.ts` — `sessionPromptRequestSchema` gains `correctingRef: z.string().optional()`.
   - `api-proxy.ts` — the prompt handler destructures and spreads `correctingRef` into the durable user-message source.
   - The agent-loop consumption (classifier → `correctionTarget` → gate-x `attested`/`emergent` → fold close) was already live since step 6 — untouched.
   - Build + typecheck + changed-file lint green on the VPS. Full-repo `pnpm run lint` still reports the 2 pre-existing `session-creator-boot` errors (the spec-pinned verbatim predicate `attested === true`) — recorded, not introduced.
2. **Relay client (`relay/relay.py`, stdlib-only python3):** speaks the web UI's own HTTP RPC (`POST /api/<method>`, the `client-request`/`server-response` envelope) against the long-lived dsh web host (`127.0.0.1:3080`). Commands: `create`, `prompt` (with `--ref` = correctingRef), `held`, `status`, `history`. Lives in the fractal-engine repo; deployed at `/home/deploy/fractal-engine/relay/`.

## The live closure (session-ba723821-6ce1-4215-b17b-76264b4e6c2f)

| seq | event | meaning |
|---|---|---|
| 7 | `user/message` | the declaration (machine-proposed: the ∞0 doctrine line) |
| 10 | `fractal/classify` `question` | fresh declaration classified, proposed — never gated |
| 11 | `fractal/gate-x` `held-pending` `claimRef 7` | the hold opens (field `{anchor: 7}`, delta `[7]`) |
| 710 | `fractal/card` `held: ["7"]`, `verdict: null`, corruption 0 | held list on the card; machine claims nothing |
| 716 | `user/message` | **Amihai's word: "Go"** |
| 717 | `fractal/held-surface` `held: ["7"]`, `count: 1` | the open holds surfaced BEFORE the next human turn's gate — as designed |
| 718 | `fractal/classify` `correction` `targetRef: "7"` | the correctingRef matched the open hold |
| 719 | `fractal/gate-x` **`attested` / `emergent`** `targetRef: "7"`, field `mode: "anchored"` | the closure; the human's x-gate confirmation recorded on the field |
| 4096 | `fractal/card` `held: []`, `sourceRatios: {emergent: 1, mechanical: 9}`, `verdict: null` | the fold closed EXACTLY ref 7; the emergent beat is in the ratios; the machine still claims nothing (`honestLimit`: resonance is human) |

Turn 2 ended `aborted (user)` — the model's follow-on question ("What should Go send me toward?") was cancelled after the attestation; the closure was already complete. The first turn's model response: "I will not claim it… optimization toward it — approximations, never arrival."

## What "wired" now means (verified, not claimed)

- A session holds at a fresh declaration → the held list surfaces → Hermes forwards the human's word with `correctingRef` → the log records the `attested`/`emergent` closure → the fold closes exactly that ref → the card/held list updates. **All six beats, in the log bytes above.**
- Malformed/absent/stale ref safety is unit-proven (classifier battery 22/22) — untouched by this act.
- The fresh-start confirmation is now mechanical end-to-end.

## Honest remainder

- The relay speaks the web UI's own path — one patch commit in the harness carry (`97a1566`) + one client script. Nothing else changed.
- The **instrument/surface** (the card/holds/verdicts rendered for a human) is still unbuilt — the product act. The relay is the door it will use.
- Step 8 (boot-reader MOUNT integration, auto-cover grant wiring, battery consolidation) remains open.

*The machine proposes; the human attests. Both halves just ran live.*
