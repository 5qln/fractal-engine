#!/bin/bash
# D7 anchor verification — every hunk anchor counted against the REAL checkout.
# Two-phase apply: verify ALL anchors first; apply only if every count matches.
set -uo pipefail

F=/home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts
T=/home/deploy/deepseek-harness/packages/session/session-axis-enforcement/tests/axis-enforcement.spec.ts

pass=0; fail=0
chk() { # name expected actual
  if [ "$2" -eq "$3" ]; then pass=$((pass+1)); echo "OK  $1 ($3)";
  else fail=$((fail+1)); echo "BAD $1 — expected $2, got $3"; fi
}

chk "A1 turnGate initializer"         1 "$(grep -cF '  } = { turnRef: -1, claimRef: -1, emitted: new Set() }' $F)"
chk "A2 emitted Set line"             1 "$(grep -cF "    emitted: Set<'x' | 'y' | 'z' | 'a' | 'b'>" $F)"
chk "A3 emitted.clear"                1 "$(grep -cF '    this.turnGate.emitted.clear()' $F)"
chk "A4 emitted.add(x)"               1 "$(grep -cF "            this.turnGate.emitted.add('x')" $F)"
chk "A5 gate-x field fabrication"     1 "$(grep -cF '              field: { anchor: this.turnGate.claimRef },' $F)"
chk "A6 gate-x delta empty"           1 "$(grep -cF '              delta: [],' $F)"
chk "A7 gate-b fabrication"           1 "$(grep -cF '            nextAxis: { field: { anchor: this.turnGate.claimRef }, delta: [] },' $F)"
chk "A8 stale comment 1"              1 "$(grep -cF 'the host declares nothing' $F)"
chk "A9 stale comment 2"              1 "$(grep -cF "not the loop driver's" $F)"
chk "A10 findLast gate-b (pre)"       0 "$(grep -cF "findLast(event => event.type === 'fractal/gate-b')" $F)"
chk "A11 declaredField (pre)"         0 "$(grep -cF 'declaredField' $F)"
chk "A12 held-surface close anchor"   1 "$(grep -cF "              if (openHolds.length > 0) {" $F)"
chk "FLIP1 axis spec flip target"     1 "$(grep -cF "it('(a) a MOVING child aborts its return and lands the structure-only surface event'" $T)"
chk "FLIP2 stopReason aborted"        1 "$(grep -cF "expect(forkResult.stopReason).toBe('aborted')" $T)"
chk "FLIP3 inheritance spec absent"   0 "$(test -f /home/deploy/deepseek-harness/packages/session/session-axis-enforcement/tests/inheritance.spec.ts && echo 1 || echo 0)"

echo "---"
echo "ANCHOR VERIFICATION: $pass OK, $fail BAD"
[ "$fail" -eq 0 ] || exit 1
