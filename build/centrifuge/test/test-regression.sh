#!/usr/bin/env bash
# Regression (g) — the existing seal-gate and turn-bracket suites must STILL
# pass after the centrifuge patch. Re-runs both without modification.

set -uo pipefail

BUILD_TEST="${DSH_BUILD_TEST:-/home/deploy/fractal-engine/build/test}"

echo "== regression: seal gate =="
bash "$BUILD_TEST/test-seal-gate.sh"
rc_seal=$?

echo "== regression: turn bracket =="
bash "$BUILD_TEST/test-turn-bracket.sh"
rc_bracket=$?

if [ "$rc_seal" -ne 0 ] || [ "$rc_bracket" -ne 0 ]; then
  echo "REGRESSION: FAIL (seal rc=$rc_seal, bracket rc=$rc_bracket)"
  exit 1
fi
echo "REGRESSION: PASS — seal-gate and turn-bracket still green"
