# build/modes/test — the modes shell battery (build step 7)

Runnable by Hermes against the patched checkout. None of these claim to have
"passed" — the builder cannot execute; these are the falsifiable proposals Hermes
runs and reports.

## Files

- `check-static.sh` — the (h) never-gating/never-attesting static (no
  attestation channel, the machine never emits `state: 'attested'` on its own,
  the mode appears only at the sanctioned card/hold sites), plus the (f)
  Creator no-verdict-read + structure-only static over the boot reader.
- `test-unit-modes.sh` — runs the four vitest specs (modes-loop /
  modes-invariant / coverage / creator-boot).
- `test-regression.sh` — regression (j): seal gate, turn bracket, centrifuge
  card, classifier 22/22, inheritance 13/13, axis 8/8, hold 20/20, the modes
  unit battery, and every static checker (modes + classifier + hold + axis +
  centrifuge + inheritance).

## Run

```sh
# static
bash /home/deploy/fractal-engine/build/modes/test/check-static.sh

# unit (requires the mode patch applied first)
bash /home/deploy/fractal-engine/build/modes/test/test-unit-modes.sh

# full regression (expected FLIP list: NONE)
bash /home/deploy/fractal-engine/build/modes/test/test-regression.sh
```

Env overrides: `DSH_HARNESS` (default `/home/deploy/deepseek-harness`), `NVM_BIN`
(prepended to PATH for the vitest runs), plus the `DSH_*_TEST` paths for each
sub-battery's location.

## Failure output

Every check names `file:line` via `grep -n`; the vitest specs assert the exact
event sequence (run-mode fold, code-mode gate-x state/source, minimal card key
set, boot predicate result, coverable refs) so a failure pinpoints the divergent
event and the expected vs actual shape.

## The FLIP list — expected NONE

No existing test's expectation changes. The mode machinery is gated on `runMode`
guards that are FALSE in Standard (the existing batteries carry no
`fractal/run-mode`), so the Standard emission is byte-equivalent to `d8debc8`;
the fold is behavior-identical (the only centrifuge change is the additive pure
`coverableRefs` export); the boot reader no-ops in Standard (no
`fractal.manifest.yml` artifacts exist in the batteries). If any existing test
flips, that is a regression and the failing assertion names the site.
