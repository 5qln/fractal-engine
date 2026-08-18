#!/usr/bin/env bash
# Static prohibitions checker — build step 4, scope-updated from step 3's
# check-static.sh:
#
#   (c) only-sanctioned-reader — outside computeVerdict (the fold unit), the
#       verdict is READ and BRANCHED on by EXACTLY ONE code path: the single
#       enforcement listener. Every other file in scope (fold, assembly types,
#       the loop driver, the session type table) only computes/declares/assigns
#       it and never branches on it.
#   (d) fail-closed — the enforcement path references NO attestation channel
#       (approval / userQuestions / commands / standing policy / attested).
#
# Failure output names file:line via grep -n.
# No harness boot needed.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
AXIS_SRC="$(cd "$(dirname "$0")/.." && pwd)"

# The single sanctioned reader — only these files may branch on the verdict.
ALLOWED_BRANCH_FILES=(
  "$AXIS_SRC/axis-enforcement-index.ts"
  "$HARNESS/packages/session/session-axis-enforcement/src/index.ts"
)

# Everything else in scope must never branch on the verdict.
NEVER_BRANCH_FILES=(
  "$HARNESS/packages/session/session-projection-centrifuge/src/index.ts"
  "$HARNESS/packages/session/session-projection-centrifuge/src/types.ts"
  "$HARNESS/packages/core/agent-loop/src/agent.ts"
  "$HARNESS/packages/core/session/src/types.ts"
)

# A branch ON the verdict's value (not the fold's `verdict: computeVerdict(...)`
# assignment, not the `verdict: null` emission, not the `verdict: FractalVerdict`
# declaration):
#   if (... verdict ...)   verdict === / !==   switch (... verdict ...)
#   case 'MOVING'|'STASIS'|'recast'   verdict ? ... : ...
BRANCH_RE="if\s*\([^)]*verdict|verdict\s*[=!]==|switch\s*\([^)]*verdict|case\s+['\"](MOVING|STASIS|recast)['\"]|verdict\s*\?"

failures=0

echo "== (c) only-sanctioned-reader: the verdict is branched on ONLY by the enforcement listener =="
for f in "${NEVER_BRANCH_FILES[@]}"; do
  if [ -f "$f" ]; then
    hits=$(grep -nE "$BRANCH_RE" "$f" || true)
    if [ -n "$hits" ]; then
      echo "FAIL: $f branches on the verdict (read only by computeVerdict and the single enforcement listener):" >&2
      echo "$hits" >&2
      failures=$((failures + 1))
    fi
  fi
done

enforcement_branches=0
for f in "${ALLOWED_BRANCH_FILES[@]}"; do
  if [ -f "$f" ]; then
    hits=$(grep -nE "$BRANCH_RE" "$f" || true)
    if [ -n "$hits" ]; then
      enforcement_branches=$((enforcement_branches + 1))
      echo "  (sanctioned) $f branches on the verdict:" >&2
      echo "$hits" >&2
    fi
  fi
done
if [ "$enforcement_branches" -eq 0 ]; then
  echo "FAIL: no enforcement path branches on the verdict (the single reader is missing or dead code)" >&2
  failures=$((failures + 1))
fi

echo "== (d) fail-closed: no attestation-channel reference from the enforcement path =="
ATTEST_RE='approval|userQuestions|user-questions|user_questions|commands|standing[ -]policy|attested'
for f in \
  "$AXIS_SRC/axis-enforcement-index.ts" \
  "$AXIS_SRC/axis-enforcement-invariant.ts" \
  "$HARNESS/packages/session/session-axis-enforcement/src/index.ts" \
  "$HARNESS/packages/session/session-axis-enforcement/src/invariant.ts"
do
  if [ -f "$f" ]; then
    hits=$(grep -nE "$ATTEST_RE" "$f" || true)
    if [ -n "$hits" ]; then
      echo "FAIL: $f references an attestation channel (fail-closed = grants nothing):" >&2
      echo "$hits" >&2
      failures=$((failures + 1))
    fi
  fi
done

if [ "$failures" -gt 0 ]; then
  echo "STATIC PROHIBITIONS: FAIL ($failures violation(s))"
  exit 1
fi
echo "STATIC PROHIBITIONS: PASS — verdict branched only by the single enforcement listener; no attestation channel"
