#!/usr/bin/env bash
# Axis-enforcement unit battery — runs the vitest specs:
#   (a) enforcement-fires — MOVING aborts the return + lands the surface event
#       (direct listener + a real fork descent through subagent-fork-in-process);
#   (b) stasis-flows — a STASIS child and a fresh start change nothing;
#   (d) fail-closed — an aborted turn yields no attested artifact;
#   (e) structure-only — the surface event's schema (asserted through the
#       invariant companion).
# Requires the harness patch (enforcement package + event type + build-graph +
# base-bundle mount) to be applied by Hermes first.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
SPEC_DIR="${DSH_SPEC_DIR:-packages/session/session-axis-enforcement/tests}"

if [ -n "${NVM_BIN:-}" ]; then export PATH="$NVM_BIN:$PATH"; fi

(cd "$HARNESS" && pnpm vitest run \
  "$SPEC_DIR/axis-enforcement.spec.ts" \
  "$SPEC_DIR/axis-invariant.spec.ts")
