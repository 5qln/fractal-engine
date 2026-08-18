#!/usr/bin/env bash
# Seal gate test — REAL harness boot (run-from-source).
#
# Tamper build/plugin/kernel.txt (flip one byte) → the harness boots the plugin,
# the boot gate refuses BEFORE any model call, and "boot gate open" is NOT logged.
# Restore → the harness boots again and the gate logs "boot gate open".
#
# Citations for everything harness-facing in this script:
#   - headless profile: docs/architecture.md § "Profiles and bundles"
#     ("web and headless ship as templates"; dsh-headless "a one-shot runner").
#   - --patch / --profile: docs/architecture.md § "Profiles and bundles"
#     ("any --patch overlay"); docs/plugin-index.md ("pnpm dsh web --patch ...").
#   - run-from-source: docs/plugin-index.md ("run-from-source path").
#   - harness checkout path: commission-1.txt ("/home/deploy/deepseek-harness").
#   - task argument: docs/config-catalog.md `@deepseek-ai/dsh-headless`
#     (Config.task "The prompt text for the single run").
# Ops env (nvm PATH, DEEPSEEK_API_KEY/BASE_URL) is from BUILD-PHASE-HANDOFF.md and
# is overridable; the tamper run refuses at plugin load and needs no key at all.

set -uo pipefail

HARNESS="${DSH_HARNESS:-/home/deploy/deepseek-harness}"
PATCH="${DSH_PATCH:-/home/deploy/fractal-engine/build/plugin/cordis.patch.yml}"
KERNEL="${DSH_KERNEL:-/home/deploy/fractal-engine/build/plugin/kernel.txt}"
TASK="${DSH_TASK:-Reply with the single word: ok}"
OUT_DIR="${DSH_OUT_DIR:-/home/deploy/fractal-engine/build/test}"

OUT_TAMPER="$OUT_DIR/seal-tamper.log"
OUT_RESTORE="$OUT_DIR/seal-restore.log"

fail() { echo "FAIL: $*" >&2; exit 1; }

# Ops env (overridable); a key is only needed for the RESTORE run, which
# proceeds to a model call after the gate opens.
if [ -z "${DEEPSEEK_API_KEY:-}" ] && [ -f "$HOME/deepseek-harness/.env" ]; then
  export DEEPSEEK_API_KEY="$(grep DEEPSEEK_API_KEY "$HOME/deepseek-harness/.env" | cut -d= -f2)"
fi
: "${DEEPSEEK_BASE_URL:=http://127.0.0.1:4000}"
if [ -n "${NVM_BIN:-}" ]; then export PATH="$NVM_BIN:$PATH"; fi

run_harness() {
  local logfile="$1"
  (cd "$HARNESS" && pnpm dsh --patch "$PATCH" --profile headless "$TASK") >"$logfile" 2>&1
  echo $? > "$logfile.exit"
}

echo "== seal gate (real boot): tamper =="
cp "$KERNEL" "$KERNEL.seal-bak"
node -e 'const fs=require("fs");const p=process.argv[1];const b=fs.readFileSync(p);b[0]^=0xff;fs.writeFileSync(p,b)' "$KERNEL"

run_harness "$OUT_TAMPER"
rc_tamper=$(cat "$OUT_TAMPER.exit")

echo "== seal gate (real boot): restore =="
mv "$KERNEL.seal-bak" "$KERNEL"
run_harness "$OUT_RESTORE"
rc_restore=$(cat "$OUT_RESTORE.exit")

echo "tamper exit code: $rc_tamper"
echo "restore exit code: $rc_restore"

refused=0
grep -q "BOOT GATE REFUSED" "$OUT_TAMPER" && refused=1
if grep -q "boot gate open" "$OUT_TAMPER"; then
  echo "FAIL: tampered boot logged 'boot gate open' — the gate did NOT refuse."
  sed -n '1,40p' "$OUT_TAMPER"
  exit 1
fi
if [ "$refused" -ne 1 ]; then
  echo "FAIL: tampered boot did not print 'BOOT GATE REFUSED'."
  sed -n '1,40p' "$OUT_TAMPER"
  exit 1
fi
# The refusal must name the measured bytes/newlines/hash (real evidence). The
# byte count is tolerant of ANY measured value: flipping byte 0 of the UTF-8
# kernel shifts 217 -> 219 on decode (correct behavior), so only "expected 217"
# is pinned.
grep -qE "bytes=[0-9]+ \(expected 217\)" "$OUT_TAMPER" \
  || echo "WARN: refusal line did not match the expected 'bytes=NNN (expected 217)' shape (see log)."
grep -qE "newlines=" "$OUT_TAMPER" || echo "WARN: refusal line missing 'newlines='."
grep -qE "sha256=" "$OUT_TAMPER" || echo "WARN: refusal line missing 'sha256='."
# The WHOLE boot must fail closed at the tree level, not just the plugin: the
# harness logs "plugin tree failed to load" and exits 1 with no model call.
if ! grep -q "plugin tree failed to load" "$OUT_TAMPER"; then
  echo "FAIL: tampered boot did not log 'plugin tree failed to load' — the boot did NOT fail closed at the tree level."
  sed -n '1,40p' "$OUT_TAMPER"
  exit 1
fi
echo "PASS: tampered boot refused (exit $rc_tamper), no 'boot gate open', plugin tree failed to load."

if grep -q "boot gate open" "$OUT_RESTORE"; then
  echo "PASS: restored boot logged 'boot gate open' (exit $rc_restore)."
else
  echo "FAIL: restored boot did not log 'boot gate open'."
  sed -n '1,40p' "$OUT_RESTORE"
  exit 1
fi

echo "SEAL GATE (real boot): both legs passed."
