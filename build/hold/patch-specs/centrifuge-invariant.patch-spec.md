# PATCH SPEC — `packages/session/session-projection-centrifuge/src/invariant.ts`

Extend the centrifuge invariant companion for the hold doctrine: validate the
`fractal/held-surface` event at write time (structure-only) and expose a
structure-only validator for the new ledger entry shape. Anchors copied verbatim
from the checkout at `50b1879`.

---

## HUNK I1 — the held-surface and held-entry validators (additive)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/invariant.ts

ANCHOR (verbatim, lines 85-88):
```
/** Validate the package-owned event fields and ignore unrelated events. */
function validateEvent(event: SessionEvent, fail: InvariantFailure): void {
  if (event.type === 'fractal/card') validateCard(event.data, fail)
}
```

INSERT BEFORE the `/** Validate the package-owned event fields … */` comment
(line 85):
```ts
const HELD_SURFACE_KEYS = ['count', 'held', 'source', 'state', 'turnRef']

/** Validate one held-surface payload: envelope, exact key set, structure-only. */
function validateHeldSurface(value: unknown, fail: InvariantFailure): void {
  if (typeof value !== 'object' || value === null) {
    fail('fractal/held-surface payload must be an object')
    return
  }
  const surface = value as Record<string, unknown>
  const keys = Object.keys(surface).sort()
  for (const key of keys) {
    if (!HELD_SURFACE_KEYS.includes(key)) fail(`fractal/held-surface carries unexpected key ${JSON.stringify(key)}`)
  }
  for (const key of HELD_SURFACE_KEYS) {
    if (!Object.hasOwn(surface, key)) fail(`fractal/held-surface is missing key ${JSON.stringify(key)}`)
  }
  if (surface.state !== 'mechanical' || surface.source !== 'mechanical') {
    fail('fractal/held-surface envelope must be state/source mechanical')
  }
  if (!isNonNegativeInt(surface.turnRef)) fail('fractal/held-surface turnRef must be a non-negative int')
  if (!Array.isArray(surface.held) || !surface.held.every(item => typeof item === 'string')) {
    fail('fractal/held-surface held must be an array of strings (refs)')
  }
  if (!isNonNegativeInt(surface.count) || surface.count !== (surface.held as unknown[]).length) {
    fail('fractal/held-surface count must be a non-negative int equal to held.length')
  }
}

const HELD_ENTRY_KEYS = ['class', 'coverable', 'gate', 'ref']
const HELD_CLASS_DOMAIN: readonly unknown[] = ['STASIS', 'MOVING', 'recast', null]

/** Validate one ledger entry's shape: refs/classes/verdicts only, no content. */
export function validateHeldEntry(value: unknown, fail: InvariantFailure): void {
  if (typeof value !== 'object' || value === null) {
    fail('held entry must be an object')
    return
  }
  const entry = value as Record<string, unknown>
  const keys = Object.keys(entry).sort()
  for (const key of keys) {
    if (!HELD_ENTRY_KEYS.includes(key)) fail(`held entry carries unexpected key ${JSON.stringify(key)}`)
  }
  for (const key of HELD_ENTRY_KEYS) {
    if (!Object.hasOwn(entry, key)) fail(`held entry is missing key ${JSON.stringify(key)}`)
  }
  if (typeof entry.ref !== 'string' || entry.ref === '') fail('held entry ref must be a non-empty string')
  if (entry.gate !== 'x') fail('held entry gate must be "x" (build step 5)')
  if (!HELD_CLASS_DOMAIN.includes(entry.class)) {
    fail(`held entry class must be null or an exact verdict, got ${JSON.stringify(entry.class)}`)
  }
  if (typeof entry.coverable !== 'boolean') fail('held entry coverable must be a boolean')
}

```

WHY: the held-surface event is structure-only (refs/counts, mechanical envelope)
and must be validated at write time like `fractal/card`. `validateHeldEntry` is
exported so test (h) can assert the ledger entry shape carries no reconstructable
content; the wire card's `held` stays `string[]` (already validated by
`validateCard`'s `strArr(card.held)`).

---

## HUNK I2 — dispatch the held-surface event (additive line)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/invariant.ts

ANCHOR (verbatim, line 87):
```
  if (event.type === 'fractal/card') validateCard(event.data, fail)
```

INSERT AFTER that line (still inside `validateEvent`):
```ts
  if (event.type === 'fractal/held-surface') validateHeldSurface(event.data, fail)
```

WHY: route the new log-only event through the write-time validator, exactly like
`fractal/card` and `fractal/axis-moved`.
