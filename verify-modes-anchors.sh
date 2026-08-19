#!/usr/bin/env bash
# Anchor verification for commission #10 (modes) — run ON THE VPS.
# Verifies every patch-spec anchor verbatim against the checkout at d8debc8.
# Two-phase apply gate: apply ONLY if every count matches.
set -uo pipefail

H="/home/deploy/deepseek-harness"
PASS=0; FAIL=0
check() { # check <label> <expected_count> <pattern>
  local label="$1" want="$2" pat="$3" got
  got=$(grep -cF "$pat" "$H$4" 2>/dev/null || echo 0)
  if [ "$got" = "$want" ]; then
    echo "HIT  $label ($got)"
    PASS=$((PASS+1))
  else
    echo "MISS $label: want=$want got=$got"
    FAIL=$((FAIL+1))
  fi
}

echo "=== agent.ts ==="
check "A1 import" 1 "import type { EpochHeader, RequestContext, Session, SessionId, TurnEndReason, UserMessage } from '@deepseek-ai/dsh-session'" /packages/core/agent-loop/src/agent.ts
check "A2a requestProposal fn" 1 "function requestProposal(header: EpochHeader): LlmCallConfig {" /packages/core/agent-loop/src/agent.ts
check "A2b proposal delete" 1 "if (header.adapterDefaults.maxTokens === true) delete proposal.maxTokens" /packages/core/agent-loop/src/agent.ts
check "A3 declaredDelta reset" 1 "    this.turnGate.declaredDelta = []" /packages/core/agent-loop/src/agent.ts
check "A4a correctionTarget" 1 "            const correctionTarget = correctingRef !== undefined && correctingRef !== ''" /packages/core/agent-loop/src/agent.ts
check "A4b gateState decl" 1 "            let gateState: 'attested' | 'held-pending' | 'mechanical' = 'mechanical'" /packages/core/agent-loop/src/agent.ts
check "A4c else-if anchored" 1 "            else if (anchored) gateState = 'held-pending'" /packages/core/agent-loop/src/agent.ts
check "A5 card append" 1 "          this.session.append('fractal/card', {" /packages/core/agent-loop/src/agent.ts
check "A5b honestLimit" 1 "            honestLimit: 'Exact-pattern verdict — resonance is human.'," /packages/core/agent-loop/src/agent.ts
check "A5c turnRef card" 1 "            turnRef: this.turnGate.turnRef," /packages/core/agent-loop/src/agent.ts

echo "=== session types.ts ==="
check "S1 FractalVerdict" 1 "export type FractalVerdict = 'STASIS' | 'MOVING' | 'recast'" /packages/core/session/src/types.ts
check "S2 honestLimit tail" 1 "  honestLimit: 'Exact-pattern verdict — resonance is human.'" /packages/core/session/src/types.ts
check "S3a class union" 1 "    class: 'question' | 'correction' | 'continuation'" /packages/core/session/src/types.ts
check "S3b targetRef" 1 "    targetRef?: string" /packages/core/session/src/types.ts

echo "=== centrifuge index.ts ==="
check "C1a heldEntrySchema" 1 "export const heldEntrySchema: ZodType<HeldEntry> = zod.object({" /packages/session/session-projection-centrifuge/src/index.ts
check "C1b coverable zod" 1 "  coverable: zod.boolean()," /packages/session/session-projection-centrifuge/src/index.ts
check "C1c coverable compute" 1 "            coverable: verdict === 'STASIS' || verdict === null," /packages/session/session-projection-centrifuge/src/index.ts

echo "=== centrifuge invariant.ts ==="
check "I1a classify correction tail" 1 "  if (classify.class === 'correction') {" /packages/session/session-projection-centrifuge/src/invariant.ts
check "I1b targetRef fail" 1 "      fail('fractal/classify targetRef must be a non-empty string when class is correction')" /packages/session/session-projection-centrifuge/src/invariant.ts
check "I2 classify dispatch" 1 "  if (event.type === 'fractal/classify') validateClassify(event.data, fail)" /packages/session/session-projection-centrifuge/src/invariant.ts

echo "=== known-event-types.ts ==="
check "K1 axis-moved" 1 "  'fractal/axis-moved'," /packages/core/session/src/known-event-types.ts
check "K2 card" 1 "  'fractal/card'," /packages/core/session/src/known-event-types.ts
check "K3 held-surface" 1 "  'fractal/held-surface'," /packages/core/session/src/known-event-types.ts

echo "=== build graph ==="
check "B1 tsconfig.base paths" 1 '"@deepseek-ai/dsh-session-axis-enforcement": ["./packages/session/session-axis-enforcement/src/index.ts"],' /tsconfig.base.json
check "H1 tsconfig.host ref" 1 '{ "path": "./packages/session/session-axis-enforcement" },' /tsconfig.host.json
check "BB1 bundle mount" 1 "    - id: session-axis-enforcement" /packages/bundle/base/cordis.patch.yml

echo "=== pre-existence (must be ABSENT before apply) ==="
check "NO existing RunMode type" 0 "export type RunMode" /packages/core/session/src/types.ts
check "NO existing resolveRunMode" 0 "resolveRunMode" /packages/core/agent-loop/src/agent.ts
check "NO existing fractal/run-mode" 0 "fractal/run-mode" /packages/core/session/src/types.ts
check "NO existing card-minimal" 0 "fractal/card-minimal" /packages/core/session/src/types.ts
check "NO existing boot-refusal" 0 "fractal/boot-refusal" /packages/core/session/src/types.ts
check "NO existing session-creator-boot dir" 0 "session-creator-boot" /tsconfig.host.json
check "NO existing coverableRefs" 0 "coverableRefs" /packages/session/session-projection-centrifuge/src/index.ts

echo "=== test-kit deps exist ==="
check "mock-adapter exists" 1 "textResponse" /packages/core/agent-loop/tests/mock-adapter.ts
check "agent-loop-testkit exists" 1 "mountAgentLoopTestDependencies" /packages/core/agent-loop/testkit/src/index.ts
check "centrifuge invariant subpath" 1 "validateClassify" /packages/session/session-projection-centrifuge/src/invariant.ts
check "foldUnit export" 1 "foldUnit" /packages/session/session-projection-centrifuge/src/index.ts
check "InvariantError export" 1 "InvariantError" /packages/runtime-diagnostics/invariants/src/index.ts
check "SessionStore default" 1 "apply" /packages/core/session/src/index.ts

echo ""
echo "RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" -eq 0 ]
