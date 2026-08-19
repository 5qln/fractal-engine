#!/usr/bin/env bash
# Static prohibitions checker — build step 7 (the four modes), plus the A19
# "machine never attests" scope and the Creator no-verdict-read proof:
#
#   (h) never-gating / never-attesting:
#     1. No attestation CHANNEL (approval / userQuestions / commands / standing
#        policy) is referenced from the loop driver.
#     2. The machine never emits `state: 'attested'` on its own: no hardcoded
#        literal; the attested state flows through `state: gateState`, assigned
#        only under the correction target AND `runMode !== 'code'`.
#     3. The run mode only selects the card shape (`runMode === 'minimal'`) and
#        suppresses the hold/correction (`runMode !== 'code'`) — it NEVER
#        branches the turn/gate control flow anywhere else.
#   (f) the Creator boot reader NEVER reads the verdict and carries no content.
#
# Failure output names file:line via grep -n. No harness boot needed.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
LOOP="$HARNESS/packages/core/agent-loop/src/agent.ts"
BOOT="$HARNESS/packages/session/session-creator-boot/src/index.ts"

failures=0

if [ ! -f "$LOOP" ]; then
  echo "FAIL: agent.ts not found at $LOOP" >&2
  exit 1
fi

echo "== (h-1) no attestation channel reference in the loop driver =="

ATTEST_CHANNEL_RE='approval|userQuestions|user-questions|user_questions|commands|standing[ -]policy'
hits=$(grep -nE "$ATTEST_CHANNEL_RE" "$LOOP" || true)
if [ -n "$hits" ]; then
  echo "FAIL: agent.ts references an attestation channel (the machine never attests):" >&2
  echo "$hits" >&2
  failures=$((failures + 1))
fi

echo "== (h-2 / A19) the machine never emits \`state: 'attested'\` on its own =="

hardcoded=$(grep -nE "state:\s*'attested'" "$LOOP" || true)
if [ -n "$hardcoded" ]; then
  echo "FAIL: the loop driver hardcodes \`state: 'attested'\` (machine-attested emission):" >&2
  echo "$hardcoded" >&2
  failures=$((failures + 1))
fi

attested_guard=$(grep -nF "if (runMode !== 'code' && correctionTarget !== undefined) gateState = 'attested'" "$LOOP" || true)
if [ -z "$attested_guard" ]; then
  echo "FAIL: the closure's attested state is not guarded by the correction target AND Code-mode suppression:" >&2
  failures=$((failures + 1))
fi

emergent_source=$(grep -nF "const gateSource: 'emergent' | 'mechanical' = runMode !== 'code' && correctionTarget !== undefined ? 'emergent' : 'mechanical'" "$LOOP" || true)
if [ -z "$emergent_source" ]; then
  echo "FAIL: the closure's source is not tied to the correction target (attested must be emergent, never in Code):" >&2
  failures=$((failures + 1))
fi

echo "== (h-3) the mode appears only at the sanctioned sites (never gates the turn) =="

# Every `runMode` occurrence must be one of: the fold (`resolveRunMode`, the
# event name, the `.data.runMode` read), the once-per-turn read, the Code
# hold/correction suppression (`runMode !== 'code'`), or the Minimal card branch
# (`runMode === 'minimal'`). Any OTHER branch (e.g. `runMode === 'creator'`,
# `runMode === 'standard'`) would be a new control-flow gate and fails.
bad_mode=$(grep -n "runMode" "$LOOP" | grep -vE "resolveRunMode|fractal/run-mode|data\.runMode|const runMode = resolveRunMode|runMode !== 'code'|runMode === 'minimal'" || true)
if [ -n "$bad_mode" ]; then
  echo "FAIL: the run mode branches the loop driver outside the sanctioned card/hold sites:" >&2
  echo "$bad_mode" >&2
  failures=$((failures + 1))
fi

echo "== (f) the Creator boot reader never reads the verdict and carries no content =="

if [ ! -f "$BOOT" ]; then
  echo "FAIL: boot reader not found at $BOOT (apply boot-reader-package.patch-spec.md first)" >&2
  failures=$((failures + 1))
else
  # Strip doc-comment lines (those carrying `*`) so the grep reads CODE only —
  # the "never reads the verdict" proof is about the predicate's code, not its
  # documentation.
  verdict_read=$(awk '!/\*/ && /verdict/ { printf "%d:%s\n", NR, $0 }' "$BOOT" || true)
  if [ -n "$verdict_read" ]; then
    echo "FAIL: the boot reader's CODE reads the verdict (step 4's enforcement listener stays the single MOVING reader):" >&2
    echo "$verdict_read" >&2
    failures=$((failures + 1))
  fi
  content_ref=$(awk '!/\*/ && /(content|text:|prompt|message)/ { printf "%d:%s\n", NR, $0 }' "$BOOT" || true)
  if [ -n "$content_ref" ]; then
    echo "FAIL: the boot reader's CODE references content (structure-only: refs/counts/literals):" >&2
    echo "$content_ref" >&2
    failures=$((failures + 1))
  fi
fi

if [ "$failures" -gt 0 ]; then
  echo "STATIC PROHIBITIONS: FAIL ($failures violation(s))"
  exit 1
fi
echo "STATIC PROHIBITIONS: PASS — no attestation channel; the machine never attests on its own; the mode never gates the turn; the boot reader never reads the verdict and carries no content"
