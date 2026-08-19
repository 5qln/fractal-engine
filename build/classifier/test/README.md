# build/classifier/test — the classifier shell battery (build step 6)

Runnable by Hermes against the patched checkout. None of these claim to have
"passed" — the builder cannot execute; these are the falsifiable proposals Hermes
runs and reports.

## Files

- `check-static.sh` — the (h) never-gating static: the classifier output never
  branches control flow, no attestation channel, and the machine never emits
  `state: 'attested'` on its own (A19 scope-update).
- `test-unit-classifier.sh` — runs the three vitest specs (fold / loop /
  invariant).
- `test-regression.sh` — regression (j): seal gate, turn bracket, centrifuge
  card, D7 inheritance (13/13, FLIP2), step-4 axis (8/8), step-5 hold (20/20).

## Run

```sh
# static
bash /home/deploy/fractal-engine/build/classifier/test/check-static.sh

# unit
bash /home/deploy/fractal-engine/build/classifier/test/test-unit-classifier.sh

# regression (requires FLIP2 applied first — see ../patch-specs/flips.patch-spec.md)
bash /home/deploy/fractal-engine/build/classifier/test/test-regression.sh
```

Env overrides: `DSH_HARNESS` (default `/home/deploy/deepseek-harness`),
`DSH_SPEC_DIR` (default `packages/session/session-projection-centrifuge/tests`),
`NVM_BIN` (prepended to PATH for the vitest runs).

## Failure output

Every check names `file:line` via `grep -n`; the vitest specs assert the exact
event sequence (state/source/targetRef/class/mode) so a failure pinpoints the
divergent event and the expected vs actual shape.
