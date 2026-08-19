#!/usr/bin/env bash
# Regression (j) — the existing seal-gate, turn-bracket, centrifuge-card suites,
# the D7 inheritance battery (vitest 13/13, with the FLIP2 applied), the step-4
# axis battery (vitest 8/8, D7 FLIP already applied), AND the step-5 hold battery
# (vitest 20/20, FLIP2 leaves it unchanged) must STILL pass after the classifier
# patch. Re-runs all without modification.
#
# PRE-REQUISITE (FLIP2 — see ../design-note.md §9 / flips.patch-spec.md): Hermes
# must first apply FLIP2 to the inheritance test (e) so it expects turn-2
# 'mechanical' (inherited → no hold) instead of 'held-pending'. Without the FLIP,
# that one test still encodes the step-5 per-turn hold and will FAIL.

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

echo "== regression: D7 inheritance battery (vitest 13/13, FLIP2 applied) =="
if [ -n "${NVM_BIN:-}" ]; then export PATH="$NVM_BIN:$PATH"; fi
(cd "$HARNESS" && pnpm vitest run \
  packages/session/session-axis-enforcement/tests/inheritance.spec.ts)
rc_inherit=$?

echo "== regression: step-4 axis battery (vitest 8/8, D7 FLIP applied) =="
(cd "$HARNESS" && pnpm vitest run \
  packages/session/session-axis-enforcement/tests/axis-enforcement.spec.ts \
  packages/session/session-axis-enforcement/tests/axis-invariant.spec.ts)
rc_axis=$?

echo "== regression: step-5 hold battery (vitest 20/20, FLIP2 leaves it unchanged) =="
(cd "$HARNESS" && pnpm vitest run \
  packages/session/session-projection-centrifuge/tests/hold.spec.ts \
  packages/session/session-projection-centrifuge/tests/hold-invariant.spec.ts \
  packages/session/session-projection-centrifuge/tests/hold-loop.spec.ts)
rc_hold=$?

if [ "$rc_seal" -ne 0 ] || [ "$rc_bracket" -ne 0 ] || [ "$rc_card" -ne 0 ] \
  || [ "$rc_inherit" -ne 0 ] || [ "$rc_axis" -ne 0 ] || [ "$rc_hold" -ne 0 ]; then
  echo "REGRESSION: FAIL (seal rc=$rc_seal, bracket rc=$rc_bracket, card rc=$rc_card, inheritance rc=$rc_inherit, axis rc=$rc_axis, hold rc=$rc_hold)"
  exit 1
fi
echo "REGRESSION: PASS — seal-gate, turn-bracket, centrifuge-card, D7 inheritance (13/13, FLIP2), step-4 axis (8/8), step-5 hold (20/20) still green"
