#!/usr/bin/env bash
# Regression (f) — the existing seal-gate, turn-bracket, and centrifuge-card
# suites must STILL pass after the axis-enforcement patch. Re-runs all three
# without modification.

set -uo pipefail

BUILD_TEST="${DSH_BUILD_TEST:-/home/deploy/fractal-engine/build/test}"
CENTRIFUGE_TEST="${DSH_CENTRIFUGE_TEST:-/home/deploy/fractal-engine/build/centrifuge/test}"

echo "== regression: seal gate =="
bash "$BUILD_TEST/test-seal-gate.sh"
rc_seal=$?

echo "== regression: turn bracket =="
bash "$BUILD_TEST/test-turn-bracket.sh"
rc_bracket=$?

echo "== regression: centrifuge card =="
bash "$CENTRIFUGE_TEST/test-centrifuge.sh"
rc_card=$?

if [ "$rc_seal" -ne 0 ] || [ "$rc_bracket" -ne 0 ] || [ "$rc_card" -ne 0 ]; then
  echo "REGRESSION: FAIL (seal rc=$rc_seal, bracket rc=$rc_bracket, card rc=$rc_card)"
  exit 1
fi
echo "REGRESSION: PASS — seal-gate, turn-bracket, and centrifuge-card still green"
