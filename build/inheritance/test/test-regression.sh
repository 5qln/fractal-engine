#!/usr/bin/env bash
# Regression (i) — the existing seal-gate, turn-bracket, centrifuge-card suites,
# the step-5 hold battery (vitest 20/20), AND the step-4 axis battery (vitest
# 8/8, with the rule-7 FLIP applied) must STILL pass after the D7 patch.
# Re-runs all without modification.
#
# PRE-REQUISITE (rule 7 FLIP — see ../design-note.md §7): Hermes must first apply
# the FLIP to the axis-enforcement real-fork-descent test so it expects STASIS /
# completed instead of MOVING / aborted. Without the FLIP, that one test still
# encodes the pre-inheritance world and will FAIL against the D7 checkout.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
BUILD_TEST="${DSH_BUILD_TEST:-/home/deploy/fractal-engine/build/test}"
CENTRIFUGE_TEST="${DSH_CENTRIFUGE_TEST:-/home/deploy/fractal-engine/build/centrifuge/test}"
HOLD_TEST="${DSH_HOLD_TEST:-/home/deploy/fractal-engine/build/hold/test}"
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

echo "== regression: step-5 hold battery (vitest 20/20) =="
if [ -n "${NVM_BIN:-}" ]; then export PATH="$NVM_BIN:$PATH"; fi
(cd "$HARNESS" && pnpm vitest run \
  packages/session/session-projection-centrifuge/tests/hold.spec.ts \
  packages/session/session-projection-centrifuge/tests/hold-invariant.spec.ts \
  packages/session/session-projection-centrifuge/tests/hold-loop.spec.ts)
rc_hold=$?

echo "== regression: step-4 axis battery (vitest 8/8, rule-7 FLIP applied) =="
(cd "$HARNESS" && pnpm vitest run \
  packages/session/session-axis-enforcement/tests/axis-enforcement.spec.ts \
  packages/session/session-axis-enforcement/tests/axis-invariant.spec.ts)
rc_axis=$?

if [ "$rc_seal" -ne 0 ] || [ "$rc_bracket" -ne 0 ] || [ "$rc_card" -ne 0 ] || [ "$rc_hold" -ne 0 ] || [ "$rc_axis" -ne 0 ]; then
  echo "REGRESSION: FAIL (seal rc=$rc_seal, bracket rc=$rc_bracket, card rc=$rc_card, hold rc=$rc_hold, axis rc=$rc_axis)"
  exit 1
fi
echo "REGRESSION: PASS — seal-gate, turn-bracket, centrifuge-card, step-5 hold (20/20), and step-4 axis (8/8, flipped) still green"
