# PATCH SPEC — `packages/core/session/src/known-event-types.ts`

Additive only. One hunk: add the `fractal/held-surface` string to
`KNOWN_SESSION_EVENT_TYPES` in its alphabetical position (after
`fractal/gate-z`, before `goal/change`).

---

## HUNK K1 — register the surface-event type in the known vocabulary

FILE: /home/deploy/deepseek-harness/packages/core/session/src/known-event-types.ts

ANCHOR (verbatim, lines 40-41):
```
  'fractal/gate-z',
  'goal/change',
```

INSERT AFTER `  'fractal/gate-z',` (before `  'goal/change',`):
```ts
  'fractal/held-surface',
```

WHY: the persistence read path refuses a log whose event type is neither in
`KNOWN_SESSION_EVENT_TYPES` nor marked `ignorable`
(`packages/session/session-persistence/src/coordinator.ts:1061-1066`). The
surface event is a first-class durable log record (DESIGN.md §3 — the trace of a
run IS the gate chain + the hold ledger), so it is **required** (no
`ignorable: true`).

NOTE: this file is GENERATED (`known-event-types.ts:1-6` — "do not edit by hand;
run `pnpm run gen-persistence-catalog`"). The canonical action (A12) is to run
`pnpm run gen-persistence-catalog` after HUNK S1 of `session-types.patch-spec.md`
lands, which regenerates exactly this line in this alphabetical position
(`held-surface` sorts after `gate-z`, before `goal`). This additive edit is the
byte-equivalent result; Hermes may apply either and diff to confirm.
