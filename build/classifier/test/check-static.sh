#!/usr/bin/env bash
# Static prohibitions checker — build step 6 (the classifier), plus the A19
# scope-update to step 5's "machine never attests on its own":
#
#   (h) never-gating:
#     1. The classifier's OUTPUT (`classification`) never branches the loop
#        driver's control flow — it is computed and passed to the
#        `fractal/classify` append, never read by an `if`/`switch`/ternary.
#     2. No attestation CHANNEL (approval / userQuestions / commands / standing
#        policy) is referenced from agent.ts.
#     3. The machine never emits `state: 'attested'` on its own authority: no
#        hardcoded `state: 'attested'` literal; the attested state flows through
#        `state: gateState`, assigned only under the correction target, paired
#        with `source: gateSource` ('emergent' iff correction).
#
# Failure output names file:line via grep -n. No harness boot needed.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
LOOP="$HARNESS/packages/core/agent-loop/src/agent.ts"

failures=0

if [ ! -f "$LOOP" ]; then
  echo "FAIL: agent.ts not found at $LOOP" >&2
  exit 1
fi

echo "== (h-1) never-gating: the classifier output never branches control flow =="

CLASS_BRANCH_RE="if\s*\([^)]*\bclassification\b|classification\s*[=!]==|classification\s*\?|switch\s*\([^)]*\bclassification\b"
cbranch=$(grep -nE "$CLASS_BRANCH_RE" "$LOOP" || true)
if [ -n "$cbranch" ]; then
  echo "FAIL: the classifier output branches the loop driver's control flow (proposal only):" >&2
  echo "$cbranch" >&2
  failures=$((failures + 1))
fi

echo "== (h-2) no attestation channel reference in agent.ts =="

ATTEST_CHANNEL_RE='approval|userQuestions|user-questions|user_questions|commands|standing[ -]policy'
hits=$(grep -nE "$ATTEST_CHANNEL_RE" "$LOOP" || true)
if [ -n "$hits" ]; then
  echo "FAIL: agent.ts references an attestation channel (the machine never attests):" >&2
  echo "$hits" >&2
  failures=$((failures + 1))
fi

echo "== (h-3 / A19) the machine never emits \`state: 'attested'\` on its own =="

# No hardcoded attested state literal anywhere in the loop driver.
hardcoded=$(grep -nE "state:\s*'attested'" "$LOOP" || true)
if [ -n "$hardcoded" ]; then
  echo "FAIL: the loop driver hardcodes \`state: 'attested'\` (machine-attested emission):" >&2
  echo "$hardcoded" >&2
  failures=$((failures + 1))
fi

# The attested state is assigned ONLY under the correction target ...
attested_guard=$(grep -nF "if (runMode !== 'code' && correctionTarget !== undefined) gateState = 'attested'" "$LOOP" || true)
if [ -z "$attested_guard" ]; then
  echo "FAIL: the closure's attested state is not guarded by the correction target:" >&2
  failures=$((failures + 1))
fi

# ... and the source is 'emergent' iff the correction target is set.
emergent_source=$(grep -nF "const gateSource: 'emergent' | 'mechanical' = runMode !== 'code' && correctionTarget !== undefined ? 'emergent' : 'mechanical'" "$LOOP" || true)
if [ -z "$emergent_source" ]; then
  echo "FAIL: the closure's source is not tied to the correction target (attested must be emergent):" >&2
  failures=$((failures + 1))
fi

if [ "$failures" -gt 0 ]; then
  echo "STATIC PROHIBITIONS: FAIL ($failures violation(s))"
  exit 1
fi
echo "STATIC PROHIBITIONS: PASS — classifier output never branches; no attestation channel; the machine never attests on its own (attested only via the emergent closure)"
