# PATCH SPEC — `packages/core/session/src/known-event-types.ts`

Additive only. No existing line is modified or deleted. One hunk: add the
`fractal/axis-moved` string to `KNOWN_SESSION_EVENT_TYPES` in its alphabetical
position (before `fractal/card`).

---

## HUNK K1 — register the surface-event type in the known vocabulary

FILE: /home/deploy/deepseek-harness/packages/core/session/src/known-event-types.ts

ANCHOR (verbatim, lines 33-34):
```
  'feedback/record',
  'fractal/card',
```

INSERT AFTER `  'feedback/record',` (before `  'fractal/card',`):
```ts
  'fractal/axis-moved',
```

WHY: the persistence read path refuses a log whose event type is neither in
`KNOWN_SESSION_EVENT_TYPES` nor marked `ignorable`
(`packages/session/session-persistence/src/coordinator.ts:1061-1066`). The
surface event must not be silently skippable (DESIGN.md §3 — the trace of a run
IS the gate chain, and the drift is a first-class log record), so the event is
**required** (no `ignorable: true`).

NOTE: this file is GENERATED (`known-event-types.ts:1-6` — "do not edit by hand;
run `pnpm run gen-persistence-catalog`"). The canonical action is to run
`pnpm run gen-persistence-catalog` after HUNK A1 of
`session-types.patch-spec.md` lands, which regenerates exactly this line in this
alphabetical position (`axis-moved` sorts before `card`). This additive edit is
the byte-equivalent result; Hermes may apply either and diff to confirm.
