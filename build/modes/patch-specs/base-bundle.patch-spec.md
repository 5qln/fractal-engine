# PATCH SPEC — `packages/bundle/base/cordis.patch.yml`

Additive only. No existing line is modified or deleted. One hunk: mount the new
`session-creator-boot` package beside the centrifuge it conceptually reads (so
its `apply` composes; the boot-reader pure predicate is reachable from the
mounted package, and its companion can register).

---

## HUNK BB1 — mount the boot-reader package in the base bundle

FILE: /home/deploy/deepseek-harness/packages/bundle/base/cordis.patch.yml

ANCHOR (verbatim, lines 138-139):
```
    - id: session-axis-enforcement
      name: '@deepseek-ai/dsh-session-axis-enforcement'
```

INSERT AFTER the `      name: '@deepseek-ai/dsh-session-axis-enforcement'`
line (line 139):
```yaml
    # The Creator boot reader (fractal-engine DESIGN.md §8 line 60, build step
    # 7): the pure attested-and-no-held-pending predicate over an authoring
    # run's card. A reader, never a decider — it never reads the verdict
    # (step 4's enforcement listener stays the single MOVING action reader).
    # Its full discovery + persistence-read + mount integration is the step-8
    # boundary; step 7 ships the predicate and the refusal validator.
    - id: session-creator-boot
      name: '@deepseek-ai/dsh-session-creator-boot'
```

WHY: the package must be composed for its `apply`/companion to register. Row
order carries no load semantics (activation is service-availability driven);
it sits after the axis-enforcement package. Its `inject` is `[]` and its `apply`
is a no-op registration, so it changes no standard-mode behavior (the
byte-equivalence regression contract).
