# PATCH SPEC — `tsconfig.host.json`

Additive only. No existing line is modified or deleted. One hunk: add the
composite reference for the new `session-creator-boot` package (build-graph
plumbing, step-3 amendment A6).

---

## HUNK H1 — composite reference for the boot-reader package

FILE: /home/deploy/deepseek-harness/tsconfig.host.json

ANCHOR (verbatim, line 143):
```
    { "path": "./packages/session/session-axis-enforcement" },
```

INSERT AFTER line 143:
```json
    { "path": "./packages/session/session-creator-boot" },
```

WHY: `tsc -b tsconfig.host.json` builds the whole graph; a new package without
its composite reference resolves stale artifacts (the step-3 A6 lesson).
