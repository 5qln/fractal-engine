# PATCH SPEC — NEW PACKAGE `packages/session/session-axis-enforcement/`

Additive only. This spec CREATES the axis-check enforcement package (the single
sanctioned reader of the fold verdict). It is the one spec with no "ANCHOR" on
the new files themselves (they do not exist yet); the new files' content is the
verbatim content of the named reference sources in
`/home/deploy/fractal-engine/build/axis/`, which the builder wrote and Hermes
copies byte-for-byte.

The package imports (a) `@deepseek-ai/dsh-agent` (type-only, for the
`agent/turn-stopping` event declaration), (b) `@deepseek-ai/dsh-session`
(types), (c) `@deepseek-ai/dsh-session-projection` (the `ctx.sessionProjections`
merge), and (d) `@deepseek-ai/dsh-session-projection-centrifuge/types` (the
`fractal/fold` key declaration) — so its project graph references ALL of them
(the step-3 A6/A9 "package-local project graphs only see merges from packages
they reference" lesson).

---

## HUNK E1 — CREATE `package.json`

FILE: /home/deploy/deepseek-harness/packages/session/session-axis-enforcement/package.json

```json
{
  "name": "@deepseek-ai/dsh-session-axis-enforcement",
  "description": "The fractal-engine axis-check enforcement seam (DESIGN.md §5 + §7): the single listener that reads the fold verdict at agent/turn-stopping and stops-and-surfaces on MOVING",
  "version": "0.1.0-rc.5",
  "publishConfig": {
    "access": "public"
  },
  "repository": {
    "type": "git",
    "url": "git+https://github.com/deepseek-ai/deepseek-harness.git",
    "directory": "packages/session/session-axis-enforcement"
  },
  "type": "module",
  "main": "lib/index.js",
  "types": "lib/types/index.d.ts",
  "exports": {
    ".": {
      "types": "./lib/types/index.d.ts",
      "default": "./lib/index.js"
    },
    "./invariant": {
      "types": "./lib/types/invariant.d.ts",
      "default": "./lib/invariant.js"
    },
    "./package.json": "./package.json"
  },
  "files": [
    "lib/index.js",
    "lib/invariant.js",
    "lib/types/**/*.js",
    "lib/types/**/*.d.ts"
  ],
  "license": "MIT",
  "peerDependencies": {
    "@deepseek-ai/dsh-invariants": "workspace:^",
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/dsh-session-projection": "workspace:^",
    "@deepseek-ai/dsh-session-projection-centrifuge": "workspace:^",
    "@deepseek-ai/dsh-agent": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^"
  },
  "devDependencies": {
    "@deepseek-ai/dsh-invariants": "workspace:^",
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/dsh-session-projection": "workspace:^",
    "@deepseek-ai/dsh-session-projection-centrifuge": "workspace:^",
    "@deepseek-ai/dsh-agent": "workspace:^",
    "@deepseek-ai/dsh-agent-loop": "workspace:^",
    "@deepseek-ai/dsh-agent-loop-testkit": "workspace:^",
    "@deepseek-ai/dsh-llm": "workspace:^",
    "@deepseek-ai/dsh-subagent": "workspace:^",
    "@deepseek-ai/dsh-subagent-fork-in-process": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^"
  }
}
```

WHY: mirrors `session-stats/package.json` (the `./invariant` subpath export, the
`@deepseek-ai/dsh-invariants` peer/dev dependency, and the session-domain peer
set). The enforcement imports `dsh-agent` (the event) and the centrifuge (the
fold key), so both are peer deps; the test imports `dsh-agent-loop`,
`dsh-agent-loop-testkit`, `dsh-llm`, `dsh-subagent`, and
`dsh-subagent-fork-in-process` (dev deps, for the fork-descent harness).

---

## HUNK E2 — CREATE `tsconfig.json`

FILE: /home/deploy/deepseek-harness/packages/session/session-axis-enforcement/tsconfig.json

```json
{
  "extends": "../../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "lib/types"
  },
  "include": [
    "src"
  ],
  "references": [
    {
      "path": "../../../vendor/cordis"
    },
    {
      "path": "../../core/session"
    },
    {
      "path": "../../core/agent"
    },
    {
      "path": "../session-projection"
    },
    {
      "path": "../session-projection-centrifuge"
    },
    {
      "path": "../../runtime-diagnostics/invariants"
    }
  ]
}
```

WHY: references exactly the projects this package imports (cordis, session,
agent, session-projection, the centrifuge, and invariants for the companion) —
the A6/A9 "package-local project graphs only see merges from packages they
reference" lesson.

---

## HUNK E3 — CREATE `src/index.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-axis-enforcement/src/index.ts

CONTENT: the verbatim content of
`/home/deploy/fractal-engine/build/axis/axis-enforcement-index.ts`.

WHY: the single enforcement listener registered on `agent/turn-stopping` under
`inject(['sessionProjections'])`, reading the fold verdict through
`snapshot(session).values['fractal/fold']` and, on MOVING, surfacing
`fractal/axis-moved` and cancelling the return.

---

## HUNK E4 — CREATE `src/invariant.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-axis-enforcement/src/invariant.ts

CONTENT: the verbatim content of
`/home/deploy/fractal-engine/build/axis/axis-enforcement-invariant.ts`.

WHY: the package-owned invariant companion (the vitest host refuses to mount a
package without one — step-3 amendment A8). It validates the surface event at
write time: mechanical envelope, exact structure-only key set, MOVING verdict
domain, no reconstructable content.

---

## HUNK E5 — CREATE `tests/axis-enforcement.spec.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-axis-enforcement/tests/axis-enforcement.spec.ts

CONTENT: the verbatim content of
`/home/deploy/fractal-engine/build/axis/axis-enforcement.spec.ts`.

WHY: the vitest battery for (a) enforcement-fires (direct listener + real fork
descent), (b) stasis-flows, and (d) fail-closed (runtime). Runnable by Hermes
as `pnpm vitest run packages/session/session-axis-enforcement/tests/axis-enforcement.spec.ts`.

---

## HUNK E6 — CREATE `tests/axis-invariant.spec.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-axis-enforcement/tests/axis-invariant.spec.ts

CONTENT: the verbatim content of
`/home/deploy/fractal-engine/build/axis/axis-invariant.spec.ts`.

WHY: the vitest battery for (e) structure-only, asserted through the invariant
companion (manual invariant tree — mirrors `session-title/tests/invariant.spec.ts`).
Runnable by Hermes as
`pnpm vitest run packages/session/session-axis-enforcement/tests/axis-invariant.spec.ts`.
