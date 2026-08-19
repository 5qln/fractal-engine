# PATCH SPEC — `packages/session/session-projection-centrifuge/src/invariant.ts`

Additive only. No existing line is modified or deleted. Two hunks: (I1) the two
new validators (`validateRunMode`, `validateCardMinimal`), and (I2) their
dispatch inside `validateEvent`.

---

## HUNK I1 — the two validators (after `validateClassify`)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/invariant.ts

ANCHOR (verbatim, lines 164-169 — the tail of `validateClassify`):
```
  if (classify.class === 'correction') {
    if (typeof classify.targetRef !== 'string' || classify.targetRef === '') {
      fail('fractal/classify targetRef must be a non-empty string when class is correction')
    }
  }
}
```

INSERT AFTER line 169:
```ts

const RUN_MODE_KEYS = ['runMode']
const RUN_MODE_DOMAIN: readonly unknown[] = ['standard', 'code', 'minimal', 'creator']

/** Validate one run-mode declaration: exact key set, literal domain. */
function validateRunMode(value: unknown, fail: InvariantFailure): void {
  if (typeof value !== 'object' || value === null) {
    fail('fractal/run-mode payload must be an object')
    return
  }
  const mode = value as Record<string, unknown>
  const keys = Object.keys(mode).sort()
  for (const key of keys) {
    if (!RUN_MODE_KEYS.includes(key)) fail(`fractal/run-mode carries unexpected key ${JSON.stringify(key)}`)
  }
  for (const key of RUN_MODE_KEYS) {
    if (!Object.hasOwn(mode, key)) fail(`fractal/run-mode is missing key ${JSON.stringify(key)}`)
  }
  if (!RUN_MODE_DOMAIN.includes(mode.runMode)) {
    fail(`fractal/run-mode runMode must be standard|code|minimal|creator, got ${JSON.stringify(mode.runMode)}`)
  }
}

const MINIMAL_KEYS = ['corruption', 'heldCount', 'proposal', 'resonance', 'source', 'state', 'turnRef', 'verdict']

/** Validate one collapsed card: exact key set (the full six elements ABSENT), literal flag, domains. */
function validateCardMinimal(value: unknown, fail: InvariantFailure): void {
  if (typeof value !== 'object' || value === null) {
    fail('fractal/card-minimal payload must be an object')
    return
  }
  const card = value as Record<string, unknown>
  const keys = Object.keys(card).sort()
  for (const key of keys) {
    if (!MINIMAL_KEYS.includes(key)) fail(`fractal/card-minimal carries unexpected key ${JSON.stringify(key)}`)
  }
  for (const key of MINIMAL_KEYS) {
    if (!Object.hasOwn(card, key)) fail(`fractal/card-minimal is missing key ${JSON.stringify(key)}`)
  }
  if (card.state !== 'mechanical' || card.source !== 'mechanical') {
    fail('fractal/card-minimal envelope must be state/source mechanical')
  }
  if (!isNonNegativeInt(card.turnRef)) fail('fractal/card-minimal turnRef must be a non-negative int')
  if (!VERDICT_DOMAIN.includes(card.verdict)) {
    fail(`fractal/card-minimal verdict must be null or an exact verdict, got ${JSON.stringify(card.verdict)}`)
  }
  if (!isNonNegativeInt(card.heldCount)) fail('fractal/card-minimal heldCount must be a non-negative int')
  if (card.proposal !== true) fail('fractal/card-minimal proposal must be the literal true')
  const corruption = card.corruption as Record<string, unknown> | undefined | null
  if (typeof corruption !== 'object' || corruption === null) {
    fail('fractal/card-minimal corruption must be an object')
  } else {
    for (const code of CORRUPTION_CODES) {
      if (!isNonNegativeInt(corruption[code])) {
        fail(`fractal/card-minimal corruption ${code} must be a non-negative int`)
      }
    }
  }
  const resonance = card.resonance as Record<string, unknown> | undefined | null
  if (typeof resonance !== 'object' || resonance === null
    || !isNonNegativeInt(resonance.emergent) || !isNonNegativeInt(resonance.mechanical)) {
    fail('fractal/card-minimal resonance must be { emergent, mechanical } of non-negative ints')
  }
}
```

WHY: the companion validates the collapsed shape and refuses the full
six-element keys (`alphaThread`/`inf0Trajectory`/`sourceRatios`/`held`/
`honestLimit` appear as "unexpected key"), enforcing "the full elements are
ABSENT in Minimal mode"; the run-mode validator enforces the four-literal domain
at write time (the reader still fails open to `'standard'` on anything else —
belt and braces).

---

## HUNK I2 — dispatch (after the `fractal/classify` dispatch line)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/invariant.ts

ANCHOR (verbatim, line 175):
```
  if (event.type === 'fractal/classify') validateClassify(event.data, fail)
```

INSERT AFTER line 175:
```ts
  if (event.type === 'fractal/run-mode') validateRunMode(event.data, fail)
  if (event.type === 'fractal/card-minimal') validateCardMinimal(event.data, fail)
```

WHY: the companion's `validateEvent` switch must dispatch the two new
package-owned events so the write-time validation fires (the held-surface and
classify precedents).
