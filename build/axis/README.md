# BUILD STEP 4 — the axis-check enforcement seam (stop-and-surface)

> Status: **proposal for Hermes to verify and apply.** The builder cannot
> execute. Read `design-note.md` first — it is the authoritative design
> (listener, verdict read path, abort mechanics, surface-event schema,
> deviations, x-gate note).

## Deliverables

| File | What it is |
| --- | --- |
| `design-note.md` | the enforcement design: listener site + scope, read path, abort mechanics (with one correction to the commission's anchor), surface schema, STASIS no-op proof, deviations D6–D8, x-gate/mode note |
| `axis-enforcement-index.ts` | reference source → `packages/session/session-axis-enforcement/src/index.ts` (the single listener) |
| `axis-enforcement-invariant.ts` | reference source → `packages/session/session-axis-enforcement/src/invariant.ts` (write-time companion) |
| `axis-enforcement.spec.ts` | reference source → `packages/session/session-axis-enforcement/tests/axis-enforcement.spec.ts` |
| `axis-invariant.spec.ts` | reference source → `packages/session/session-axis-enforcement/tests/axis-invariant.spec.ts` |
| `patch-specs/session-types.patch-spec.md` | `fractal/axis-moved` in `SessionEventMap` |
| `patch-specs/known-event-types.patch-spec.md` | `fractal/axis-moved` in `KNOWN_SESSION_EVENT_TYPES` |
| `patch-specs/tsconfig-host.patch-spec.md` | composite reference (build-graph) |
| `patch-specs/tsconfig-base.patch-spec.md` | package-root `paths` facade entry |
| `patch-specs/base-bundle.patch-spec.md` | mount the enforcement package in the base bundle |
| `patch-specs/axis-enforcement-package.patch-spec.md` | the new package files (6 hunks) |
| `test/` | the test battery (see `test/README.md`) |

## The one sanctioned action, in one sentence

At a child's return (`agent/turn-stopping`), the enforcement listener reads the
fold's verdict through `snapshot(session).values['fractal/fold']`; on MOVING it
appends the log-only `fractal/axis-moved` surface event and cancels the return;
STASIS / recast / null change nothing.

## Scope boundary (what is NOT built here)

No hold machinery (step 5), no classifier (step 6), no modes (step 7), no
x-gate confirmation surface. The x-gate `mode` stays human-only; at fresh starts
there is no mechanical false-declaration to catch (the emitted anchor is the
claim's own seq). See `design-note.md` §7 for the exact x-gate scope.
