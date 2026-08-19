#!/usr/bin/env bash
# Classifier unit battery — runs the three vitest specs:
#   classifier-fold.spec.ts      — fold: (c) L3-honesty, (b) per-ref close,
#                                  (e) mode-marking fold (computeVerdict).
#   classifier-loop.spec.ts      — loop driver: (a) classify-question,
#                                  (b) correction-targets-ref, (d) reopen-at-S,
#                                  (e) mode-marking live, (f) hold-refinement,
#                                  (g) continuation-class, (i) companions-green.
#   classifier-invariant.spec.ts — structure-only (i): classify validator +
#                                  closure gate-x key set.
# Requires the classifier patch (message source + session types +
# known-event-types + agent-loop + centrifuge index + centrifuge invariant +
# test-file placement) to be applied by Hermes first.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
SPEC_DIR="${DSH_SPEC_DIR:-packages/session/session-projection-centrifuge/tests}"

if [ -n "${NVM_BIN:-}" ]; then export PATH="$NVM_BIN:$PATH"; fi

(cd "$HARNESS" && pnpm vitest run \
  "$SPEC_DIR/classifier-fold.spec.ts" \
  "$SPEC_DIR/classifier-loop.spec.ts" \
  "$SPEC_DIR/classifier-invariant.spec.ts")
