#!/usr/bin/env python3
"""Apply commission #10 (step 7: the modes) to the checkout at d8debc8.

Exact-string operations only; every anchor asserted to occur exactly once.
Backup + sha256 handled by the shell preamble (backup-d8debc8). A12: after the
session-types hunks, run gen-persistence-catalog and check the three
known-event-types lines land (byte-equivalent of the builder's K1-K3).
New package + test files are byte-copied from build/modes reference sources.
"""
import shutil
import sys

H = "/home/deploy/deepseek-harness"
A = f"{H}/packages/core/agent-loop/src/agent.ts"
T = f"{H}/packages/core/session/src/types.ts"
X = f"{H}/packages/session/session-projection-centrifuge/src/index.ts"
I = f"{H}/packages/session/session-projection-centrifuge/src/invariant.ts"
B = f"{H}/tsconfig.base.json"
HS = f"{H}/tsconfig.host.json"
BB = f"{H}/packages/bundle/base/cordis.patch.yml"
SRC = "/home/deploy/fractal-engine/build/modes"
CEN_TESTS = f"{H}/packages/session/session-projection-centrifuge/tests"
BOOT = f"{H}/packages/session/session-creator-boot"

ok = 0


def apply(path, old, new, label):
    global ok
    with open(path, "r", encoding="utf-8") as f:
        src = f.read()
    count = src.count(old)
    if count != 1:
        print(f"ABORT {label}: expected 1 occurrence, found {count}")
        sys.exit(1)
    src = src.replace(old, new, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(src)
    ok += 1
    print(f"OK   {label}")


def copy(src, dst, label):
    shutil.copyfile(src, dst)
    global ok
    ok += 1
    print(f"OK   {label} (byte copy)")


# ============ agent.ts ============
apply(A,
      "import type { EpochHeader, RequestContext, Session, SessionId, TurnEndReason, UserMessage } from '@deepseek-ai/dsh-session'\n",
      "import type { EpochHeader, RequestContext, RunMode, Session, SessionEvent, SessionId, TurnEndReason, UserMessage } from '@deepseek-ai/dsh-session'\n",
      "A1 import RunMode+SessionEvent")

apply(A,
      "function requestProposal(header: EpochHeader): LlmCallConfig {\n"
      "  if (header.adapterDefaults === undefined) return header.config\n"
      "  const proposal = { ...header.config }\n"
      "  if (header.adapterDefaults.reasoningEffort === true) delete proposal.reasoningEffort\n"
      "  if (header.adapterDefaults.maxTokens === true) delete proposal.maxTokens\n"
      "  return proposal\n"
      "}\n",
      "function requestProposal(header: EpochHeader): LlmCallConfig {\n"
      "  if (header.adapterDefaults === undefined) return header.config\n"
      "  const proposal = { ...header.config }\n"
      "  if (header.adapterDefaults.reasoningEffort === true) delete proposal.reasoningEffort\n"
      "  if (header.adapterDefaults.maxTokens === true) delete proposal.maxTokens\n"
      "  return proposal\n"
      "}\n"
      "\n"
      "/**\n"
      " * The run mode (DESIGN.md §8): the LAST `fractal/run-mode` wins; absent or an\n"
      " * invalid value → 'standard' (fail-open, never an error path). A pure fold over\n"
      " * the log — the loop driver READS the declaration, never writes it.\n"
      " */\n"
      "export function resolveRunMode(events: readonly SessionEvent[]): RunMode {\n"
      "  const last = events.findLast(event => event.type === 'fractal/run-mode')\n"
      "  if (last === undefined) return 'standard'\n"
      "  const value: unknown = last.data.runMode\n"
      "  return value === 'standard' || value === 'code' || value === 'minimal' || value === 'creator'\n"
      "    ? value\n"
      "    : 'standard'\n"
      "}\n",
      "A2 resolveRunMode")

apply(A,
      "    this.turnGate.declaredDelta = []\n"
      "    phase.turn = turn\n",
      "    this.turnGate.declaredDelta = []\n"
      "    // RUN MODE (DESIGN.md §8): the run's declared mode, folded from the log. It\n"
      "    // is a READ — the loop driver never writes `fractal/run-mode` (the run's\n"
      "    // authoring surface does). It selects the card shape (Minimal) and\n"
      "    // suppresses the hold/correction (Code); it never branches the turn/gate\n"
      "    // control flow beyond those two sanctioned sites.\n"
      "    const runMode = resolveRunMode(this.session.events)\n"
      "    phase.turn = turn\n",
      "A3 runMode read")

apply(A,
      "            const correctionTarget = correctingRef !== undefined && correctingRef !== ''\n"
      "              && this.deriveOpenHeldRefs().includes(correctingRef)\n"
      "              ? correctingRef\n"
      "              : undefined\n",
      "            const correctionTarget = runMode !== 'code' && correctingRef !== undefined && correctingRef !== ''\n"
      "              && this.deriveOpenHeldRefs().includes(correctingRef)\n"
      "              ? correctingRef\n"
      "              : undefined\n",
      "A4a correctionTarget Code guard")

apply(A,
      "            let gateState: 'attested' | 'held-pending' | 'mechanical' = 'mechanical'\n"
      "            if (correctionTarget !== undefined) gateState = 'attested'\n"
      "            else if (anchored) gateState = 'held-pending'\n"
      "            const gateSource: 'emergent' | 'mechanical' = correctionTarget !== undefined ? 'emergent' : 'mechanical'\n",
      "            let gateState: 'attested' | 'held-pending' | 'mechanical' = 'mechanical'\n"
      "            if (runMode !== 'code' && correctionTarget !== undefined) gateState = 'attested'\n"
      "            else if (runMode !== 'code' && anchored) gateState = 'held-pending'\n"
      "            const gateSource: 'emergent' | 'mechanical' = runMode !== 'code' && correctionTarget !== undefined ? 'emergent' : 'mechanical'\n",
      "A4b gateState/gateSource Code guards")

apply(A,
      "          this.session.append('fractal/card', {\n"
      "            alphaThread,\n"
      "            inf0Trajectory,\n"
      "            sourceRatios: { emergent, mechanical },\n"
      "            corruption: { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 },\n"
      "            verdict: null,\n"
      "            held: this.deriveOpenHeldRefs(),\n"
      "            honestLimit: 'Exact-pattern verdict — resonance is human.',\n"
      "            state: 'mechanical',\n"
      "            source: 'mechanical',\n"
      "            turnRef: this.turnGate.turnRef,\n"
      "          })\n",
      "          if (runMode === 'minimal') {\n"
      "            this.session.append('fractal/card-minimal', {\n"
      "              verdict: null,\n"
      "              corruption: { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 },\n"
      "              heldCount: this.deriveOpenHeldRefs().length,\n"
      "              resonance: { emergent, mechanical },\n"
      "              proposal: true,\n"
      "              state: 'mechanical',\n"
      "              source: 'mechanical',\n"
      "              turnRef: this.turnGate.turnRef,\n"
      "            })\n"
      "          } else {\n"
      "            this.session.append('fractal/card', {\n"
      "              alphaThread,\n"
      "              inf0Trajectory,\n"
      "              sourceRatios: { emergent, mechanical },\n"
      "              corruption: { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 },\n"
      "              verdict: null,\n"
      "              held: this.deriveOpenHeldRefs(),\n"
      "              honestLimit: 'Exact-pattern verdict — resonance is human.',\n"
      "              state: 'mechanical',\n"
      "              source: 'mechanical',\n"
      "              turnRef: this.turnGate.turnRef,\n"
      "            })\n"
      "          }\n",
      "A5 minimal card branch")

# ============ session types.ts ============
apply(T,
      "export type FractalVerdict = 'STASIS' | 'MOVING' | 'recast'\n",
      "export type FractalVerdict = 'STASIS' | 'MOVING' | 'recast'\n"
      "\n"
      "/**\n"
      " * The four run modes (DESIGN.md §8). Distinct from {@link FractalField.mode}\n"
      " * (the FIELD's `inherited | anchored` confirmation): `runMode` is the run-level\n"
      " * presentation/attestation mode, declared once per run by a `fractal/run-mode`\n"
      " * event (last-wins; absent/invalid → 'standard').\n"
      " */\n"
      "export type RunMode = 'standard' | 'code' | 'minimal' | 'creator'\n",
      "S1 RunMode type")

apply(T,
      "  /** The honest limit, stated on the card itself (fixed constant). */\n"
      "  honestLimit: 'Exact-pattern verdict — resonance is human.'\n"
      "}\n",
      "  /** The honest limit, stated on the card itself (fixed constant). */\n"
      "  honestLimit: 'Exact-pattern verdict — resonance is human.'\n"
      "}\n"
      "\n"
      "/**\n"
      " * The Minimal-mode collapsed card (DESIGN.md §8 line 59): verdict + corruption +\n"
      " * held count + resonance, flagged as proposal. The full card's six elements are\n"
      " * ABSENT here by construction — the shape is a distinct event type, never a\n"
      " * widened {@link FractalCard}. Structure only: refs, counts, literals.\n"
      " */\n"
      "export interface FractalCardMinimal {\n"
      "  /** The exact verdict; null at mechanical emission (the loop driver computes no drift). */\n"
      "  verdict: FractalVerdict | null\n"
      "  /** The five corruption codes (all zero at mechanical emission, as on the full card). */\n"
      "  corruption: FractalCorruption\n"
      "  /** The held COUNT (a number), not the held list (structure-only). */\n"
      "  heldCount: number\n"
      "  /** Resonance = the source ratios (emergent:mechanical) — the only mechanical candidate. */\n"
      "  resonance: FractalSourceRatios\n"
      "  /** The proposal flag — the collapse is flagged as proposal (mechanical marking, not disposition). */\n"
      "  proposal: true\n"
      "}\n",
      "S2 FractalCardMinimal")

apply(T,
      "    /** The correction's target ref (String(claimRef)); present ONLY when class === 'correction'. */\n"
      "    targetRef?: string\n"
      "  }\n"
      "}\n",
      "    /** The correction's target ref (String(claimRef)); present ONLY when class === 'correction'. */\n"
      "    targetRef?: string\n"
      "  }\n"
      "  /**\n"
      "   * The run-mode declaration (DESIGN.md §8, build step 7): declared once per\n"
      "   * run by the run's authoring surface BEFORE the first turn, never by the loop\n"
      "   * driver, never derived from content. Log-only, no `SurfaceOp`, never model\n"
      "   * history (exactly like the gates and the card). The LAST event wins; absent\n"
      "   * or an invalid value → the reader fails open to 'standard' (never an error).\n"
      "   * Structure-only: one fixed literal.\n"
      "   */\n"
      "  'fractal/run-mode': { runMode: RunMode }\n"
      "  /**\n"
      "   * The Minimal-mode collapsed card (DESIGN.md §8 line 59, build step 7):\n"
      "   * emitted by the loop driver INSTEAD of `fractal/card` when `runMode ===\n"
      "   * 'minimal'`. The full six elements are absent; `proposal: true` flags the\n"
      "   * collapse as a proposal (mechanical marking, not disposition). Log-only, no\n"
      "   * `SurfaceOp`, never model history. `verdict` is `null` here (the loop driver\n"
      "   * computes no drift — the projection does).\n"
      "   */\n"
      "  'fractal/card-minimal': FractalCardMinimal & {\n"
      "    state: 'mechanical'\n"
      "    source: 'mechanical'\n"
      "    /** Seq of the enclosing `turn/start` — pins the card inside the bracket. */\n"
      "    turnRef: number\n"
      "  }\n"
      "  /**\n"
      "   * The Creator boot-refusal (DESIGN.md §8 line 60, build step 7): logged by\n"
      "   * the boot reader when an artifact is NOT a cell at next boot. Structure-only:\n"
      "   * a ref, a fixed literal, a count — never a verdict, never content.\n"
      "   */\n"
      "  'fractal/boot-refusal': {\n"
      "    state: 'mechanical'\n"
      "    source: 'mechanical'\n"
      "    /** The artifact's authoring session id (a durable ref). */\n"
      "    artifactRef: string\n"
      "    /** WHY: the run was never attested, or attested but a held gate remains. */\n"
      "    reason: 'unattested' | 'attested-but-held'\n"
      "    /** The held-pending count at refusal time. */\n"
      "    heldPendingCount: number\n"
      "  }\n"
      "}\n",
      "S3 three event-map members")

# ============ centrifuge index.ts ============
apply(X,
      "export const heldEntrySchema: ZodType<HeldEntry> = zod.object({\n"
      "  ref: zod.string(),\n"
      "  gate: zod.literal('x'),\n"
      "  class: zod.union([zod.literal('STASIS'), zod.literal('MOVING'), zod.literal('recast'), zod.null()]),\n"
      "  coverable: zod.boolean(),\n"
      "})\n",
      "export const heldEntrySchema: ZodType<HeldEntry> = zod.object({\n"
      "  ref: zod.string(),\n"
      "  gate: zod.literal('x'),\n"
      "  class: zod.union([zod.literal('STASIS'), zod.literal('MOVING'), zod.literal('recast'), zod.null()]),\n"
      "  coverable: zod.boolean(),\n"
      "})\n"
      "\n"
      "/**\n"
      " * The open held refs a standing policy may auto-cover (STASIS/null only —\n"
      " * never MOVING/recast/dominated; DESIGN.md §6 line 41). A pure READ over the\n"
      " * fold ledger: it returns refs and NEVER mutates the ledger, never appends an\n"
      " * event, and never emits `state: 'attested'` — coverage is an\n"
      " * operation-permission, never an attestation (coverage ≠ attestation). The\n"
      " * dominated rule (`applyFold`, `verdict === 'MOVING'`) already flips every open\n"
      " * entry to `coverable: false`, so a drift that ran through a held STASIS/null\n"
      " * gate is excluded here (\"never the gap a drift ran through\"). MOVING dominates.\n"
      " */\n"
      "export function coverableRefs(held: readonly HeldEntry[]): string[] {\n"
      "  return held.filter(entry => entry.coverable).map(entry => entry.ref)\n"
      "}\n",
      "C1 coverableRefs")

# ============ centrifuge invariant.ts ============
apply(I,
      "  if (classify.class === 'correction') {\n"
      "    if (typeof classify.targetRef !== 'string' || classify.targetRef === '') {\n"
      "      fail('fractal/classify targetRef must be a non-empty string when class is correction')\n"
      "    }\n"
      "  }\n"
      "}\n",
      "  if (classify.class === 'correction') {\n"
      "    if (typeof classify.targetRef !== 'string' || classify.targetRef === '') {\n"
      "      fail('fractal/classify targetRef must be a non-empty string when class is correction')\n"
      "    }\n"
      "  }\n"
      "}\n"
      "\n"
      "const RUN_MODE_KEYS = ['runMode']\n"
      "const RUN_MODE_DOMAIN: readonly unknown[] = ['standard', 'code', 'minimal', 'creator']\n"
      "\n"
      "/** Validate one run-mode declaration: exact key set, literal domain. */\n"
      "function validateRunMode(value: unknown, fail: InvariantFailure): void {\n"
      "  if (typeof value !== 'object' || value === null) {\n"
      "    fail('fractal/run-mode payload must be an object')\n"
      "    return\n"
      "  }\n"
      "  const mode = value as Record<string, unknown>\n"
      "  const keys = Object.keys(mode).sort()\n"
      "  for (const key of keys) {\n"
      "    if (!RUN_MODE_KEYS.includes(key)) fail(`fractal/run-mode carries unexpected key ${JSON.stringify(key)}`)\n"
      "  }\n"
      "  for (const key of RUN_MODE_KEYS) {\n"
      "    if (!Object.hasOwn(mode, key)) fail(`fractal/run-mode is missing key ${JSON.stringify(key)}`)\n"
      "  }\n"
      "  if (!RUN_MODE_DOMAIN.includes(mode.runMode)) {\n"
      "    fail(`fractal/run-mode runMode must be standard|code|minimal|creator, got ${JSON.stringify(mode.runMode)}`)\n"
      "  }\n"
      "}\n"
      "\n"
      "const MINIMAL_KEYS = ['corruption', 'heldCount', 'proposal', 'resonance', 'source', 'state', 'turnRef', 'verdict']\n"
      "\n"
      "/** Validate one collapsed card: exact key set (the full six elements ABSENT), literal flag, domains. */\n"
      "function validateCardMinimal(value: unknown, fail: InvariantFailure): void {\n"
      "  if (typeof value !== 'object' || value === null) {\n"
      "    fail('fractal/card-minimal payload must be an object')\n"
      "    return\n"
      "  }\n"
      "  const card = value as Record<string, unknown>\n"
      "  const keys = Object.keys(card).sort()\n"
      "  for (const key of keys) {\n"
      "    if (!MINIMAL_KEYS.includes(key)) fail(`fractal/card-minimal carries unexpected key ${JSON.stringify(key)}`)\n"
      "  }\n"
      "  for (const key of MINIMAL_KEYS) {\n"
      "    if (!Object.hasOwn(card, key)) fail(`fractal/card-minimal is missing key ${JSON.stringify(key)}`)\n"
      "  }\n"
      "  if (card.state !== 'mechanical' || card.source !== 'mechanical') {\n"
      "    fail('fractal/card-minimal envelope must be state/source mechanical')\n"
      "  }\n"
      "  if (!isNonNegativeInt(card.turnRef)) fail('fractal/card-minimal turnRef must be a non-negative int')\n"
      "  if (!VERDICT_DOMAIN.includes(card.verdict)) {\n"
      "    fail(`fractal/card-minimal verdict must be null or an exact verdict, got ${JSON.stringify(card.verdict)}`)\n"
      "  }\n"
      "  if (!isNonNegativeInt(card.heldCount)) fail('fractal/card-minimal heldCount must be a non-negative int')\n"
      "  if (card.proposal !== true) fail('fractal/card-minimal proposal must be the literal true')\n"
      "  const corruption = card.corruption as Record<string, unknown> | undefined | null\n"
      "  if (typeof corruption !== 'object' || corruption === null) {\n"
      "    fail('fractal/card-minimal corruption must be an object')\n"
      "  } else {\n"
      "    for (const code of CORRUPTION_CODES) {\n"
      "      if (!isNonNegativeInt(corruption[code])) {\n"
      "        fail(`fractal/card-minimal corruption ${code} must be a non-negative int`)\n"
      "      }\n"
      "    }\n"
      "  }\n"
      "  const resonance = card.resonance as Record<string, unknown> | undefined | null\n"
      "  if (typeof resonance !== 'object' || resonance === null\n"
      "    || !isNonNegativeInt(resonance.emergent) || !isNonNegativeInt(resonance.mechanical)) {\n"
      "    fail('fractal/card-minimal resonance must be { emergent, mechanical } of non-negative ints')\n"
      "  }\n"
      "}\n",
      "I1 validateRunMode + validateCardMinimal")

apply(I,
      "  if (event.type === 'fractal/classify') validateClassify(event.data, fail)\n",
      "  if (event.type === 'fractal/classify') validateClassify(event.data, fail)\n"
      "  if (event.type === 'fractal/run-mode') validateRunMode(event.data, fail)\n"
      "  if (event.type === 'fractal/card-minimal') validateCardMinimal(event.data, fail)\n",
      "I2 dispatch")

# ============ build graph ============
apply(B,
      "      \"@deepseek-ai/dsh-session-axis-enforcement\": [\"./packages/session/session-axis-enforcement/src/index.ts\"],\n",
      "      \"@deepseek-ai/dsh-session-axis-enforcement\": [\"./packages/session/session-axis-enforcement/src/index.ts\"],\n"
      "      \"@deepseek-ai/dsh-session-creator-boot\": [\"./packages/session/session-creator-boot/src/index.ts\"],\n",
      "B1 tsconfig.base paths")

apply(HS,
      "    { \"path\": \"./packages/session/session-axis-enforcement\" },\n",
      "    { \"path\": \"./packages/session/session-axis-enforcement\" },\n"
      "    { \"path\": \"./packages/session/session-creator-boot\" },\n",
      "H1 tsconfig.host ref")

apply(BB,
      "    - id: session-axis-enforcement\n"
      "      name: '@deepseek-ai/dsh-session-axis-enforcement'\n",
      "    - id: session-axis-enforcement\n"
      "      name: '@deepseek-ai/dsh-session-axis-enforcement'\n"
      "    # The Creator boot reader (fractal-engine DESIGN.md §8 line 60, build step\n"
      "    # 7): the pure attested-and-no-held-pending predicate over an authoring\n"
      "    # run's card. A reader, never a decider — it never reads the verdict\n"
      "    # (step 4's enforcement listener stays the single MOVING action reader).\n"
      "    # Its full discovery + persistence-read + mount integration is the step-8\n"
      "    # boundary; step 7 ships the predicate and the refusal validator.\n"
      "    - id: session-creator-boot\n"
      "      name: '@deepseek-ai/dsh-session-creator-boot'\n",
      "BB1 base bundle mount")

# ============ new package files (byte copies from reference sources) ============
import os
os.makedirs(f"{BOOT}/src", exist_ok=True)
os.makedirs(f"{BOOT}/tests", exist_ok=True)

copy(f"{SRC}/creator-boot-index.ts", f"{BOOT}/src/index.ts", "E3 src/index.ts")
copy(f"{SRC}/creator-boot-invariant.ts", f"{BOOT}/src/invariant.ts", "E4 src/invariant.ts")
copy(f"{SRC}/creator-boot.spec.ts", f"{BOOT}/tests/creator-boot.spec.ts", "E5 tests/creator-boot.spec.ts")

with open(f"{BOOT}/package.json", "w", encoding="utf-8") as f:
    f.write("""{
  "name": "@deepseek-ai/dsh-session-creator-boot",
  "description": "The fractal-engine Creator boot reader (DESIGN.md §8 line 60): reads an authoring run's card and reports cell-ness by the attested-and-no-held-pending predicate, never reading the verdict",
  "version": "0.1.0-rc.5",
  "publishConfig": {
    "access": "public"
  },
  "repository": {
    "type": "git",
    "url": "git+https://github.com/deepseek-ai/deepseek-harness.git",
    "directory": "packages/session/session-creator-boot"
  },
  "type": "module",
  "main": "lib/index.js",
  "types": "lib/types/index.d.ts",
  "exports": {
    ".": {
      "types": "./lib/types/index.d.ts",
      "default": "./lib/index.js"
    },
    "./invariant": {
      "types": "./lib/types/invariant.d.ts",
      "default": "./lib/invariant.js"
    },
    "./package.json": "./package.json"
  },
  "files": [
    "lib/index.js",
    "lib/invariant.js",
    "lib/types/**/*.js",
    "lib/types/**/*.d.ts"
  ],
  "license": "MIT",
  "peerDependencies": {
    "@deepseek-ai/dsh-invariants": "workspace:^",
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^"
  },
  "devDependencies": {
    "@deepseek-ai/dsh-invariants": "workspace:^",
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^"
  }
}
""")
ok += 1
print("OK   E1 package.json")

with open(f"{BOOT}/tsconfig.json", "w", encoding="utf-8") as f:
    f.write("""{
  "extends": "../../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "lib/types"
  },
  "include": [
    "src"
  ],
  "references": [
    {
      "path": "../../../vendor/cordis"
    },
    {
      "path": "../../core/session"
    },
    {
      "path": "../../runtime-diagnostics/invariants"
    }
  ]
}
""")
ok += 1
print("OK   E2 tsconfig.json")

# ============ test placement ============
copy(f"{SRC}/modes-loop.spec.ts", f"{CEN_TESTS}/modes-loop.spec.ts", "T1 modes-loop.spec.ts")
copy(f"{SRC}/modes-invariant.spec.ts", f"{CEN_TESTS}/modes-invariant.spec.ts", "T2 modes-invariant.spec.ts")
copy(f"{SRC}/coverage.spec.ts", f"{CEN_TESTS}/coverage.spec.ts", "T3 coverage.spec.ts")

print(f"\nAPPLIED {ok} operations")
