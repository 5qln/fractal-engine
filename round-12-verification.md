# BUILD ROUND 12 — VERIFICATION RECORD (Hermes, external verifier)

**Commission:** #12 — surface v1: the attestation door (the human's word, from inside dsh).
**Builder:** dsh headless run r14 (single run, VPS). 10 patch specs + 8 reference sources + 5 test files in `build/formation-v1/`.
**Verifier:** Hermes. All anchors verified verbatim against the checkout at `62cf52e` BEFORE applying (10/10 HIT, incl. the runtime contract/impl signatures and every formation v0 file anchor). Applied, executed, committed as **`db2efd2`** (lefthook full gate green). Live-verified: the full loop ran INSIDE the web UI — hold → door → human's word → closure.

## What the builder delivered

- `design-note.md` — the threading plan (T1–T4: SessionFace.prompt trailing optional `correctingRef`, conditional spread, subagent branch untouched), the `openHoldsOf` pure mirror of `deriveOpenHeldRefs` (agent.ts:279–311), the door design (injected `attest` via the trajectory `inject` template, the visibility predicate verbatim, the send lifecycle), the never-attest static (N1–N4), 6 deviations with forcing reasons, the v0→v1 boundary.
- 10 patch specs (2 runtime + 7 formation + 1 tests-update) — all anchors verbatim at 62cf52e.
- 8 full-file reference sources (post-patch forms) — diffed against the live checkout: ONLY the described changes (openHolds in contract+fold, the inject, the door props/threading, 2 locale keys, the door component).
- 5 test files (fold-open-holds, door spec, runtime threading spec, check-static.sh, README).

## Hermes execution fixes (recorded; mechanical only)

1. **v0 fold/definitions specs' snapshot pins** — the `openHolds: []` extension hunks (the builder's formation-tests patch spec) applied to both `toEqual`s (fold:136, definitions:135) — extensions, not flips.
2. **`deferred<void>()` → `deferred<unknown>()`** (door spec:145) — the staged-lint `no-invalid-void-type` rule (`void` only as return/generic-argument). Lefthook caught it; one-token fix.
3. Commit-message quoting via `-F` message file (the parens in the subject broke inline quoting).

## Executed results (post-patch, real harness)

| Gate | Result | Evidence |
|---|---|---|
| Never-attest static (check-static.sh) | **PASS** | N1–N4 all green: no `state: 'attested'`/`source: 'emergent'` emission literal in the client; no approval/channel reference; exactly ONE `prompt(` = the door's ref-carrying attest; no auto-send path (no useEffect/onKey*/onSubmit/form) |
| Full build (`pnpm run build`) | **PASS** | exit 0; 0 `error TS` lines |
| Formation + runtime batteries | **PASS 389/389** | 31 files — formation v0 27 + door/fold-open-holds specs + runtime incl. the new prompt-correcting-ref threading spec |
| Lefthook staged gate | **PASS** | lint · whitespace · vendor manifest guard · translation pairing |
| Live in-UI loop (session-ebd8322d) | **PASS** | door rendered on the held cell (ref `7` + input + Attest); typed a test word, clicked send; door disappeared; the view updated: turn 2 = correction/attested·emergent/7/anchored, ratios 1·9, verdict null. DOM-dumped. Screenshots: `surface/ui-door.png` (closed), `surface/ui-door-open.png` (open, session-14ee3b6b — a STANDING open hold, left for the human). |

## The honest remainder (explicit)

- **session-14ee3b6b is deliberately left OPEN-HELD** — a real hold with a real door, waiting in dsh for its first human attestation.
- **v1 boundary holds** (design-note §7): turnTail in-log entry, subagent-correctingRef, steer-mode attestation, Minimal-mode polish, Creator boot trail — all out, named.
- The door is a client-side seam; the closure machinery remains server-side (agent-loop), untouched this round.

## Deviations & amendments

- Builder deviations D-v1 1–6, reviewed by Hermes — all hold: optional `openHolds`/`attest` props on FormationTurnView (keeps the v0 view spec green) · `String(targetRef)` identity on the guarded branch · `isRecord`-guarded claimIsHuman · the door as its own component (modularity) · FormationViewInjected in FormationView.tsx (trajectory precedent) · data-testid/data-* hooks.
- Hermes execution fixes 1–3 above, recorded. **No FLIPs** — the two snapshot-pin extensions were the builder's own anticipated hunks, applied.

## Build plan status

1–7 + D7 done (rounds 1–8) · **Relay wiring — done** · **Surface v0 — done (round 11)** · **Surface v1: the attestation door — VERIFIED GREEN, committed `db2efd2`, live-loop-proven in the UI** · Next: step 8 (boot-reader MOUNT, auto-cover grant, battery consolidation) or surface iteration (turnTail) — Amihai's call.

*Verifier: Hermes. The machine proposes; the human attests — and now the human attests from inside the instrument.*
