#!/usr/bin/env bash
# D7 inheritance unit battery — runs the single vitest spec:
#   inheritance.spec.ts — (a) fresh-start-anchored, (b) seeded-inherits,
#     (c) the-unblock (real fork descent → STASIS, completes),
#     (d) tamper-still-refuses (fail-closed arm), (e) turn-chain,
#     (f) gate-b-rehand, (g) fold-unchanged (computeVerdict),
#     (h) structure-only + companions-stay-green.
# Requires the D7 agent-loop patch and the spec-file placement to be applied by
# Hermes first.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
SPEC_DIR="${DSH_SPEC_DIR:-packages/session/session-axis-enforcement/tests}"

if [ -n "${NVM_BIN:-}" ]; then export PATH="$NVM_BIN:$PATH"; fi

(cd "$HARNESS" && pnpm vitest run "$SPEC_DIR/inheritance.spec.ts")
