# PATCH SPEC — `tsconfig.base.json`

Additive only. No existing line is modified or deleted. One hunk: add the
package-root `paths` facade entry for the new `session-creator-boot` package
(build-graph plumbing, step-3 amendment A6). No `/types` entry — the boot reader
declares no `SessionProjectionMap` key and has no `src/types.ts`.

---

## HUNK B1 — package-root paths facade entry

FILE: /home/deploy/deepseek-harness/tsconfig.base.json

ANCHOR (verbatim, line 61):
```
      "@deepseek-ai/dsh-session-axis-enforcement": ["./packages/session/session-axis-enforcement/src/index.ts"],
```

INSERT AFTER line 61:
```json
      "@deepseek-ai/dsh-session-creator-boot": ["./packages/session/session-creator-boot/src/index.ts"],
```

WHY: `tsconfig.base.json` is the source-level resolution facade for
`vite-tsconfig-paths` (vitest) and the repo-local graph. A new package needs its
package-root entry (the step-3 A6 lesson; the axis package got the same entry).
The `/invariant` subpath is already covered by the `@deepseek-ai/dsh-*/invariant`
wildcard → `./packages/session/*/src/invariant.ts`.
