#!/usr/bin/env bash
# Static prohibitions + inheritance-shape checker — build step D7:
#
#   1. The re-hand is verbatim: gate-b emits the turn's DECLARED field/delta, and
#      gate-x emits the declared field/delta (not the claimRef fabrication, not
#      an empty delta).
#   2. The inheritance selection (`findLast` over `fractal/gate-b`) is present.
#   3. The OLD fabrications are gone (the two exact pre-D7 emission strings).
#   4. Prohibition (a): no attestation CHANNEL reference in agent.ts.
#   5. Prohibition (b): agent.ts never branches on the verdict (the inheritance
#      machinery copies and re-hands; it never reads or acts on MOVING).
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

echo "== (1) the re-hand and the declared-axis emission are verbatim =="

# gate-x emits the declared field/delta (not the claimRef fabrication).
field_hit=$(grep -nF "field: this.turnGate.declaredField," "$LOOP" || true)
delta_hit=$(grep -nF "delta: this.turnGate.declaredDelta," "$LOOP" || true)
if [ -z "$field_hit" ] || [ -z "$delta_hit" ]; then
  echo "FAIL: gate-x does not emit the declared field/delta:" >&2
  echo "  field: ${field_hit:-MISSING}" >&2
  echo "  delta: ${delta_hit:-MISSING}" >&2
  failures=$((failures + 1))
fi

# gate-b re-hands the declared field/delta.
rehand_hit=$(grep -nF "nextAxis: { field: this.turnGate.declaredField, delta: this.turnGate.declaredDelta }," "$LOOP" || true)
if [ -z "$rehand_hit" ]; then
  echo "FAIL: gate-b does not re-hand the declared field/delta (nextAxis):" >&2
  failures=$((failures + 1))
fi

echo "== (2) the inheritance selection is present =="
inherit_hit=$(grep -nF "findLast(event => event.type === 'fractal/gate-b')" "$LOOP" || true)
if [ -z "$inherit_hit" ]; then
  echo "FAIL: the gate-x inheritance selection (findLast over fractal/gate-b) is missing:" >&2
  failures=$((failures + 1))
fi

echo "== (3) the pre-D7 fabrications are gone =="
old_field=$(grep -nF "field: { anchor: this.turnGate.claimRef }" "$LOOP" || true)
old_next=$(grep -nF "nextAxis: { field: { anchor: this.turnGate.claimRef }, delta: [] }" "$LOOP" || true)
if [ -n "$old_field" ]; then
  echo "FAIL: gate-x still fabricates the field from claimRef:" >&2
  echo "$old_field" >&2
  failures=$((failures + 1))
fi
if [ -n "$old_next" ]; then
  echo "FAIL: gate-b still fabricates nextAxis from claimRef:" >&2
  echo "$old_next" >&2
  failures=$((failures + 1))
fi

echo "== (4) prohibition (a): no attestation-channel reference in agent.ts =="
ATTEST_RE='approval|userQuestions|user-questions|user_questions|commands|standing[ -]policy'
hits=$(grep -nE "$ATTEST_RE" "$LOOP" || true)
if [ -n "$hits" ]; then
  echo "FAIL: agent.ts references an attestation channel (the machine never attests):" >&2
  echo "$hits" >&2
  failures=$((failures + 1))
fi

echo "== (5) prohibition (b): agent.ts never branches on the verdict =="
BRANCH_RE="if\s*\([^)]*verdict|verdict\s*[=!]==|switch\s*\([^)]*verdict|case\s+['\"](MOVING|STASIS|recast)['\"]|verdict\s*\?"
vbranch=$(grep -nE "$BRANCH_RE" "$LOOP" || true)
if [ -n "$vbranch" ]; then
  echo "FAIL: agent.ts branches on the verdict (the inheritance machinery never acts on MOVING):" >&2
  echo "$vbranch" >&2
  failures=$((failures + 1))
fi

if [ "$failures" -gt 0 ]; then
  echo "STATIC PROHIBITIONS: FAIL ($failures violation(s))"
  exit 1
fi
echo "STATIC PROHIBITIONS: PASS — re-hand verbatim, selection present, fabrications gone, no attestation channel, no verdict branch in the loop driver"
