# PATCH SPEC — `packages/session/session-projection-centrifuge/src/invariant.ts`

Extend the centrifuge invariant companion for the classifier: validate the
`fractal/classify` event at write time (structure-only, mechanical envelope,
class domain, target-ref presence iff correction). Anchors copied verbatim from
the checkout at `e86602a`.

---

## HUNK I1 — the classify validator (additive)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/invariant.ts

ANCHOR (verbatim, lines 138-139):
```
/** Validate the package-owned event fields and ignore unrelated events. */
function validateEvent(event: SessionEvent, fail: InvariantFailure): void {
```

INSERT BEFORE the `/** Validate the package-owned event fields … */` comment
(line 138):
```ts
const CLASSIFY_KEYS = ['claimRef', 'class', 'source', 'state', 'turnRef']
const CLASSIFY_DOMAIN: readonly unknown[] = ['question', 'correction', 'continuation']

/** Validate one classify payload: envelope, exact key set, structure-only. */
function validateClassify(value: unknown, fail: InvariantFailure): void {
  if (typeof value !== 'object' || value === null) {
    fail('fractal/classify payload must be an object')
    return
  }
  const classify = value as Record<string, unknown>
  const keys = Object.keys(classify).sort()
  const expected = classify.class === 'correction' ? [...CLASSIFY_KEYS, 'targetRef'] : CLASSIFY_KEYS
  for (const key of keys) {
    if (!expected.includes(key)) fail(`fractal/classify carries unexpected key ${JSON.stringify(key)}`)
  }
  for (const key of expected) {
    if (!Object.hasOwn(classify, key)) fail(`fractal/classify is missing key ${JSON.stringify(key)}`)
  }
  if (classify.state !== 'mechanical' || classify.source !== 'mechanical') {
    fail('fractal/classify envelope must be state/source mechanical')
  }
  if (!isNonNegativeInt(classify.turnRef)) fail('fractal/classify turnRef must be a non-negative int')
  if (!isNonNegativeInt(classify.claimRef)) fail('fractal/classify claimRef must be a non-negative int')
  if (!CLASSIFY_DOMAIN.includes(classify.class)) {
    fail(`fractal/classify class must be question|correction|continuation, got ${JSON.stringify(classify.class)}`)
  }
  if (classify.class === 'correction') {
    if (typeof classify.targetRef !== 'string' || classify.targetRef === '') {
      fail('fractal/classify targetRef must be a non-empty string when class is correction')
    }
  }
}

```

WHY: the classify proposal is structure-only (refs, a class literal, an optional
target ref) and is validated at write time exactly like `fractal/card` and
`fractal/held-surface` — the companion already owns the hold-doctrine surface
events' shape checks. `targetRef` must be present-and-non-empty iff
`class === 'correction'`; otherwise it must be absent (the key loop refuses it).

---

## HUNK I2 — dispatch the classify event (additive line)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/invariant.ts

ANCHOR (verbatim, line 141):
```
  if (event.type === 'fractal/held-surface') validateHeldSurface(event.data, fail)
```

INSERT AFTER that line (still inside `validateEvent`):
```ts
  if (event.type === 'fractal/classify') validateClassify(event.data, fail)
```

WHY: route the new log-only event through the write-time validator, exactly like
`fractal/card`, `fractal/axis-moved`, and `fractal/held-surface`.
