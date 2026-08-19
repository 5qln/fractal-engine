# BUILD STEP 5 — test battery

> Status: **proposals for Hermes to run against the patched checkout.** The
> builder cannot execute. Read `../design-note.md` first — it is the
> authoritative design (ledger entry schema, fold transitions, fresh-start check,
> held-surface schema, L3 scope-update, persistence proof, deviations, classifier
> boundary).

## What each test proves

| Test | Requirement | Where |
| --- | --- | --- |
| (a) fresh-start-hold | a fresh log → gate-x `held-pending`; fold ledger gains the entry; card carries the ref; L3 does NOT increment | `hold-loop.spec.ts` (loop) + `hold.spec.ts` (fold L3/enter) |
| (b) seeded-no-hold | a seeded continuation → gate-x stays `mechanical`, no ledger entry of its own | `hold-loop.spec.ts` (fork descent) |
| (c) survives-reload | checkpoint at turn/end carries the ledger; restore reconstructs the open holds | `hold.spec.ts` |
| (d) survives-detach | session/disposed → durable row carries the ledger as plain JSON | `hold.spec.ts` |
| (e) surfaces-first | open holds + a new human claim → held-surface BEFORE the new gate-x (seq order); gates nothing | `hold-loop.spec.ts` |
| (f) machine-never-closes | exactly one close path (human-claim turn); no machine close; no attestation channel | `check-static.sh` + `hold.spec.ts` (close rule) |
| (g) movement-rule | MOVING-class never coverable; later-MOVING → dominated + stays surfaced; STASIS coverable | `hold.spec.ts` |
| (h) structure-only | ledger entries + held-surface carry no reconstructable content | `hold-invariant.spec.ts` |
| (i) regression | seal gate, turn bracket, centrifuge card, step-4 axis battery (8/8) | `test-regression.sh` |

## Runners (Hermes)

```bash
bash build/hold/test/check-static.sh                 # (f) + (c) scope-update — no boot
bash build/hold/test/test-unit-hold.sh               # (a)(b)(c)(d)(e)(g)(h) vitest
bash build/hold/test/test-regression.sh              # (i) seal + bracket + card + axis 8/8
```

## Failure-output contract

- **static** greps use `grep -n`, so a violation names `file:line` and the
  offending line verbatim.
- **vitest** assertions name the exact expectation and print the observed event
  list. The loop specs read `session.events`, whose envelopes are
  `{ type, seq, data }` with zero-based `seq`.
- **invariant** failures are `InvariantError` with the package name
  (`@deepseek-ai/dsh-session-projection-centrifuge`) and the rejected field
  (e.g. `fractal/held-surface carries unexpected key "content"`), so a
  structure-only violation pinpoints the exact reconstructable field.

## Honest limits (stated on the record)

- **No live close until step 6.** The close transition is built, exposed, and
  unit-tested at the fold level, but the machine never emits `'attested'`, so no
  live run closes a hold until the classifier (step 6) wires the targeting.
- **Headless durability split.** The durable write-back is web-app-mounted; the
  unit tests exercise the registry-level checkpoint rows (the exact write side the
  cache calls at turn/end and session/disposed) — step 3's "checkpoint rows"
  pattern.
- **Fresh-session turns each hold** until the D7 ∞0′ inheritance lands: the loop
  driver emits `field.anchor = claimRef` every turn (no byte-exact inheritance
  yet), so every fresh-session turn re-declares a fresh axis and holds. See
  `../design-note.md` §3.
