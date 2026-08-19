#!/usr/bin/env bash
# Static prohibitions checker — runs against the centrifuge code (the reference
# sources in build/centrifuge/ AND, once Hermes applies the patch, the new
# harness package + the patched agent-loop). No harness boot needed.
#
#   (c) never-attests      — no centrifuge code path references any attestation
#                            channel (approval / userQuestions / commands /
#                            standing policy); the loop driver may READ the
#                            'attested' gate STATE (hold-ledger derivation) and
#                            EMITS it only as the step-6 closure — the human's
#                            word, `state: gateState` under the correction
#                            target (A20 scope-update).
#   (d) no-MOVING-action   — outside the card module, no code reads the verdict
#                            and branches on it, EXCEPT the fold's hold-ledger
#                            marking (step-5 scope-update, A15): the dominated
#                            rule (`if (verdict === 'MOVING')`) and the
#                            coverable-at-entry (`coverable: verdict === 'STASIS'
#                            || verdict === null`). The loop driver and the type
#                            table still never branch on the verdict.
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

echo "== (c) never-attests: no attestation-channel reference ==="
# Real channels only. The three-valued 'attested' GATE STATE is a log-event
# field (types.ts), not a channel: the fold records it, the loop driver reads
# it — nothing CALLS a channel.
ATTEST_CHANNEL_RE='approval|userQuestions|user-questions|user_questions|commands|standing[ -]policy'
for f in "${FILES[@]}"; do
  if [ -f "$f" ]; then
    hits=$(grep -nE "$ATTEST_CHANNEL_RE" "$f" || true)
    if [ -n "$hits" ]; then
      echo "FAIL: $f references an attestation channel:" >&2
      echo "$hits" >&2
      failures=$((failures + 1))
    fi
  fi
done

echo "== (c2 / A20) the loop driver never hardcodes an attested emission (attested only via the emergent closure) =="
# A20 scope-update (step 6): the closure records the human's word as
# `state: gateState` — attested is assigned ONLY under the correction target
# and paired with `source: gateSource` ('emergent' iff correction). No
# hardcoded `state: 'attested',` emission form may exist (that would be a
# machine attestation). The derivation reads `event.data.state === 'attested'`
# (comparison, no comma) — allowed.
LOOP="$HARNESS/packages/core/agent-loop/src/agent.ts"
if [ -f "$LOOP" ]; then
  emitted=$(grep -nE "state: 'attested'," "$LOOP" || true)
  if [ -n "$emitted" ]; then
    echo "FAIL: the loop driver hardcodes state: 'attested' (a machine attestation):" >&2
    echo "$emitted" >&2
    failures=$((failures + 1))
  fi
  # Positive guard: attested is assigned only under the correction target, and
  # the closure source is emergent iff the target is set.
  attested_guard=$(grep -nF "if (runMode !== 'code' && correctionTarget !== undefined) gateState = 'attested'" "$LOOP" || true)
  if [ -z "$attested_guard" ]; then
    echo "FAIL: the closure's attested state is not guarded by the correction target:" >&2
    failures=$((failures + 1))
  fi
fi

echo "== (d) no-MOVING-action: verdict branched only by the hold-ledger marking (A15) =="
# Forbidden outside the card module + the fold's ledger marking:
#   if (... verdict ...)   verdict === / !==   switch (... verdict ...)
#   case 'MOVING'|'STASIS'|'recast'   verdict ? ... : ...
BRANCH_RE="if\\s*\\([^)]*verdict|verdict\\s*[=!]==|switch\\s*\\([^)]*verdict|case\\s+['\\\"](MOVING|STASIS|recast)['\\\"]|verdict\\s*\\?"
# The two SANCTIONED ledger-marking lines in the fold (step-5 A15):
ALLOWED_RE="if \\(verdict === 'MOVING'\\)|coverable: verdict === 'STASIS' \\|\\| verdict === null"
FOLD="$HARNESS/packages/session/session-projection-centrifuge/src/index.ts"
for f in "${FILES[@]}"; do
  if [ -f "$f" ]; then
    if [ "$f" = "$FOLD" ]; then
      other=$(grep -nE "$BRANCH_RE" "$f" | grep -vE "$ALLOWED_RE" || true)
      if [ -n "$other" ]; then
        echo "FAIL: the fold branches on the verdict outside the ledger marking:" >&2
        echo "$other" >&2
        failures=$((failures + 1))
      fi
    else
      hits=$(grep -nE "$BRANCH_RE" "$f" || true)
      if [ -n "$hits" ]; then
        echo "FAIL: $f branches on the verdict (the loop driver and the type table never branch):" >&2
        echo "$hits" >&2
        failures=$((failures + 1))
      fi
    fi
  fi
done

if [ "$failures" -gt 0 ]; then
  echo "STATIC PROHIBITIONS: FAIL ($failures violation(s))"
  exit 1
fi
echo "STATIC PROHIBITIONS: PASS — no attestation-channel reference; the loop driver never emits attested; verdict branched only by the fold's ledger marking"
