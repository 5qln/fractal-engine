# PATCH SPEC — `packages/core/session/src/known-event-types.ts`

Additive only. No existing line is modified or deleted. One hunk: add the five
`fractal/gate-*` strings to `KNOWN_SESSION_EVENT_TYPES` (in the set's
alphabetical position).

---

## HUNK K1 — register the five gate types in the known vocabulary

FILE: /home/deploy/deepseek-harness/packages/core/session/src/known-event-types.ts

ANCHOR (verbatim, lines 32-35):
```
  'feedback/record',
  'goal/change',
  'hook/invoked',
```

INSERT AFTER `  'feedback/record',` (before `  'goal/change',`):
```ts
  'fractal/gate-a',
  'fractal/gate-b',
  'fractal/gate-x',
  'fractal/gate-y',
  'fractal/gate-z',
```

WHY: the persistence read path refuses a log whose event type is neither in
`KNOWN_SESSION_EVENT_TYPES` nor marked `ignorable`
(`packages/session/session-persistence/src/coordinator.ts:1061-1066`). The gate
chain must not be silently skippable (DESIGN.md §3 — the trace of a run IS the
gate chain), so the events are **required** (no `ignorable: true`) and belong in
the known set, not the out-of-repo ignorable path.

NOTE: this file is GENERATED (`known-event-types.ts:1-6` — *"do not edit by
hand; run `pnpm run gen-persistence-catalog`"*). The canonical action is to run
`pnpm run gen-persistence-catalog` after HUNK T2 of
`session-types.patch-spec.md` lands, which regenerates exactly these five lines
in this alphabetical position. This additive edit is the byte-equivalent result;
Hermes may apply either and diff to confirm.
