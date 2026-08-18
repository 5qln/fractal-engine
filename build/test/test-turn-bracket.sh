#!/usr/bin/env bash
# Turn-bracket test — one headless run, then assert the gate chain x→y→z→a→b
# appears as durable session events inside the turn bracket.
#
# Expected first-contact result: FAIL. The five gate events do not exist until
# the harness cooperation in build/plugin/gate-events-spec.md §4 lands (extend
# SessionEventMap + emit inside the loop driver's turn bracket). The failure is
# the evidence Hermes feeds back; it must name which gates are missing and where
# turn/start and turn/end sit in the real session log.
#
# Citations: headless profile (docs/architecture.md § "Profiles and bundles"),
# --patch/--profile (docs/architecture.md § "Profiles and bundles";
# docs/plugin-index.md), run-from-source (docs/plugin-index.md), harness path
# (commission-1.txt), task arg (docs/config-catalog.md `dsh-headless`).

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
PATCH="${DSH_PATCH:-/home/deploy/fractal-engine/build/plugin/cordis.patch.yml}"
TASK="${DSH_TASK:-Reply with the single word: ok}"
OUT_DIR="${DSH_OUT_DIR:-/home/deploy/fractal-engine/build/test}"
CHECKER="$(cd "$(dirname "$0")" && pwd)/check-turn-bracket.mjs"

if [ -z "${DEEPSEEK_API_KEY:-}" ] && [ -f "$HOME/deepseek-harness/.env" ]; then
  export DEEPSEEK_API_KEY="$(grep DEEPSEEK_API_KEY "$HOME/deepseek-harness/.env" | cut -d= -f2)"
fi
: "${DEEPSEEK_BASE_URL:=http://127.0.0.1:4000}"
export DEEPSEEK_BASE_URL
if [ -n "${NVM_BIN:-}" ]; then export PATH="$NVM_BIN:$PATH"; fi

echo "== headless run (one turn) =="
(cd "$HARNESS" && pnpm dsh --patch "$PATCH" --profile headless "$TASK") >"$OUT_DIR/turn-run.log" 2>&1
echo "run exit code: $?  (model output in $OUT_DIR/turn-run.log)"

echo "== assert the gate chain in the session log =="
if [ -n "${DSH_SESSION_FILE:-}" ]; then
  node "$CHECKER" "$DSH_SESSION_FILE"
else
  node "$CHECKER"
fi
