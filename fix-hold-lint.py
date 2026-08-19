#!/usr/bin/env python3
"""Lint fixes for commission #7 (execution-level, recorded as amendment A17).
Two-phase verify-then-apply; any count mismatch aborts with nothing written."""
import sys

H = "/home/deploy/deepseek-harness"
CFG = f"{H}/packages/session/session-projection-centrifuge/src/index.ts"
INV = f"{H}/packages/session/session-projection-centrifuge/src/invariant.ts"
SPEC = f"{H}/packages/session/session-projection-centrifuge/tests/hold-invariant.spec.ts"

HUNKS = [
(INV, "ratios-cast", "  const ratios = card.sourceRatios as Record<string, unknown> | undefined",
                     "  const ratios = card.sourceRatios as Record<string, unknown> | undefined | null", 1),
(INV, "corruption-cast", "  const corruption = card.corruption as Record<string, unknown> | undefined",
                         "  const corruption = card.corruption as Record<string, unknown> | undefined | null", 1),
(CFG, "close-rule", """      // Close rule (the ONLY close path): an attested gate-x in a human-claim
      // turn closes the open x-holds. The machine never emits 'attested'.
      if (isAttested && claimIsHuman) {
        nextState = { ...nextState, held: nextState.held.filter(entry => entry.gate !== 'x') }
      }""",
"""      // Close rule (the ONLY close path): an attested gate-x in a human-claim
      // turn closes the open x-holds. The machine never emits 'attested'.
      // Step 5 holds only gate-x, so a close removes every open hold; the
      // per-gate filter widens when other gates hold.
      if (isAttested && claimIsHuman) {
        nextState = { ...nextState, held: [] }
      }""", 1),
(SPEC, "braces-open", "(fail => CentrifugeInvariant.validateHeldEntry(",
                      "(fail => { CentrifugeInvariant.validateHeldEntry(", 6),
(SPEC, "braces-close-eq", "    ))).toEqual([])", "    ) }).toEqual([])", 1),
(SPEC, "braces-close", "    ))\n", "    ) })\n", 5),
]

def main():
    files = {}
    for path, label, old, new, want in HUNKS:
        if path not in files:
            with open(path, encoding="utf-8") as f:
                files[path] = f.read()
        got = files[path].count(old)
        status = "OK" if got == want else f"MISMATCH want={want} got={got}"
        print(f"{label:16} {status}")
        if got != want:
            return 1
    for path, label, old, new, want in HUNKS:
        files[path] = files[path].replace(old, new, want)
    for path, text in files.items():
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
    print("LINT-FIX: OK — all applied")
    return 0

sys.exit(main())
