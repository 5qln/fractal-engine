#!/usr/bin/env bash
# Centrifuge unit battery — runs the vitest spec (verdict mechanics, the
# six-element card fold, the corruption derivation, the descent lineage link,
# and the checkpoint rows). Requires the harness patch (centrifuge package) to
# be applied by Hermes first. Covers tests (e) lineage and (f) disposal-checkpoint
# leg, plus the DERIVED corruption/verdict that the mechanical card event omits.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
SPEC="${DSH_SPEC:-packages/session/session-projection-centrifuge/tests/centrifuge.spec.ts}"

if [ -n "${NVM_BIN:-}" ]; then export PATH="$NVM_BIN:$PATH"; fi

(cd "$HARNESS" && pnpm vitest run "$SPEC")
