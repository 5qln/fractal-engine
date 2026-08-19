# BUILD ROUND 11 — VERIFICATION RECORD (Hermes, external verifier)

**Commission:** #11 — the surface: the formation view (client plugin `ui-formation`, v0).
**Builder:** dsh headless run r13 (single run, VPS). 21 reference sources + 6 patch specs + 5 test files in `build/formation/`.
**Verifier:** Hermes. All anchors verified verbatim against the checkout at `97a1566` BEFORE applying (6/6 HIT). Applied, executed, committed as **`62cf52e`** (lefthook full gate green). Live-verified in the real web UI.

## What the builder delivered

- `design-note.md` — the fold schema (pure `foldFormation`), the render tree (FormationView → trail of FormationTurnView → FormationMark + four corner panels + trace rows), the registration (the ui-trajectory way: `ctx.conversationViews.register` + `ctx.slots.inject('conversation.view', …)`), the locale keys (exactly five), 6 deviations with forcing reasons, the mark-law compliance argument (visual DNA quoted verbatim → SVG primitives one-for-one), the wiring plan (6 files), the v0 boundary.
- 6 patch specs (all additive, mirror-of-trajectory pattern): tsconfig.base (T1), tsconfig.client (R1), verify-package-readme-model-experience (M1), vitest.config coverage exemption (V1), web-app cordis.patch.yml (C1), web-app package.json (P1). **All 6 anchors hit verbatim** (M1 initially miscounted by grep escaping; the line is verbatim at scripts/verify-package-readme-model-experience.ts:87).
- 21 reference sources: the complete new package `packages/client/ui-formation` (src/index.ts host no-op, src/invariant.ts companion, src/client/* — contract, fold, definition, snapshot-builder, three components, locales, three css modules, css-modules.d.ts, package.json, tsconfig.json, tsdown.config.ts, README.md/.zh/.i18n.yaml).
- 5 test files (fold 8, mark 3, view 8, definitions 5, bundle 3).

## Hermes execution fixes (recorded; mechanical only)

1. **`FormationMarkProps.className` → `className?: string | undefined`** — `exactOptionalPropertyTypes` + `noUncheckedIndexedAccess` make css-module lookups `string | undefined`; the repo's own idiom (StateDot, DisclosureRow, CodeBlock, HeroGlow) is `string | undefined`.
2. **formation-view spec:** `as never` on the props helper → `as unknown as ComponentProps<typeof FormationView>` (spreading `never` fails TS2698); added the `ComponentProps` import.
3. **formation-fold spec:** unused `FormationSnapshot` import removed (TS6196).
4. **THE FLIP (one existing test):** `packages/client/ui-trajectory/tests/views.client.spec.tsx:92` — the fake `views.get` no longer typechecks once the `ConversationViewSnapshotMap` gains a second key (the generic intersection). Fixed with the file's own idiom: `as unknown as ConversationSnapshot['views']` + explicit `(target: string)` parameter. This is a test-typing adaptation, not a behavior change — recorded as the round's single FLIP (the builder's "expected NONE" was wrong).
5. **Bundle ordering:** `pnpm --filter … bundle` alone fails (`lib/types` entries are tsc output) — the full `pnpm run build` (tsc -b, then tsdown) is the honest gate. First full-build failures were the type fixes above; final build exit 0, zero `error TS` lines.
6. **i18n record:** `pnpm run verify-translation-pairing --write packages/client/ui-formation/README.md` recorded the git blob hashes (the lefthook translation-pairing gate refuses the TBD placeholders — run after staging).

## Executed results (post-patch, real harness)

| Gate | Result | Evidence |
|---|---|---|
| Full build (`pnpm run build`) | **PASS** | exit 0; 0 `error TS` lines in the log |
| Formation battery (vitest) | **PASS 27/27** | fold 8/8 (incl. the live-trace fixture → the exact two-turn formation) · mark-law 3/3 (5 rects, 2 diagonals, 1 circle, no text/dashes/defs) · view 8/8 · definitions 5/5 · bundle artifact 3/3 (manifest handoff + DI-require factory + real SlotRegistry mount) |
| Lefthook staged gate | **PASS** | lint · whitespace · third-party notices · vendor manifest guard · translation pairing |
| Live UI (dsh web, restarted on the new bundle) | **PASS** | session-ba723821 opened; the Formation tab renders: turn 1 cell (growth question + declaration · quality zeros + honestLimit · power held-pending/mechanical · value 0·5, held 7, verdict null), turn 2 cell (growth correction + "Go" · power attested/emergent, targetRef 7, anchored · value 1·9, held closed, verdict null), and 8 trace rows (gate-y/z/a/b ×2 — never dropped). Evidence: DOM dump (2 sections, 8 trace rows) + screenshots `surface/ui-formation-tall.png`. |

## The honest remainder (explicit)

- **v0 boundary holds** (design-note §8): the turnTail in-log entry, the attestation affordance (v0 is read-only), Minimal-mode collapsed presentation polish, the Creator boot trail (boot-refusal renders as a trace row only) — all named, none built.
- **The mark law is enforced by a test, not a reviewer** — test (d) fails on any added primitive.
- The relay remains the attestation channel: the surface renders; Hermes carries the word.

## Deviations & amendments

- Builder deviations D-formation 1–6 (design-note §5), reviewed by Hermes — all hold: `class` as `{value, targetRef}` · FormationCard's `kind`/`heldCount`/`proposal` (never-drop on card-minimal) · turnRef = turn number · uniform never-drop for known fractal events · card-minimal folds into `card` · `V0` renders under the canonical `V∅` label.
- Hermes execution fixes 1–6 above, recorded. The trajectory-test FLIP is the round's single existing-test adaptation.

## Build plan status

1. Boot gate — done (round 1) · 2. Five gate events — done (round 2) · 3. Centrifuge + card — done (round 3) · 4. Axis enforcement — done (round 4) · 5. Hold doctrine — done (round 5) · D7 ∞0′ inheritance — done · 6. Classifier — done (round 7) · 7. Modes — done (round 8) · **Relay wiring — done (live closure, session-ba723821)** · **Surface v0 (the formation view) — VERIFIED GREEN, committed `62cf52e`, live in the web UI** · Next: surface iteration (turnTail entry, attestation affordance, adaptive modes) or step 8 — Amihai's call.

*Verifier: Hermes. The machine proposes; the human attests.*
