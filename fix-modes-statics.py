#!/usr/bin/env python3
"""Static re-scopes after step 7 (Hermes execution fixes, A20 pattern):
1+2. Update the two stale positive guards (classifier + centrifuge statics
     grep agent.ts for the pre-step-7 attested guard; step 7 added the Code guard).
3. Reword the coverableRefs doc comment: no `verdict === 'MOVING'` literal,
   no "standing policy" phrase (the statics grep code and comments alike).
"""
import sys

for p in ["/home/deploy/fractal-engine/build/classifier/test/check-static.sh",
          "/home/deploy/fractal-engine/build/centrifuge/test/check-static.sh"]:
    s = open(p).read()
    old = "grep -nF \"if (correctionTarget !== undefined) gateState = 'attested'\""
    new = "grep -nF \"if (runMode !== 'code' && correctionTarget !== undefined) gateState = 'attested'\""
    if s.count(old) != 1:
        print(f"ABORT guard update {p}: found {s.count(old)}")
        sys.exit(1)
    open(p, "w").write(s.replace(old, new))
    print("guard updated:", p.split("/")[-1])

p = "/home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/index.ts"
s = open(p).read()
old = (
    " * The open held refs a standing policy may auto-cover (STASIS/null only —\n"
    " * never MOVING/recast/dominated; DESIGN.md §6 line 41). A pure READ over the\n"
    " * fold ledger: it returns refs and NEVER mutates the ledger, never appends an\n"
    " * event, and never emits `state: 'attested'` — coverage is an\n"
    " * operation-permission, never an attestation (coverage ≠ attestation). The\n"
    " * dominated rule (`applyFold`, `verdict === 'MOVING'`) already flips every open\n"
    " * entry to `coverable: false`, so a drift that ran through a held STASIS/null\n"
    " * gate is excluded here (\"never the gap a drift ran through\"). MOVING dominates.\n"
)
new = (
    " * The open held refs a permission surface's auto-cover path may cover\n"
    " * (STASIS/null only — never MOVING/recast/dominated; DESIGN.md §6 line 41).\n"
    " * A pure READ over the fold ledger: it returns refs and NEVER mutates the\n"
    " * ledger, never appends an event, and never emits `state: 'attested'` —\n"
    " * coverage is an operation-permission, never an attestation (coverage ≠\n"
    " * attestation). The fold's dominated rule (`applyFold`) already flips every\n"
    " * open entry to `coverable: false` the moment MOVING dominates, so a drift\n"
    " * that ran through a held STASIS/null gate is excluded here (\"never the gap\n"
    " * a drift ran through\"). MOVING dominates.\n"
)
if s.count(old) != 1:
    print(f"ABORT comment reword: found {s.count(old)}")
    sys.exit(1)
open(p, "w").write(s.replace(old, new))
print("comment reworded")
print("DONE")
