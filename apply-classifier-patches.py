#!/usr/bin/env python3
"""Apply commission #9 (step 6: the classifier) to the checkout at e86602a.

Exact-string operations only; every replacement asserted to happen exactly once.
Backup + sha256 is handled by the shell preamble (backup-e86602a). A12: after
the session-types hunks, run gen-persistence-catalog and diff against the
builder's byte-equivalent known-event-types expectation.
"""
import sys

A = "/home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts"
X = "/home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/index.ts"
I = "/home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/invariant.ts"
T = "/home/deploy/deepseek-harness/packages/core/session/src/types.ts"
M = "/home/deploy/deepseek-harness/packages/llm/llm/src/message.ts"
IS = "/home/deploy/deepseek-harness/packages/session/session-axis-enforcement/tests/inheritance.spec.ts"
HS = "/home/deploy/fractal-engine/build/hold/test/check-static.sh"

CLASSIFIER_SRC = "/home/deploy/fractal-engine/build/classifier"
CEN_TESTS = "/home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/tests"

ops = []


def rep(path, old, new, label):
    ops.append((path, old, new, label))


def apply(path, old, new, label):
    with open(path, "r", encoding="utf-8") as f:
        src = f.read()
    count = src.count(old)
    if count != 1:
        print(f"ABORT {label}: expected 1 occurrence, found {count}")
        sys.exit(1)
    src = src.replace(old, new, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(src)
    print(f"OK   {label}")


# ============ A1: classifier + mode marking (additive) ============
rep(A,
    "            this.turnGate.declaredDelta = [this.turnGate.claimRef]\n"
    "            this.turnGate.emitted.add('x')\n",
    "            this.turnGate.declaredDelta = [this.turnGate.claimRef]\n"
    "            // CLASSIFIER (DESIGN.md §6 line 42): propose the class, never gate.\n"
    "            // Signals: the claim's source, the open holds, and the\n"
    "            // anchored/inherited declaration (the SAME predicate as the D7\n"
    "            // inheritance selection). Only human claims are classified.\n"
    "            const anchored = parentHandoff === undefined\n"
    "            const claim = decision.messages[0]\n"
    "            let correctingRef: string | undefined\n"
    "            if (claim?.source.kind === 'user') correctingRef = claim.source.correctingRef\n"
    "            const correctionTarget = correctingRef !== undefined && correctingRef !== ''\n"
    "              && this.deriveOpenHeldRefs().includes(correctingRef)\n"
    "              ? correctingRef\n"
    "              : undefined\n"
    "            // MODE MARKING (D7 boundary item 1; DESIGN.md §7): the human's word\n"
    "            // confirms the held declaration — record its mode on the field. The\n"
    "            // confirmed declaration is a fresh (anchored) declaration (rule 5),\n"
    "            // so the mode is 'anchored'. The marked field rides the re-hand and\n"
    "            // the next descent byte-exact (inheritance, never accumulation).\n"
    "            if (correctionTarget !== undefined) {\n"
    "              this.turnGate.declaredField = { ...this.turnGate.declaredField, mode: 'anchored' }\n"
    "            }\n"
    "            // The gate-x state/source: the correction closure (attested,\n"
    "            // emergent) vs the hold refinement (anchored → held-pending,\n"
    "            // inherited → mechanical).\n"
    "            let gateState: 'attested' | 'held-pending' | 'mechanical' = 'mechanical'\n"
    "            if (correctionTarget !== undefined) gateState = 'attested'\n"
    "            else if (anchored) gateState = 'held-pending'\n"
    "            const gateSource: 'emergent' | 'mechanical' = correctionTarget !== undefined ? 'emergent' : 'mechanical'\n"
    "            if (claim?.source.kind === 'user') {\n"
    "              let classification: 'question' | 'correction' | 'continuation' = 'continuation'\n"
    "              if (correctionTarget !== undefined) classification = 'correction'\n"
    "              else if (anchored) classification = 'question'\n"
    "              this.session.append('fractal/classify', {\n"
    "                state: 'mechanical',\n"
    "                source: 'mechanical',\n"
    "                turnRef: this.turnGate.turnRef,\n"
    "                claimRef: this.turnGate.claimRef,\n"
    "                class: classification,\n"
    "                ...(correctionTarget !== undefined ? { targetRef: correctionTarget } : {}),\n"
    "              })\n"
    "            }\n"
    "            this.turnGate.emitted.add('x')\n",
    "A1 classifier + mode marking")

# ============ A2: gate-x emission ============
rep(A,
    "            this.session.append('fractal/gate-x', {\n"
    "              gate: 'x',\n"
    "              state: this.freshStart ? 'held-pending' : 'mechanical',\n"
    "              source: 'mechanical',\n"
    "              turnRef: this.turnGate.turnRef,\n"
    "              claimRef: this.turnGate.claimRef,\n"
    "              field: this.turnGate.declaredField,\n"
    "              delta: this.turnGate.declaredDelta,\n"
    "            })\n",
    "            this.session.append('fractal/gate-x', {\n"
    "              gate: 'x',\n"
    "              state: gateState,\n"
    "              source: gateSource,\n"
    "              turnRef: this.turnGate.turnRef,\n"
    "              claimRef: this.turnGate.claimRef,\n"
    "              field: this.turnGate.declaredField,\n"
    "              delta: this.turnGate.declaredDelta,\n"
    "              ...(correctionTarget !== undefined ? { targetRef: correctionTarget } : {}),\n"
    "            })\n",
    "A2 gate-x emission")

# ============ A3: remove the dead freshStart field ============
rep(A,
    "  } = { turnRef: -1, claimRef: -1, emitted: new Set(), declaredField: { anchor: -1 }, declaredDelta: [] }\n"
    "  /** Fresh start (no `session/end-seed` in the log) → the machine declares-and-holds at gate-x. */\n"
    "  private readonly freshStart: boolean\n",
    "  } = { turnRef: -1, claimRef: -1, emitted: new Set(), declaredField: { anchor: -1 }, declaredDelta: [] }\n",
    "A3a freshStart field removal")
rep(A,
    "    // A fresh session has no `session/end-seed`: the seed boundary is appended\n"
    "    // only when a seed is supplied (session/src/index.ts:545-546). A fork child's\n"
    "    // log is the parent's events plus one end-seed, so it is a SEEDED continuation\n"
    "    // (no fresh-start hold there — inheritance verification is step 4's enforcement).\n"
    "    this.freshStart = !session.events.some(event => event.type === 'session/end-seed')\n",
    "    // A fresh session has no `session/end-seed`: the seed boundary is appended\n"
    "    // only when a seed is supplied (session/src/index.ts:545-546). A fork child's\n"
    "    // log is the parent's events plus one end-seed, so it is a SEEDED continuation\n"
    "    // (no fresh-start hold there — the gate-x hold keys on the anchored\n"
    "    // declaration, `parentHandoff === undefined`).\n",
    "A3b freshStart assignment removal")

# ============ A4: deriveOpenHeldRefs per-ref close ============
rep(A,
    "          } else if (event.data.state === 'attested' && claimIsHuman) {\n"
    "            for (const ref of refs) closed.add(ref)\n"
    "          }\n",
    "          } else if (event.data.state === 'attested' && claimIsHuman) {\n"
    "            if (event.data.targetRef === undefined) {\n"
    "              for (const ref of refs) closed.add(ref)\n"
    "            } else {\n"
    "              closed.add(event.data.targetRef)\n"
    "            }\n"
    "          }\n",
    "A4 deriveOpenHeldRefs per-ref close")

# ============ C1: fold per-ref close rule ============
rep(X,
    "      // Close rule (the ONLY close path): an attested gate-x in a human-claim\n"
    "      // turn closes the open x-holds. The machine never emits 'attested'.\n"
    "      // Step 5 holds only gate-x, so a close removes every open hold; the\n"
    "      // per-gate filter widens when other gates hold.\n"
    "      if (isAttested && claimIsHuman) {\n"
    "        nextState = { ...nextState, held: [] }\n"
    "      }\n",
    "      // Close rule (the ONLY close path): an attested gate-x in a human-claim\n"
    "      // turn closes the open x-holds. The machine never emits 'attested'.\n"
    "      // Per-ref (step 6): a correction targets ONE open HeldEntry.ref and closes\n"
    "      // EXACTLY that entry; a target-less attested gate (the step-5 shape, or a\n"
    "      // machine-attested corrupt log) keeps the step-5 gate-matching close.\n"
    "      if (isAttested && claimIsHuman) {\n"
    "        nextState = {\n"
    "          ...nextState,\n"
    "          held: event.data.targetRef === undefined\n"
    "            ? []\n"
    "            : nextState.held.filter(entry => entry.ref !== event.data.targetRef),\n"
    "        }\n"
    "      }\n",
    "C1 per-ref close rule")

# ============ I1/I2: invariant companion ============
rep(I,
    "/** Validate the package-owned event fields and ignore unrelated events. */\n"
    "function validateEvent(event: SessionEvent, fail: InvariantFailure): void {\n",
    "const CLASSIFY_KEYS = ['claimRef', 'class', 'source', 'state', 'turnRef']\n"
    "const CLASSIFY_DOMAIN: readonly unknown[] = ['question', 'correction', 'continuation']\n"
    "\n"
    "/** Validate one classify payload: envelope, exact key set, structure-only. */\n"
    "function validateClassify(value: unknown, fail: InvariantFailure): void {\n"
    "  if (typeof value !== 'object' || value === null) {\n"
    "    fail('fractal/classify payload must be an object')\n"
    "    return\n"
    "  }\n"
    "  const classify = value as Record<string, unknown>\n"
    "  const keys = Object.keys(classify).sort()\n"
    "  const expected = classify.class === 'correction' ? [...CLASSIFY_KEYS, 'targetRef'] : CLASSIFY_KEYS\n"
    "  for (const key of keys) {\n"
    "    if (!expected.includes(key)) fail(`fractal/classify carries unexpected key ${JSON.stringify(key)}`)\n"
    "  }\n"
    "  for (const key of expected) {\n"
    "    if (!Object.hasOwn(classify, key)) fail(`fractal/classify is missing key ${JSON.stringify(key)}`)\n"
    "  }\n"
    "  if (classify.state !== 'mechanical' || classify.source !== 'mechanical') {\n"
    "    fail('fractal/classify envelope must be state/source mechanical')\n"
    "  }\n"
    "  if (!isNonNegativeInt(classify.turnRef)) fail('fractal/classify turnRef must be a non-negative int')\n"
    "  if (!isNonNegativeInt(classify.claimRef)) fail('fractal/classify claimRef must be a non-negative int')\n"
    "  if (!CLASSIFY_DOMAIN.includes(classify.class)) {\n"
    "    fail(`fractal/classify class must be question|correction|continuation, got ${JSON.stringify(classify.class)}`)\n"
    "  }\n"
    "  if (classify.class === 'correction') {\n"
    "    if (typeof classify.targetRef !== 'string' || classify.targetRef === '') {\n"
    "      fail('fractal/classify targetRef must be a non-empty string when class is correction')\n"
    "    }\n"
    "  }\n"
    "}\n"
    "\n"
    "/** Validate the package-owned event fields and ignore unrelated events. */\n"
    "function validateEvent(event: SessionEvent, fail: InvariantFailure): void {\n",
    "I1 validateClassify added")
rep(I,
    "  if (event.type === 'fractal/held-surface') validateHeldSurface(event.data, fail)\n",
    "  if (event.type === 'fractal/held-surface') validateHeldSurface(event.data, fail)\n"
    "  if (event.type === 'fractal/classify') validateClassify(event.data, fail)\n",
    "I2 classify dispatch")

# ============ S1/S2: session types ============
rep(T,
    "  'fractal/gate-x': FractalGateBase<'x'> & {\n"
    "    field: { mode?: 'inherited' | 'anchored'; anchor: number }\n"
    "    delta: number[]\n"
    "  }\n",
    "  'fractal/gate-x': FractalGateBase<'x'> & {\n"
    "    field: { mode?: 'inherited' | 'anchored'; anchor: number }\n"
    "    delta: number[]\n"
    "    /**\n"
    "     * The held ref the human's word attests (String(claimRef) of the held\n"
    "     * gate-x). Present ONLY on the correction closure (`state: 'attested'`,\n"
    "     * `source: 'emergent'`) — the per-ref close target. Absent at mechanical\n"
    "     * and held-pending emission.\n"
    "     */\n"
    "    targetRef?: string\n"
    "  }\n",
    "S1 gate-x targetRef")
rep(T,
    "    /** Number of open holds — always `held.length`. */\n"
    "    count: number\n"
    "  }\n"
    "}\n",
    "    /** Number of open holds — always `held.length`. */\n"
    "    count: number\n"
    "  }\n"
    "  /**\n"
    "   * The classifier proposal (DESIGN.md §6 line 42 \"proposed by a classifier,\n"
    "   * never gating\", build step 6). Emitted by the loop driver at the\n"
    "   * claim-admission site, inside the turn bracket, before the new\n"
    "   * `fractal/gate-x`, for every HUMAN claim (the turn's first `user/message`\n"
    "   * with `source.kind === 'user'`). A PROPOSAL only: it never branches the\n"
    "   * loop driver's control flow, never blocks, redirects, or reorders the\n"
    "   * turn. Log-only, no `SurfaceOp`, never model history (exactly like the\n"
    "   * gates and the card). Structure-only: `turnRef`/`claimRef` are seqs,\n"
    "   * `class` is a fixed literal, `targetRef` is a ref (String(claimRef)) —\n"
    "   * never reconstructable content.\n"
    "   */\n"
    "  'fractal/classify': {\n"
    "    state: 'mechanical'\n"
    "    source: 'mechanical'\n"
    "    /** Seq of the enclosing `turn/start` — pins the proposal inside the turn bracket. */\n"
    "    turnRef: number\n"
    "    /** Seq of the turn's claim (the first `user/message` of the turn). */\n"
    "    claimRef: number\n"
    "    /** The proposed class — a proposal, never a gate. */\n"
    "    class: 'question' | 'correction' | 'continuation'\n"
    "    /** The correction's target ref (String(claimRef)); present ONLY when class === 'correction'. */\n"
    "    targetRef?: string\n"
    "  }\n"
    "}\n",
    "S2 fractal/classify member")

# ============ M1: correction wire ============
rep(M,
    "  user: { kind: 'user' }\n",
    "  user: { kind: 'user'; correctingRef?: string }\n",
    "M1 user source correctingRef")

# ============ FLIP2 ============
rep(IS,
    "    // The step-5 fresh-start hold still fires per turn (session-level freshStart).\n"
    "    expect(gateX2.data.state).toBe('held-pending')\n",
    "    // Hold-vs-inherited refinement (step 6): turn 2 inherits, so it does NOT hold.\n"
    "    expect(gateX2.data.state).toBe('mechanical')\n",
    "FLIP2 inheritance test (e)")

# ============ A19: hold static re-scope ============
rep(HS,
    "# 2. No machine event closes a hold: the loop driver emits only 'mechanical' and\n"
    "#    'held-pending' — it NEVER emits `state: 'attested'`.\n"
    "loop_attested=$(grep -nE \"state: 'attested'\" \"$LOOP\" || true)\n"
    "if [ -n \"$loop_attested\" ]; then\n"
    "  echo \"FAIL: the loop driver emits `state: 'attested'` (a machine event closing a hold):\" >&2\n"
    "  echo \"$loop_attested\" >&2\n"
    "  failures=$((failures + 1))\n"
    "fi\n",
    "# 2. The machine never attests ON ITS OWN: the loop driver never emits a\n"
    "#    HARDCODED `state: 'attested'` literal. The step-6 closure records the\n"
    "#    human's word as `state: gateState` with `source: gateSource` ('emergent'\n"
    "#    iff the correction target is set) — never `source: 'mechanical'`.\n"
    "loop_attested=$(grep -nE \"state:\\s*'attested'\" \"$LOOP\" || true)\n"
    "if [ -n \"$loop_attested\" ]; then\n"
    "  echo \"FAIL: the loop driver hardcodes `state: 'attested'` (a machine-attested emission):\" >&2\n"
    "  echo \"$loop_attested\" >&2\n"
    "  failures=$((failures + 1))\n"
    "fi\n",
    "A19 hold static re-scope")

# ============ T1-T3: place the classifier specs ============
import shutil
for name in ["classifier-fold.spec.ts", "classifier-loop.spec.ts", "classifier-invariant.spec.ts"]:
    shutil.copy(f"{CLASSIFIER_SRC}/{name}", f"{CEN_TESTS}/{name}")
    print(f"OK   T place {name}")

# ============ execute ============
for path, old, new, label in ops:
    apply(path, old, new, label)

print("---")
print("ALL HUNKS APPLIED — next: gen-persistence-catalog (A12), then build/lint")
