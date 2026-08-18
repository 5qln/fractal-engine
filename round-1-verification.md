# BUILD ROUND 1 — VERIFICATION RECORD (Hermes, external verifier)

**Commission:** the skeleton — plugin bundle scaffold, gate-events spec, first two tests.
**Builder:** dsh headless, run-r1 (VPS, portal-visible session `session-2159ffa7`).
**Verifier:** Hermes, executed 2026-08-18 ~15:00–15:20Z against the real checkout `/home/deploy/deepseek-harness`.

## What dsh delivered (all in build/, DESIGN.md + kernel.txt untouched)

- `build/plugin/package.json` — `dsh.bundle.patch` shape **verified** against `docs/user/develop/basic/publish.md:42` (exact match).
- `build/plugin/cordis.patch.yml` — insert id `fractal-engine`, absolute path.
- `build/plugin/index.js` — function-form plugin, boot gate, pure `verifyKernel`.
- `build/plugin/kernel.txt` — byte-identical copy of the sealed kernel.
- `build/plugin/gate-events-spec.md` — x,y,z,a,b exact names + payloads, 2 OPEN POINTs, 2 negotiation points, all cited.
- `build/test/` — test-seal-gate.mjs (key-free), test-seal-gate.sh (real boot), test-turn-bracket.sh + check-turn-bracket.mjs.

## Executed results

| Test | Result | Evidence |
|---|---|---|
| seal gate, key-free | **PASS** all checks | 217B/9NL/sha256; tamper throws naming measured bytes/newlines/hash; restore logs gate open |
| seal gate, real boot (restore leg) | **PASS** | `[fractal-engine] boot gate open: kernel.txt sealed (217 bytes, 9 newlines, sha256 feaa46b4…859b)`, run exit 0 |
| seal gate, real boot (tamper leg) | **PASS** | `BOOT GATE REFUSED … measured bytes=219 …`, exit 1, plugin tree load failed, no model call |
| turn bracket (real session log) | **FAIL — expected, honest** | 0/5 gates; checker located `turn/start` line 5, `turn/end` line 23 in the durable log |

## First-contact failure (correction round item for dsh)

- Its test scripts invoke `pnpm dsh --profile headless "<task>" --patch <file>` → `error: unknown option '--patch'`.
- Real CLI: launcher flags BEFORE the app args → `pnpm dsh --patch <file> --profile headless "<task>"` works (exit 0, plugin loads).

## Source-level claims verified in the checkout (dsh's open points)

1. `dsh.bundle` inner key — **confirmed** publish.md:42 `{"bundle": {"patch": "./cordis.patch.yml"}}`.
2. CLI arg shape — **resolved**: launcher flags first (see above).
3. `.js` ESM bundle load — **confirmed** (loads via tsx loader, no build step).
4. Tests executed — see table.
5. SessionEvent JSONL — **confirmed**: field is `type`, log is zstd (`session.jsonl.zstd`); one-turn vocabulary captured: `turn/start, step/start, user/message, assistant/chunk, assistant/message, step/end, turn/end`.
6. Spec OPEN POINTs — **confirmed against source**: `session.append('turn/start', {turn})` at `packages/core/agent-loop/src/agent.ts:255`; `SessionEventMap` lives in `packages/core/session/src/known-event-types.ts` (+ types.ts, index.ts); no public `ctx.sessions.append`. → **The five gates require a harness patch (negotiation point), not a bundle.**

## Status

- Seal gate: build component 1 DONE (boot gate verified fail-closed at tree level).
- Gate events: SPECIFIED, not implementable from a bundle — harness cooperation required (the design's anticipated negotiation).
- Next: (a) correction round — fix test script flag order + add zstd handling + assert tree-level refusal; (b) THE NEGOTIATION — extend `SessionEventMap` + emit in agent-loop: an Amihai-gated patch of the harness checkout itself.

*Verifier: Hermes. Attestation: pending — Amihai.*
