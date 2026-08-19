#!/usr/bin/env bash
# Regression (i) — the existing seal-gate, turn-bracket, centrifuge-card suites,
# AND the step-4 axis unit battery (vitest 8/8) must STILL pass after the hold
# patch. Re-runs all without modification.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
BUILD_TEST="${DSH_BUILD_TEST:-/home/deploy/fractal-engine/build/test}"
CENTRIFUGE_TEST="${DSH_CENTRIFUGE_TEST:-/home/deploy/fractal-engine/build/centrifuge/test}"
AXIS_TEST="${DSH_AXIS_TEST:-/home/deploy/fractal-engine/build/axis/test}"

rc=0

echo "== regression: seal gate =="
bash "$BUILD_TEST/test-seal-gate.sh"
rc_seal=$?

echo "== regression: turn bracket =="
bash "$BUILD_TEST/test-turn-bracket.sh"
rc_bracket=$?

echo "== regression: centrifuge card =="
bash "$CENTRIFUGE_TEST/test-centrifuge.sh"
rc_card=$?

echo "== regression: step-4 axis battery (vitest 8/8) =="
if [ -n "${NVM_BIN:-}" ]; then export PATH="$NVM_BIN:$PATH"; fi
(cd "$HARNESS" && pnpm vitest run \
  packages/session/session-axis-enforcement/tests/axis-enforcement.spec.ts \
  packages/session/session-axis-enforcement/tests/axis-invariant.spec.ts)
rc_axis=$?

if [ "$rc_seal" -ne 0 ] || [ "$rc_bracket" -ne 0 ] || [ "$rc_card" -ne 0 ] || [ "$rc_axis" -ne 0 ]; then
  echo "REGRESSION: FAIL (seal rc=$rc_seal, bracket rc=$rc_bracket, card rc=$rc_card, axis rc=$rc_axis)"
  exit 1
fi
echo "REGRESSION: PASS — seal-gate, turn-bracket, centrifuge-card, and step-4 axis battery (8/8) still green"
