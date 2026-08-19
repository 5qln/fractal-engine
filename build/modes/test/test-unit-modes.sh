#!/usr/bin/env bash
# Modes unit battery — runs the four vitest specs:
#   modes-loop.spec.ts      — loop driver: (a) standard-default, (b) mode-declaration,
#                             (c) code-mode, (d) minimal-mode, (e) creator-run.
#   modes-invariant.spec.ts — structure-only (i): run-mode + card-minimal validators.
#   coverage.spec.ts        — standing-policy (g): coverableRefs + the fold's
#                             coverable/dominated flag.
#   creator-boot.spec.ts    — creator-boot (f): the exact boot predicate + the
#                             no-verdict-read proof.
# Requires the mode patch (session types + known-event-types + agent-loop +
# centrifuge index + centrifuge invariant + boot-reader package + test
# placement) to be applied by Hermes first.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"

if [ -n "${NVM_BIN:-}" ]; then export PATH="$NVM_BIN:$PATH"; fi

(cd "$HARNESS" && pnpm vitest run \
  packages/session/session-projection-centrifuge/tests/modes-loop.spec.ts \
  packages/session/session-projection-centrifuge/tests/modes-invariant.spec.ts \
  packages/session/session-projection-centrifuge/tests/coverage.spec.ts \
  packages/session/session-creator-boot/tests/creator-boot.spec.ts)
