# PATCH SPEC — `packages/core/session/src/known-event-types.ts`

Additive only. No existing line is modified or deleted. One hunk: add the
`fractal/card` string to `KNOWN_SESSION_EVENT_TYPES` in its alphabetical
position (before `fractal/gate-a`).

---

## HUNK K2 — register the card type in the known vocabulary

FILE: /home/deploy/deepseek-harness/packages/core/session/src/known-event-types.ts

ANCHOR (verbatim, lines 33-38):
```
  'feedback/record',
  'fractal/gate-a',
  'fractal/gate-b',
  'fractal/gate-x',
  'fractal/gate-y',
  'fractal/gate-z',
```

INSERT AFTER `  'feedback/record',` (before `  'fractal/gate-a',`):
```ts
  'fractal/card',
```

WHY: the persistence read path refuses a log whose event type is neither in
`KNOWN_SESSION_EVENT_TYPES` nor marked `ignorable`
(`packages/session/session-persistence/src/coordinator.ts:1061-1066`). The card
checkpoint must not be silently skippable (DESIGN.md §3), so the event is
**required** (no `ignorable: true`).

NOTE: this file is GENERATED (`known-event-types.ts:1-6` — "do not edit by hand;
run `pnpm run gen-persistence-catalog`"). The canonical action is to run
`pnpm run gen-persistence-catalog` after HUNK S2 of
`session-types.patch-spec.md` lands, which regenerates exactly this line in this
alphabetical position. This additive edit is the byte-equivalent result; Hermes
may apply either and diff to confirm.
