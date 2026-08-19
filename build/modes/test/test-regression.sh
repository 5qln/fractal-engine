#!/usr/bin/env bash
# Regression (j) — the FULL battery must stay green after the modes patch:
#   seal gate + turn bracket + centrifuge card (base regression),
#   classifier 22/22, inheritance 13/13, axis 8/8, hold 20/20 (vitest),
#   the modes unit battery (modes-loop / modes-invariant / coverage /
#   creator-boot), and every static prohibitions checker (modes + classifier +
#   hold + axis + centrifuge + inheritance).
#
# Expected FLIP list: NONE — no existing test's expectation changes. The modes
# patch is gated on `runMode` guards that are FALSE in Standard (no
# `fractal/run-mode` in the existing batteries), so the Standard emission is
# byte-equivalent to d8debc8.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
BUILD_TEST="${DSH_BUILD_TEST:-/home/deploy/fractal-engine/build/test}"
CENTRIFUGE_TEST="${DSH_CENTRIFUGE_TEST:-/home/deploy/fractal-engine/build/centrifuge/test}"
HOLD_TEST="${DSH_HOLD_TEST:-/home/deploy/fractal-engine/build/hold/test}"
AXIS_TEST="${DSH_AXIS_TEST:-/home/deploy/fractal-engine/build/axis/test}"
CLASSIFIER_TEST="${DSH_CLASSIFIER_TEST:-/home/deploy/fractal-engine/build/classifier/test}"
INHERITANCE_TEST="${DSH_INHERITANCE_TEST:-/home/deploy/fractal-engine/build/inheritance/test}"
MODES_TEST="${DSH_MODES_TEST:-/home/deploy/fractal-engine/build/modes/test}"

rc=0

echo "== regression: seal gate =="
bash "$BUILD_TEST/test-seal-gate.sh"; rc_seal=$?

echo "== regression: turn bracket =="
bash "$BUILD_TEST/test-turn-bracket.sh"; rc_bracket=$?

echo "== regression: centrifuge card =="
bash "$CENTRIFUGE_TEST/test-centrifuge.sh"; rc_card=$?

if [ -n "${NVM_BIN:-}" ]; then export PATH="$NVM_BIN:$PATH"; fi

echo "== regression: classifier battery (vitest 22/22) =="
(cd "$HARNESS" && pnpm vitest run \
  packages/session/session-projection-centrifuge/tests/classifier-fold.spec.ts \
  packages/session/session-projection-centrifuge/tests/classifier-loop.spec.ts \
  packages/session/session-projection-centrifuge/tests/classifier-invariant.spec.ts)
rc_classifier=$?

echo "== regression: D7 inheritance battery (vitest 13/13) =="
(cd "$HARNESS" && pnpm vitest run \
  packages/session/session-axis-enforcement/tests/inheritance.spec.ts)
rc_inherit=$?

echo "== regression: step-4 axis battery (vitest 8/8) =="
(cd "$HARNESS" && pnpm vitest run \
  packages/session/session-axis-enforcement/tests/axis-enforcement.spec.ts \
  packages/session/session-axis-enforcement/tests/axis-invariant.spec.ts)
rc_axis=$?

echo "== regression: step-5 hold battery (vitest 20/20) =="
(cd "$HARNESS" && pnpm vitest run \
  packages/session/session-projection-centrifuge/tests/hold.spec.ts \
  packages/session/session-projection-centrifuge/tests/hold-invariant.spec.ts \
  packages/session/session-projection-centrifuge/tests/hold-loop.spec.ts)
rc_hold=$?

echo "== regression: modes unit battery (vitest) =="
bash "$MODES_TEST/test-unit-modes.sh"; rc_modes=$?

echo "== regression: static prohibitions (modes + classifier + hold + axis + centrifuge + inheritance) =="
bash "$MODES_TEST/check-static.sh"; rc_static_modes=$?
bash "$CLASSIFIER_TEST/check-static.sh"; rc_static_classifier=$?
bash "$HOLD_TEST/check-static.sh"; rc_static_hold=$?
bash "$AXIS_TEST/check-static.sh"; rc_static_axis=$?
bash "$CENTRIFUGE_TEST/check-static.sh"; rc_static_centrifuge=$?
bash "$INHERITANCE_TEST/check-static.sh"; rc_static_inheritance=$?

if [ "$rc_seal" -ne 0 ] || [ "$rc_bracket" -ne 0 ] || [ "$rc_card" -ne 0 ] \
  || [ "$rc_classifier" -ne 0 ] || [ "$rc_inherit" -ne 0 ] || [ "$rc_axis" -ne 0 ] \
  || [ "$rc_hold" -ne 0 ] || [ "$rc_modes" -ne 0 ] \
  || [ "$rc_static_modes" -ne 0 ] || [ "$rc_static_classifier" -ne 0 ] \
  || [ "$rc_static_hold" -ne 0 ] || [ "$rc_static_axis" -ne 0 ] \
  || [ "$rc_static_centrifuge" -ne 0 ] || [ "$rc_static_inheritance" -ne 0 ]; then
  echo "REGRESSION: FAIL (seal=$rc_seal, bracket=$rc_bracket, card=$rc_card, classifier=$rc_classifier, inheritance=$rc_inherit, axis=$rc_axis, hold=$rc_hold, modes=$rc_modes, static modes/classifier/hold/axis/centrifuge/inheritance=$rc_static_modes/$rc_static_classifier/$rc_static_hold/$rc_static_axis/$rc_static_centrifuge/$rc_static_inheritance)"
  exit 1
fi
echo "REGRESSION: PASS — seal, bracket, card, classifier 22/22, inheritance 13/13, axis 8/8, hold 20/20, modes unit, and all statics still green (no FLIPs)"
