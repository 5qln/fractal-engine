# PATCH SPEC — NEW PACKAGE `packages/session/session-projection-centrifuge/`

Additive only. This spec CREATES the centrifuge domain package (a fourth domain
is just its own registrations — `tool-todo/tests/projection.spec.ts:1-8`) and
mounts it beside the registry. It is the one spec with no "ANCHOR" on the new
files themselves (they do not exist yet); the new files' content is the verbatim
content of the named reference sources in `/home/deploy/fractal-engine/build/centrifuge/`,
which the builder wrote and Hermes copies byte-for-byte.

---

## HUNK C1 — CREATE `package.json`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/package.json

```json
{
  "name": "@deepseek-ai/dsh-session-projection-centrifuge",
  "description": "The centrifuge projection domain (fractal-engine DESIGN.md §5): the signature-card fold and descent-lineage assembly units",
  "version": "0.1.0-rc.5",
  "publishConfig": {
    "access": "public"
  },
  "repository": {
    "type": "git",
    "url": "git+https://github.com/deepseek-ai/deepseek-harness.git",
    "directory": "packages/session/session-projection-centrifuge"
  },
  "type": "module",
  "main": "lib/index.js",
  "types": "lib/types/index.d.ts",
  "exports": {
    ".": {
      "types": "./lib/types/index.d.ts",
      "default": "./lib/index.js"
    },
    "./types": {
      "types": "./lib/types/types.d.ts",
      "default": "./lib/types/types.js"
    },
    "./package.json": "./package.json"
  },
  "files": [
    "lib/index.js",
    "lib/types/**/*.js",
    "lib/types/**/*.d.ts"
  ],
  "license": "MIT",
  "dependencies": {
    "zod": "^4.4.3"
  },
  "peerDependencies": {
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/dsh-session-projection": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^"
  },
  "devDependencies": {
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/dsh-session-projection": "workspace:^",
    "@deepseek-ai/dsh-llm": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^"
  }
}
```

WHY: mirrors `tool-todo/package.json` (deps on `zod`; peer-deps on `dsh-session`,
`dsh-session-projection`, `cordis`; dev-dep on `dsh-llm` for the test's
`createUserMessage`). `@deepseek-ai/dsh-session-projection` is a peer
dependency because the units register on `ctx.sessionProjections` via
`ctx.inject(['sessionProjections'], …)` (optional capability — headless
assemblies without the registry stay unaffected).

---

## HUNK C2 — CREATE `tsconfig.json`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/tsconfig.json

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
      "path": "../session-projection"
    }
  ]
}
```

WHY: mirrors `tool-todo/tsconfig.json`; references only the projects this
package imports (`cordis`, `dsh-session`, `dsh-session-projection`).

---

## HUNK C3 — CREATE `src/types.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/types.ts

CONTENT: the verbatim content of
`/home/deploy/fractal-engine/build/centrifuge/centrifuge-types.ts`.

WHY: declares the `fractal/fold` and `fractal/assembly` `SessionProjectionMap`
keys (declaration merge through `@deepseek-ai/dsh-session-projection/types`) plus
the `FractalField` / `FractalAxis` / `FractalLineage` vocabulary. The `fold`
value is `FractalCard` from `@deepseek-ai/dsh-session`.

---

## HUNK C4 — CREATE `src/index.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/index.ts

CONTENT: the verbatim content of
`/home/deploy/fractal-engine/build/centrifuge/centrifuge-index.ts`.

WHY: the `ProjectionDefinition` registrations (`foldUnit`, `assemblyUnit`) and
the `computeVerdict` helper. `export type * from './types.ts'` keeps the
`SessionProjectionMap` merge in the emitted index.d.ts (the `tool-todo`
pattern). The `apply` registers both units under `ctx.inject(['sessionProjections'], …)`.

---

## HUNK C5 — CREATE `tests/centrifuge.spec.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/tests/centrifuge.spec.ts

CONTENT: the verbatim content of
`/home/deploy/fractal-engine/build/centrifuge/centrifuge.spec.ts`.

WHY: the unit battery for the verdict mechanics, the six-element card fold, the
corruption derivation, and the lineage link. Runnable by Hermes as
`pnpm vitest run packages/session/session-projection-centrifuge/tests/centrifuge.spec.ts`.

---

## HUNK C6 — mount the package in the base bundle

FILE: /home/deploy/deepseek-harness/packages/bundle/base/cordis.patch.yml

ANCHOR (verbatim, lines 126-127):
```
    - id: session-projection
      name: '@deepseek-ai/dsh-session-projection'
```

INSERT AFTER the `      name: '@deepseek-ai/dsh-session-projection'` line (line 127):
```yaml
    # The centrifuge projection domain (fractal-engine DESIGN.md §5): the
    # signature-card fold and descent-lineage assembly units, driven by the
    # shared registry above.
    - id: session-projection-centrifuge
      name: '@deepseek-ai/dsh-session-projection-centrifuge'
```

WHY: the package must be composed for its `apply` to run and register the two
units. Row order carries no load semantics (activation is service-availability
driven — `cordis.patch.yml` header comment); it sits after the registry it
registers on. (Hermes may instead compose it via a test-time `--patch` overlay;
the base-bundle row is the durable home.)
