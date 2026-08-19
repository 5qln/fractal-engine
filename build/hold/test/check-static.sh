#!/usr/bin/env bash
# Static prohibitions checker — build step 5 (the hold doctrine), scope-updated
# from step 4's check-static.sh:
#
#   (f) machine-never-closes — EXACTLY ONE close path (the fold's gate-x handler:
#       `isAttested && claimIsHuman`), and it requires a human-claim turn; no
#       machine event closes a hold (the loop driver never emits `state:
#       'attested'`); no attestation CHANNEL (approval / userQuestions / commands
#       / standing policy) is referenced from the hold machinery.
#   (c) only-sanctioned-reader — scope-updated: the fold may branch on the
#       verdict ONLY for the ledger marking (dominated + coverable). `agent.ts`
#       and `types.ts` still never branch on it; the enforcement listener stays
#       the single ACTION reader (step 4's unit battery re-asserts that).
#
# Failure output names file:line via grep -n.
# No harness boot needed.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
HOLD_SRC="$(cd "$(dirname "$0")/.." && pwd)"
FOLD="$HARNESS/packages/session/session-projection-centrifuge/src/index.ts"
FOLD_INV="$HARNESS/packages/session/session-projection-centrifuge/src/invariant.ts"
LOOP="$HARNESS/packages/core/agent-loop/src/agent.ts"
TYPES="$HARNESS/packages/core/session/src/types.ts"

failures=0

echo "== (f) machine-never-closes: exactly one close path, human-claim turn, no machine close =="

# 1. The single close path lives in the fold's gate-x handler and requires a
#    human-authored claim (claimIsHuman).
close_hits=$(grep -nE "isAttested && claimIsHuman" "$FOLD" || true)
if [ -z "$close_hits" ]; then
  echo "FAIL: the close rule (`isAttested && claimIsHuman`) is missing from the fold" >&2
  failures=$((failures + 1))
elif [ "$(echo "$close_hits" | wc -l | tr -d ' ')" -ne 1 ]; then
  echo "FAIL: expected EXACTLY ONE close path, found:" >&2
  echo "$close_hits" >&2
  failures=$((failures + 1))
else
  echo "  (one close path) $close_hits" >&2
fi

# 2. The machine never attests ON ITS OWN: the loop driver never emits a
#    HARDCODED `state: 'attested'` literal. The step-6 closure records the
#    human's word as `state: gateState` with `source: gateSource` ('emergent'
#    iff the correction target is set) — never `source: 'mechanical'`.
loop_attested=$(grep -nE "state:\s*'attested'" "$LOOP" || true)
if [ -n "$loop_attested" ]; then
  echo "FAIL: the loop driver hardcodes `state: 'attested'` (a machine-attested emission):" >&2
  echo "$loop_attested" >&2
  failures=$((failures + 1))
fi

# 3. No attestation CHANNEL is referenced from the hold machinery. (The
#    three-valued `'attested'` STATE literal is a gate state — types.ts:246 — not
#    a channel; the machine records it, it never calls a channel.)
ATTEST_CHANNEL_RE='approval|userQuestions|user-questions|user_questions|commands|standing[ -]policy'
for f in "$FOLD" "$FOLD_INV"; do
  if [ -f "$f" ]; then
    hits=$(grep -nE "$ATTEST_CHANNEL_RE" "$f" || true)
    if [ -n "$hits" ]; then
      echo "FAIL: $f references an attestation channel (prohibition (a)):" >&2
      echo "$hits" >&2
      failures=$((failures + 1))
    fi
  fi
done

echo "== (c) only-sanctioned-reader (scope-updated): verdict read by computeVerdict + the fold ledger + the enforcement listener =="

# agent.ts and types.ts never branch on the verdict (unchanged from step 4).
BRANCH_RE="if\s*\([^)]*verdict|verdict\s*[=!]==|switch\s*\([^)]*verdict|case\s+['\"](MOVING|STASIS|recast)['\"]|verdict\s*\?"
for f in "$LOOP" "$TYPES"; do
  if [ -f "$f" ]; then
    hits=$(grep -nE "$BRANCH_RE" "$f" || true)
    if [ -n "$hits" ]; then
      echo "FAIL: $f branches on the verdict (the loop driver and the type table never branch):" >&2
      echo "$hits" >&2
      failures=$((failures + 1))
    fi
  fi
done

# The fold branches on the verdict ONLY for the ledger marking: the dominated
# rule (`if (verdict === 'MOVING')`) and the coverable-at-entry
# (`coverable: verdict === 'STASIS' || verdict === null`). Any OTHER branch is a
# new action reader and fails.
moving_hit=$(grep -nE "if \(verdict === 'MOVING'\)" "$FOLD" || true)
stasis_hit=$(grep -nE "coverable: verdict === 'STASIS' \|\| verdict === null" "$FOLD" || true)
if [ -z "$moving_hit" ] || [ -z "$stasis_hit" ]; then
  echo "FAIL: the fold's ledger marking (dominated + coverable) is missing:" >&2
  echo "  dominated: ${moving_hit:-MISSING}" >&2
  echo "  coverable: ${stasis_hit:-MISSING}" >&2
  failures=$((failures + 1))
fi
other=$(grep -nE "$BRANCH_RE" "$FOLD" | grep -vE "verdict === 'MOVING'|verdict === 'STASIS' \|\| verdict === null" || true)
if [ -n "$other" ]; then
  echo "FAIL: the fold branches on the verdict outside the ledger marking:" >&2
  echo "$other" >&2
  failures=$((failures + 1))
fi

if [ "$failures" -gt 0 ]; then
  echo "STATIC PROHIBITIONS: FAIL ($failures violation(s))"
  exit 1
fi
echo "STATIC PROHIBITIONS: PASS — one close path (human-claim turn); no machine close; no attestation channel; verdict read only by computeVerdict + the fold ledger + the enforcement listener"
