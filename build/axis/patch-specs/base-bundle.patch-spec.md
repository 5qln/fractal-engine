# PATCH SPEC — `packages/bundle/base/cordis.patch.yml`

Additive only. No existing line is modified or deleted. One hunk: mount the
new `session-axis-enforcement` package beside the centrifuge it reads (so its
`apply` runs and registers the single enforcement listener).

---

## HUNK BB1 — mount the enforcement package in the base bundle

FILE: /home/deploy/deepseek-harness/packages/bundle/base/cordis.patch.yml

ANCHOR (verbatim, lines 131-132):
```
    - id: session-projection-centrifuge
      name: '@deepseek-ai/dsh-session-projection-centrifuge'
```

INSERT AFTER the `      name: '@deepseek-ai/dsh-session-projection-centrifuge'`
line (line 132):
```yaml
    # The axis-check enforcement seam (fractal-engine DESIGN.md §5 + §7, build
    # step 4): the single listener that reads the fold verdict at
    # agent/turn-stopping and, on MOVING, stops the descent and surfaces the
    # drift. Mounts only under the projection registry (ctx.inject) and reads
    # the fold the centrifuge above registers.
    - id: session-axis-enforcement
      name: '@deepseek-ai/dsh-session-axis-enforcement'
```

WHY: the package must be composed for its `apply` to register the listener.
Row order carries no load semantics (activation is service-availability
driven — `cordis.patch.yml` header comment); it sits after the centrifuge it
reads. Its `inject` is `[]` and it gates its own registration on
`inject(['sessionProjections'])`, so a composition without the registry stays
unaffected (the centrifuge's optional-mount pattern).
