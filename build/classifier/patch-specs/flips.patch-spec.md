# PATCH SPEC — FLIP2 (hold-vs-inherited) + A19 static scope-update

The two execution-only scope-updates Hermes applies (the A17e/A18 precedent).
Both target files OUTSIDE the builder's write scope; they are described here with
verbatim BEFORE → AFTER and flagged for Hermes.

---

## FLIP2 — the per-turn-hold assertion moves to the refined world

The rule-5 hold-vs-inherited refinement changes the fresh-session behavior the
step-5/D7 battery asserted: **turn 2+ of a fresh session inherits and does NOT
hold.** The ONLY test that asserted the per-turn hold is the D7 inheritance
battery's test (e) — the hold battery proper never asserted it (its loop tests
assert turn-1 holds, seeded no-hold, and surfaces-first; none assert turn-2
holds).

FILE: /home/deploy/deepseek-harness/packages/session/session-axis-enforcement/tests/inheritance.spec.ts

ANCHOR (verbatim, lines 275-276):
```
    // The step-5 fresh-start hold still fires per turn (session-level freshStart).
    expect(gateX2.data.state).toBe('held-pending')
```

REPLACE with:
```ts
    // Hold-vs-inherited refinement (step 6): turn 2 inherits, so it does NOT hold.
    expect(gateX2.data.state).toBe('mechanical')
```

WHY: rule 5 replaces the session-level `freshStart` predicate with the turn-local
`anchored` predicate; turn 2 of a fresh session has turn 1's gate-b → inherited →
`mechanical`. The D7 note (§8) flagged this assertion as step-5 behavior "to be
refined in step 6"; step 6 is now here.

---

## FLIP2 — stay-green list (MUST stay green, no change)

1. `packages/session/session-projection-centrifuge/tests/hold-loop.spec.ts` →
   `(a) fresh-start hold` (turn 1 anchored → held-pending — unchanged) ·
   `(b) seeded no-hold` (inherited → mechanical — unchanged) ·
   `(e) surfaces-first` (turn-1 hold surfaces at turn 2; turn-2 state not
   asserted — unchanged).
2. `packages/session/session-projection-centrifuge/tests/hold.spec.ts` →
   the close rule tests (target-less attested gate keeps the step-5
   gate-matching close) · the L3 tests (machine-attested still counts L3) ·
   the dominated/movement tests · the checkpoint/restore tests.
3. `packages/session/session-projection-centrifuge/tests/hold-invariant.spec.ts`
   → all 7 (structure-only).
4. `packages/session/session-axis-enforcement/tests/inheritance.spec.ts` →
   tests (a)–(d), (f), (g), (h) unchanged (13/13 total: one assertion flipped,
   count unchanged).
5. `packages/session/session-axis-enforcement/tests/axis-enforcement.spec.ts` +
   `axis-invariant.spec.ts` → 8/8 (the D7 FLIP already applied; no further
   change).

Net: exactly ONE assertion flips (inheritance test (e)); the hold battery stays
20/20; the axis battery stays 8/8.

---

## A19 — static scope-update of `build/hold/test/check-static.sh` (f) item 2

Step 5's static asserts "the loop driver NEVER emits `state: 'attested'`" via
`grep -nE "state: 'attested'" "$LOOP"`. Step 6's closure DOES emit
`state: 'attested'` — but only as `state: gateState` (never a hardcoded
`state: 'attested'` literal), guarded by the correction target and paired with
`source: 'emergent'`. The grep still finds no literal, but its intent is now
misleading.

FILE: /home/deploy/fractal-engine/build/hold/test/check-static.sh

ANCHOR (verbatim, lines 45-52):
```
# 2. No machine event closes a hold: the loop driver emits only 'mechanical' and
#    'held-pending' — it NEVER emits `state: 'attested'`.
loop_attested=$(grep -nE "state: 'attested'" "$LOOP" || true)
if [ -n "$loop_attested" ]; then
  echo "FAIL: the loop driver emits `state: 'attested'` (a machine event closing a hold):" >&2
  echo "$loop_attested" >&2
  failures=$((failures + 1))
fi
```

REPLACE with (re-scope to "never machine-attested on its own"):
```bash
# 2. The machine never attests ON ITS OWN: the loop driver never emits a
#    HARDCODED `state: 'attested'` literal. The step-6 closure records the
#    human's word as `state: gateState` with `source: gateSource` ('emergent'
#    iff the correction target is set) — never `source: 'mechanical'`.
loop_attested=$(grep -nE "state:\s*'attested'" "$LOOP" || true)
if [ -n "$loop_attested" ]; then
  echo "FAIL: the loop driver hardcodes `state: 'attested'` (a machine-attested emission):" >&2
  echo "$loop_attested" >&2
  failures=$((failures + 1))
fi
```

WHY: same precedent as step 5's A17e and D7's A18 — a pre-existing static scope
made stale by the new honest emission. The classifier's own
`build/classifier/test/check-static.sh` carries the positive checks (attested
only under the correction target, emergent iff correction); this edit only
re-scopes the hold static's negative check.
