#!/bin/bash
# Step-6 classifier anchor verification — every hunk anchor counted against the
# REAL checkout at e86602a. Two-phase apply: verify ALL anchors first; apply
# only if every count matches.
set -uo pipefail

A=/home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts
X=/home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/index.ts
I=/home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/invariant.ts
T=/home/deploy/deepseek-harness/packages/core/session/src/types.ts
K=/home/deploy/deepseek-harness/packages/core/session/src/known-event-types.ts
M=/home/deploy/deepseek-harness/packages/llm/llm/src/message.ts
IS=/home/deploy/deepseek-harness/packages/session/session-axis-enforcement/tests/inheritance.spec.ts
HS=/home/deploy/fractal-engine/build/hold/test/check-static.sh

pass=0; fail=0
chk() { # name expected actual
  if [ "$2" -eq "$3" ]; then pass=$((pass+1)); echo "OK  $1 ($3)";
  else fail=$((fail+1)); echo "BAD $1 — expected $2, got $3"; fi
}

chk "A1a declaredDelta line"         1 "$(grep -cF 'this.turnGate.declaredDelta = [this.turnGate.claimRef]' $A)"
chk "A2  gate-x freshStart state"    1 "$(grep -cF "state: this.freshStart ? 'held-pending' : 'mechanical'," $A)"
chk "A3a turnGate initializer D1b"   1 "$(grep -cF '  } = { turnRef: -1, claimRef: -1, emitted: new Set(), declaredField: { anchor: -1 }, declaredDelta: [] }' $A)"
chk "A3a freshStart doc comment"     1 "$(grep -cF 'private readonly freshStart: boolean' $A)"
chk "A3b freshStart assignment"      1 "$(grep -cF 'this.freshStart = !session.events.some(event => event.type === '\''session/end-seed'\'')' $A)"
chk "A3  freshStart total (pre)"     3 "$(grep -cF 'freshStart' $A)"
chk "A4  deriveOpenHeldRefs attested arm" 1 "$(grep -cF "} else if (event.data.state === 'attested' && claimIsHuman) {" $A)"
chk "C1  close rule held []"         1 "$(grep -cF 'nextState = { ...nextState, held: [] }' $X)"
chk "I1  validateEvent fn"           1 "$(grep -cF 'function validateEvent(event: SessionEvent, fail: InvariantFailure): void {' $I)"
chk "I2  held-surface validate line" 1 "$(grep -cF "if (event.type === 'fractal/held-surface') validateHeldSurface(event.data, fail)" $I)"
chk "S1  gate-x member"              1 "$(grep -cF "'fractal/gate-x': FractalGateBase<'x'> & {" $T)"
chk "S2  held-surface count line"    1 "$(grep -cF '    count: number' $T)"
chk "K1  fractal/card in known"      1 "$(grep -cF "  'fractal/card'," $K)"
chk "M1  user source line"           1 "$(grep -cF '  user: { kind: '\''user'\'' }' $M)"
chk "FLIP2 held-pending assertion"   1 "$(grep -cF "expect(gateX2.data.state).toBe('held-pending')" $IS)"
chk "A19 hold static grep line"      1 "$(grep -cF "state: 'attested'" $HS)"
chk "PRE correctingRef absent"       0 "$(grep -cF 'correctingRef' $M)"
chk "PRE classify absent in types"   0 "$(grep -cF 'fractal/classify' $T)"
chk "PRE targetRef absent in types"  0 "$(grep -cF 'targetRef' $T)"
chk "PRE classifier specs absent"    0 "$(ls /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/tests/classifier-*.spec.ts 2>/dev/null | wc -l)"

echo "---"
echo "ANCHOR VERIFICATION: $pass OK, $fail BAD"
[ "$fail" -eq 0 ] || exit 1
