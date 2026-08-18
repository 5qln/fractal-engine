# PATCH SPEC — `tsconfig.host.json`

Additive only. No existing line is modified or deleted. One hunk: add the
composite reference for the new `session-axis-enforcement` package (build-graph
plumbing, step-3 amendment A6).

---

## HUNK H1 — composite reference for the enforcement package

FILE: /home/deploy/deepseek-harness/tsconfig.host.json

ANCHOR (verbatim, line 142):
```
    { "path": "./packages/session/session-projection-centrifuge" },
```

INSERT AFTER line 142 (before the `session-projection-cache` reference, line 143):
```json
    { "path": "./packages/session/session-axis-enforcement" },
```

WHY: `tsc -b tsconfig.host.json` builds the whole graph; a new package without
its composite reference resolves stale pre-step-4 artifacts (the step-3 A6
lesson). The enforcement package sits beside the centrifuge it reads.
