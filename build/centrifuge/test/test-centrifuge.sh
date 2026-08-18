#!/usr/bin/env bash
# Centrifuge card test — ONE headless run, then:
#   (a) card-structure, (b) structure-only, (c-envelope) never-attests,
#   (f) turn/end checkpoint leg   → check-card.mjs over the newest session log
#   (c-source) never-attests, (d) no-MOVING-action → check-static.sh (no boot)
#
# Mirrors build/test/test-turn-bracket.sh (auto-find newest session under
# ~/.dsh/sessions/, zstd-decompress, parse the full event objects; seq zero-based).
# Requires the harness patch (card event type + agent-loop emission + centrifuge
# package) to be applied by Hermes first.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
PATCH="${DSH_PATCH:-/home/deploy/fractal-engine/build/plugin/cordis.patch.yml}"
TASK="${DSH_TASK:-Reply with the single word: ok}"
OUT_DIR="${DSH_OUT_DIR:-/home/deploy/fractal-engine/build/centrifuge/test}"
DIR="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$OUT_DIR"

if [ -z "${DEEPSEEK_API_KEY:-}" ] && [ -f "$HOME/deepseek-harness/.env" ]; then
  export DEEPSEEK_API_KEY="$(grep DEEPSEEK_API_KEY "$HOME/deepseek-harness/.env" | cut -d= -f2)"
fi
: "${DEEPSEEK_BASE_URL:=http://127.0.0.1:4000}"
export DEEPSEEK_BASE_URL
if [ -n "${NVM_BIN:-}" ]; then export PATH="$NVM_BIN:$PATH"; fi

echo "== headless run (one turn) =="
(cd "$HARNESS" && pnpm dsh --patch "$PATCH" --profile headless "$TASK") >"$OUT_DIR/card-run.log" 2>&1
echo "run exit code: $?  (model output in $OUT_DIR/card-run.log)"

echo "== assert the card in the session log =="
if [ -n "${DSH_SESSION_FILE:-}" ]; then
  node "$DIR/check-card.mjs" "$DSH_SESSION_FILE"
else
  node "$DIR/check-card.mjs"
fi
rc_card=$?

echo "== static prohibitions (c)/(d) =="
bash "$DIR/check-static.sh"
rc_static=$?

if [ "$rc_card" -ne 0 ] || [ "$rc_static" -ne 0 ]; then
  echo "CENTRIFUGE CARD TEST: FAIL (card rc=$rc_card, static rc=$rc_static)"
  exit 1
fi
echo "CENTRIFUGE CARD TEST: PASS"
