#!/usr/bin/env bash
# Hold-doctrine unit battery — runs the three vitest specs:
#   hold.spec.ts          — fold ledger: enter/close/dominated, class-at-hold-time,
#                           L3 scope-update, survives-reload (c), survives-detach (d),
#                           movement rule (g).
#   hold-invariant.spec.ts— structure-only (h): held-surface event + ledger entry,
#                           asserted through the invariant companion.
#   hold-loop.spec.ts     — loop driver: (a) fresh-start hold, (b) seeded no-hold,
#                           (e) surfaces-first.
# Requires the hold patch (session types + known-event-types + agent-loop +
# centrifuge index + centrifuge invariant + centrifuge package devDeps) to be
# applied by Hermes first.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
SPEC_DIR="${DSH_SPEC_DIR:-packages/session/session-projection-centrifuge/tests}"

if [ -n "${NVM_BIN:-}" ]; then export PATH="$NVM_BIN:$PATH"; fi

(cd "$HARNESS" && pnpm vitest run \
  "$SPEC_DIR/hold.spec.ts" \
  "$SPEC_DIR/hold-invariant.spec.ts" \
  "$SPEC_DIR/hold-loop.spec.ts")
