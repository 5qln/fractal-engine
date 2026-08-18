# PATCH SPEC — `tsconfig.base.json`

Additive only. No existing line is modified or deleted. One hunk: add the
package-root `paths` facade entry for the new `session-axis-enforcement`
package (build-graph plumbing, step-3 amendment A6). No `/types` entry is
needed — the enforcement package declares no `SessionProjectionMap` key and
has no `src/types.ts`.

---

## HUNK B1 — package-root paths facade entry

FILE: /home/deploy/deepseek-harness/tsconfig.base.json

ANCHOR (verbatim, line 60):
```
      "@deepseek-ai/dsh-session-projection-centrifuge/types": ["./packages/session/session-projection-centrifuge/src/types.ts"],
```

INSERT AFTER line 60 (before the `dsh-tool-todo/types` entry, line 61):
```json
      "@deepseek-ai/dsh-session-axis-enforcement": ["./packages/session/session-axis-enforcement/src/index.ts"],
```

WHY: `tsconfig.base.json` is the source-level resolution facade for
`vite-tsconfig-paths` (vitest) and the repo-local graph. A new package needs its
package-root entry so `@deepseek-ai/dsh-session-axis-enforcement` resolves to
`src/index.ts` (the step-3 A6 lesson; the centrifuge package got the same root
entry at line 59). The `/invariant` subpath is already covered by the
`@deepseek-ai/dsh-*/invariant` wildcard → `./packages/session/*/src/invariant.ts`
(line 131).
