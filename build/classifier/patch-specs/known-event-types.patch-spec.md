# PATCH SPEC — `packages/core/session/src/known-event-types.ts`

Additive only. One hunk: add the `fractal/classify` string to
`KNOWN_SESSION_EVENT_TYPES` in its alphabetical position (after
`fractal/card`, before `fractal/gate-a`).

---

## HUNK K1 — register the classify event in the known vocabulary

FILE: /home/deploy/deepseek-harness/packages/core/session/src/known-event-types.ts

ANCHOR (verbatim, lines 34-36):
```
  'fractal/axis-moved',
  'fractal/card',
  'fractal/gate-a',
```

INSERT AFTER `  'fractal/card',` (before `  'fractal/gate-a',`):
```ts
  'fractal/classify',
```

WHY: the persistence read path refuses a log whose event type is neither in
`KNOWN_SESSION_EVENT_TYPES` nor marked `ignorable`. The classify proposal is a
first-class durable log record (DESIGN.md §3 — the trace of a run IS the gate
chain + the hold ledger + the classification), so it is **required** (no
`ignorable: true`).

NOTE: this file is GENERATED (`known-event-types.ts:1-6` — "do not edit by hand;
run `pnpm run gen-persistence-catalog`"). The canonical action (A12) is to run
`pnpm run gen-persistence-catalog` after HUNK S2 of
`session-types.patch-spec.md` lands, which regenerates exactly this line in this
alphabetical position (`classify` sorts after `card`, before `gate-a`) and also
updates `docs/persistence-catalog.md`. This additive edit is the byte-equivalent
result; Hermes may apply either and diff to confirm.
