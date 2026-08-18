#!/usr/bin/env bash
# Static prohibitions checker — runs against the centrifuge code (the reference
# sources in build/centrifuge/ AND, once Hermes applies the patch, the new
# harness package + the patched agent-loop). No harness boot needed.
#
#   (c) never-attests      — no centrifuge code path references any attestation
#                            channel (approval / userQuestions / commands /
#                            standing policy).
#   (d) no-MOVING-action   — outside the card module, no code reads the verdict
#                            and branches on it (the verdict is RETURNED by
#                            computeVerdict and ASSIGNED, never branched on).
#
# Failure output names file:line via grep -n.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
CENT_SRC="$(cd "$(dirname "$0")/.." && pwd)"

FILES=(
  "$CENT_SRC/centrifuge-index.ts"
  "$CENT_SRC/centrifuge-types.ts"
)
# Patched-harness locations, when present (Hermes applies the patch).
[ -f "$HARNESS/packages/session/session-projection-centrifuge/src/index.ts" ] \
  && FILES+=("$HARNESS/packages/session/session-projection-centrifuge/src/index.ts")
[ -f "$HARNESS/packages/session/session-projection-centrifuge/src/types.ts" ] \
  && FILES+=("$HARNESS/packages/session/session-projection-centrifuge/src/types.ts")
[ -f "$HARNESS/packages/core/agent-loop/src/agent.ts" ] \
  && FILES+=("$HARNESS/packages/core/agent-loop/src/agent.ts")

failures=0

echo "== (c) never-attests: no attestation-channel reference =="
ATTEST_RE='approval|userQuestions|user-questions|user_questions|commands|standing policy|attested'
for f in "${FILES[@]}"; do
  if [ -f "$f" ]; then
    hits=$(grep -nE "$ATTEST_RE" "$f" || true)
    if [ -n "$hits" ]; then
      echo "FAIL: $f references an attestation channel:" >&2
      echo "$hits" >&2
      failures=$((failures + 1))
    fi
  fi
done

echo "== (d) no-MOVING-action: the verdict is returned/assigned, never branched on =="
# Any of these patterns is a branch ON the verdict's value (forbidden outside
# the card module; the card module itself only returns/assigns it):
#   if (... verdict ...)   verdict === / !==   switch (... verdict ...)
#   case 'MOVING'|'STASIS'|'recast'   verdict ? ... : ...
BRANCH_RE="if\s*\([^)]*verdict|verdict\s*[=!]==|switch\s*\([^)]*verdict|case\s+['\"](MOVING|STASIS|recast)['\"]|verdict\s*\?"
for f in "${FILES[@]}"; do
  if [ -f "$f" ]; then
    hits=$(grep -nE "$BRANCH_RE" "$f" || true)
    if [ -n "$hits" ]; then
      echo "FAIL: $f branches on the verdict (step 4 wires enforcement, not this commission):" >&2
      echo "$hits" >&2
      failures=$((failures + 1))
    fi
  fi
done

if [ "$failures" -gt 0 ]; then
  echo "STATIC PROHIBITIONS: FAIL ($failures file(s) violated)"
  exit 1
fi
echo "STATIC PROHIBITIONS: PASS — no attestation-channel reference; verdict returned/assigned, never branched on"
