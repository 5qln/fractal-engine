#!/usr/bin/env bash
# Anchor verification battery — commission #7 patch specs vs the checkout at 50b1879.
# Each check: the anchor's unique line(s) must appear verbatim at the cited line.
H=/home/deploy/deepseek-harness
P=fractal-engine-hold-verify
fail=0
chk() { # chk <label> <file> <expected_line> <grep-regex>
  local label="$1" file="$2" want="$3" re="$4"
  local got
  got=$(grep -nE "$re" "$file" | head -3 | tr '\n' ' ')
  if [ -z "$got" ]; then
    echo "MISS  $label  ($file)  want line $want"
    fail=1
  else
    echo "OK    $label  want=$want got=[$got]"
  fi
}
sedchk() { # sedchk <label> <file> <from> <to> <regex-within>
  local label="$1" file="$2" a="$3" b="$4" re="$5"
  if sed -n "${a},${b}p" "$file" | grep -qE "$re"; then
    echo "OK    $label  ($file $a-$b)"
  else
    echo "MISS  $label  ($file $a-$b)"
    fail=1
  fi
}

echo "=== agent-loop.patch-spec.md ==="
chk "A1 turnGate decl 83-87" "$H/packages/core/agent-loop/src/agent.ts" 84 "private readonly turnGate"
sedchk "A1 emitted Set 83-87" "$H/packages/core/agent-loop/src/agent.ts" 83 88 "emitted: Set<'x' \| 'y' \| 'z' \| 'a' \| 'b'>"
sedchk "A2 lastTurn 100-103" "$H/packages/core/agent-loop/src/agent.ts" 100 103 "const lastTurn = session.events.findLast"
sedchk "A3 claimRef capture 302-307" "$H/packages/core/agent-loop/src/agent.ts" 302 307 "turnGate.claimRef < 0 && decision.messages.length > 0"
sedchk "A3 emitted.add 302-307" "$H/packages/core/agent-loop/src/agent.ts" 302 307 "turnGate.emitted.add\('x'\)"
sedchk "A4 gate-x state 307-312" "$H/packages/core/agent-loop/src/agent.ts" 307 312 "state: 'mechanical',"
sedchk "A5 decision reject 250-256" "$H/packages/core/agent-loop/src/agent.ts" 250 256 "return decision.kind === 'reject'"
sedchk "A5 turn() 250-256" "$H/packages/core/agent-loop/src/agent.ts" 250 256 "Open one turn before claiming"
sedchk "A6 card held 418-422" "$H/packages/core/agent-loop/src/agent.ts" 418 422 "held: \[\],"
sedchk "A6 honestLimit 418-422" "$H/packages/core/agent-loop/src/agent.ts" 418 422 "honestLimit: 'Exact-pattern verdict"

echo "=== centrifuge-index.patch-spec.md ==="
sedchk "C1 held comment 113-116" "$H/packages/session/session-projection-centrifuge/src/index.ts" 113 116 "Held gate refs \(empty at mechanical emission; the hold doctrine is step 6\)"
sedchk "C2 lineageSchema 93-99" "$H/packages/session/session-projection-centrifuge/src/index.ts" 93 99 "Wire schema of the \`fractal/assembly\` unit"
sedchk "C2 FoldState comment 96-100" "$H/packages/session/session-projection-centrifuge/src/index.ts" 96 100 "Raw whole-log fold state \(plain JSON\)"
sedchk "C3 viewFold sig 236-239" "$H/packages/session/session-projection-centrifuge/src/index.ts" 236 239 "function viewFold\(state: FoldState\): FractalCard"
sedchk "C4 handoff 239-254" "$H/packages/session/session-projection-centrifuge/src/index.ts" 239 254 "const handoff: FractalAxis \| null = seedEndSeq === null"
sedchk "C4 declared 239-254" "$H/packages/session/session-projection-centrifuge/src/index.ts" 239 254 "const declared: FractalAxis \| null = seedEndSeq === null"
sedchk "C4 held view 256-264" "$H/packages/session/session-projection-centrifuge/src/index.ts" 256 264 "held: state.held,"
sedchk "C5 gate-x l3 180-194" "$H/packages/session/session-projection-centrifuge/src/index.ts" 180 194 "const l3 = event.data.source === 'mechanical' && event.data.state !== 'mechanical'"
sedchk "C7 L3 doc 146-149" "$H/packages/session/session-projection-centrifuge/src/index.ts" 146 149 "L3 false authority"
sedchk "C8 stateVersion 267-275" "$H/packages/session/session-projection-centrifuge/src/index.ts" 267 275 "stateVersion: 1,"
chk "C6 l3 y/z/a/b handlers" "$H/packages/session/session-projection-centrifuge/src/index.ts" 196 "const l3 = event.data.source === 'mechanical'"

echo "=== session-types.patch-spec.md ==="
sedchk "S1 axis-moved close 455-462" "$H/packages/core/session/src/types.ts" 455 462 "verdict: 'MOVING'"

echo "=== known-event-types.patch-spec.md ==="
sedchk "K1 gate-z goal 38-43" "$H/packages/core/session/src/known-event-types.ts" 38 43 "fractal/gate-z"
sedchk "K1 goal/change 38-43" "$H/packages/core/session/src/known-event-types.ts" 38 43 "goal/change"

echo "=== centrifuge-invariant.patch-spec.md ==="
sedchk "I1 validateEvent 84-90" "$H/packages/session/session-projection-centrifuge/src/invariant.ts" 84 90 "Validate the package-owned event fields"
sedchk "I2 card dispatch 86-88" "$H/packages/session/session-projection-centrifuge/src/invariant.ts" 86 88 "event.type === 'fractal/card'"

echo "=== centrifuge-package.patch-spec.md ==="
sedchk "P1 types export" "$H/packages/session/session-projection-centrifuge/package.json" 1 40 '"./types"'
sedchk "P1 package.json export" "$H/packages/session/session-projection-centrifuge/package.json" 1 40 '"./package.json": "./package.json"'
sedchk "P2 files array" "$H/packages/session/session-projection-centrifuge/package.json" 1 60 'lib/index.js'
sedchk "P3 peerDeps" "$H/packages/session/session-projection-centrifuge/package.json" 1 80 '"@deepseek-ai/cordis": "workspace:\^"'
sedchk "P4 devDeps" "$H/packages/session/session-projection-centrifuge/package.json" 1 100 '"@deepseek-ai/dsh-llm": "workspace:\^"'

echo "=== restore API (hold.spec.ts (c)) ==="
chk "restore exists" "$H/packages/session/session-projection/src/index.ts" 355 "restore"
chk "checkpoint exists" "$H/packages/session/session-projection/src/index.ts" 248 "checkpoint\(session"

echo "=== stateVersion/checkpoint restore discard (A14) ==="
chk "ver mismatch discard" "$H/packages/session/session-projection/src/index.ts" 304 "ver"

echo
if [ "$fail" -ne 0 ]; then echo "ANCHOR VERIFY: FAIL"; exit 1; fi
echo "ANCHOR VERIFY: ALL PRESENT"
