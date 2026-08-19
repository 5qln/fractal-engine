# PATCH SPEC — `packages/core/session/src/known-event-types.ts`

Additive only (A12). The file is GENERATED (`gen-persistence-catalog`); Hermes
runs `pnpm run gen-persistence-catalog` after the type additions and commits ITS
output as canonical. These three insertions are the builder's byte-equivalent
expectation, listed so the anchor verification can confirm the generator lands
them at the same alphabetical positions. No existing line is modified or
deleted.

---

## HUNK K1 — `fractal/boot-refusal` (after `fractal/axis-moved`)

FILE: /home/deploy/deepseek-harness/packages/core/session/src/known-event-types.ts

ANCHOR (verbatim, line 34):
```
  'fractal/axis-moved',
```

INSERT AFTER line 34 (before `'fractal/card',` at line 35):
```ts
  'fractal/boot-refusal',
```

---

## HUNK K2 — `fractal/card-minimal` (after `fractal/card`)

FILE: /home/deploy/deepseek-harness/packages/core/session/src/known-event-types.ts

ANCHOR (verbatim, line 35):
```
  'fractal/card',
```

INSERT AFTER line 35 (before `'fractal/classify',` at line 36):
```ts
  'fractal/card-minimal',
```

---

## HUNK K3 — `fractal/run-mode` (after `fractal/held-surface`)

FILE: /home/deploy/deepseek-harness/packages/core/session/src/known-event-types.ts

ANCHOR (verbatim, line 42):
```
  'fractal/held-surface',
```

INSERT AFTER line 42 (before `'goal/change',` at line 43):
```ts
  'fractal/run-mode',
```

WHY (all three): the persistence read path refuses a log containing an
unrecognized required event (`known-event-types.ts` header, lines 8-18); the
three new event types must be in `KNOWN_SESSION_EVENT_TYPES` for a mode-carrying
or boot-refused log to persist and replay. Alphabetical position is the
generator's own ordering.
